const express = require("express");
const validateRequest = require("../middleware/validateRequest");
const {
  createExpenseSchema,
  updateExpenseSchema,
  listExpensesQuerySchema,
  expenseIdParamSchema,
} = require("../validators/expenseValidator");
const {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} = require("../controllers/expenseController");

const router = express.Router();

router.get("/", validateRequest(listExpensesQuerySchema), listExpenses);
router.post("/", validateRequest(createExpenseSchema), createExpense);
router.patch("/:id", validateRequest(updateExpenseSchema), updateExpense);
router.delete("/:id", validateRequest(expenseIdParamSchema), deleteExpense);

module.exports = router;
