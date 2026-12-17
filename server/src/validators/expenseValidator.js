const { z } = require("zod");
const { EXPENSE_CATEGORIES } = require("../models/Expense");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const nullableBatchId = z
  .union([
    z.string().regex(objectIdRegex, "Invalid batch ID format"),
    z.literal(""),
    z.null(),
  ])
  .optional()
  .transform((val) => (val ? val : null));

const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, "Invalid expense ID format"),
});

const createExpenseSchema = {
  body: z.object({
    batchId: nullableBatchId,
    category: z.enum(EXPENSE_CATEGORIES, {
      errorMap: () => ({ message: "Select a valid expense category" }),
    }),
    amountInr: z.coerce
      .number({ invalid_type_error: "Amount (INR) must be a valid number" })
      .min(1, "Amount must be at least ₹1")
      .max(100000000, "Amount exceeds supported limit"),
    date: z.coerce.date({
      invalid_type_error: "Expense date must be a valid date",
    }),
    vendor: z.string().trim().max(100).optional().default(""),
    description: z
      .string({ required_error: "Description is required" })
      .trim()
      .min(2, "Description must be at least 2 characters")
      .max(300, "Description cannot exceed 300 characters"),
  }),
};

const updateExpenseSchema = {
  params: idParamSchema,
  body: z
    .object({
      batchId: nullableBatchId,
      category: z.enum(EXPENSE_CATEGORIES).optional(),
      amountInr: z.coerce.number().min(1).max(100000000).optional(),
      date: z.coerce.date().optional(),
      vendor: z.string().trim().max(100).optional(),
      description: z.string().trim().min(2).max(300).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "Provide at least one field to update",
    }),
};

const listExpensesQuerySchema = {
  query: z.object({
    batchId: z.string().regex(objectIdRegex, "Invalid batch ID filter").optional(),
    category: z.enum(EXPENSE_CATEGORIES).optional(),
  }),
};

const expenseIdParamSchema = {
  params: idParamSchema,
};

module.exports = {
  createExpenseSchema,
  updateExpenseSchema,
  listExpensesQuerySchema,
  expenseIdParamSchema,
};
