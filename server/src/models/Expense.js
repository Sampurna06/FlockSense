const mongoose = require("mongoose");

const EXPENSE_CATEGORIES = [
  "chicks",
  "feed",
  "utilities",
  "labor",
  "veterinary_supplements",
  "equipment_maintenance",
  "other",
];

const expenseSchema = new mongoose.Schema(
  {
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      default: null,
      index: true,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: [true, "Expense category is required"],
    },
    amountInr: {
      type: Number,
      required: [true, "Amount in INR is required"],
      min: [0, "Amount cannot be negative"],
    },
    date: {
      type: Date,
      required: [true, "Expense date is required"],
      index: true,
    },
    vendor: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    description: {
      type: String,
      required: [true, "Expense description is required"],
      trim: true,
      maxlength: 300,
    },
  },
  {
    timestamps: true,
  }
);

const Expense = mongoose.model("Expense", expenseSchema);

module.exports = {
  Expense,
  EXPENSE_CATEGORIES,
};
