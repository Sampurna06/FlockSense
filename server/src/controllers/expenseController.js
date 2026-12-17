const { Expense } = require("../models/Expense");
const Batch = require("../models/Batch");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * GET /api/v1/expenses
 * Lists INR expenses with optional ?batchId= and ?category= filters plus totals.
 */
const listExpenses = asyncHandler(async (req, res) => {
  const { batchId, category } = res.locals.validatedQuery || {};
  const filter = {};

  if (batchId) filter.batchId = batchId;
  if (category) filter.category = category;

  const expenses = await Expense.find(filter)
    .populate({
      path: "batchId",
      select: "batchCode shedId",
      populate: { path: "shedId", select: "shedCode" },
    })
    .sort({ date: -1, createdAt: -1 })
    .lean();

  let totalSpendInr = 0;
  let batchAllocatedInr = 0;
  let overheadInr = 0;
  const categoryMap = new Map();

  for (const item of expenses) {
    const amount = Number(item.amountInr) || 0;
    totalSpendInr += amount;
    if (item.batchId) {
      batchAllocatedInr += amount;
    } else {
      overheadInr += amount;
    }

    if (!categoryMap.has(item.category)) {
      categoryMap.set(item.category, {
        category: item.category,
        totalInr: 0,
        count: 0,
      });
    }
    const bucket = categoryMap.get(item.category);
    bucket.totalInr += amount;
    bucket.count += 1;
  }

  const categoryBreakdown = Array.from(categoryMap.values()).sort(
    (a, b) => b.totalInr - a.totalInr
  );

  res.status(200).json({
    success: true,
    data: {
      expenses,
      summary: {
        totalSpendInr,
        batchAllocatedInr,
        overheadInr,
        count: expenses.length,
        categoryBreakdown,
      },
    },
  });
});

/**
 * POST /api/v1/expenses
 */
const createExpense = asyncHandler(async (req, res) => {
  if (req.body.batchId) {
    const batchExists = await Batch.exists({ _id: req.body.batchId });
    if (!batchExists) {
      throw new ApiError(404, "Selected batch was not found");
    }
  }

  const expense = await Expense.create(req.body);
  const populated = await Expense.findById(expense._id)
    .populate({
      path: "batchId",
      select: "batchCode shedId",
      populate: { path: "shedId", select: "shedCode" },
    })
    .lean();

  res.status(201).json({
    success: true,
    message: "Expense recorded in INR",
    data: populated,
  });
});

/**
 * PATCH /api/v1/expenses/:id
 */
const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) {
    throw new ApiError(404, "Expense record not found");
  }

  if (req.body.batchId) {
    const batchExists = await Batch.exists({ _id: req.body.batchId });
    if (!batchExists) {
      throw new ApiError(404, "Selected batch was not found");
    }
  }

  Object.assign(expense, req.body);
  await expense.save();

  const populated = await Expense.findById(expense._id)
    .populate({
      path: "batchId",
      select: "batchCode shedId",
      populate: { path: "shedId", select: "shedCode" },
    })
    .lean();

  res.status(200).json({
    success: true,
    message: "Expense updated",
    data: populated,
  });
});

/**
 * DELETE /api/v1/expenses/:id
 */
const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) {
    throw new ApiError(404, "Expense record not found");
  }

  await expense.deleteOne();

  res.status(200).json({
    success: true,
    message: "Expense deleted",
  });
});

module.exports = {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
};
