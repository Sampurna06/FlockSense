const mongoose = require("mongoose");

const dailyRecordSchema = new mongoose.Schema(
  {
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      required: [true, "Batch ID is required"],
      index: true,
    },
    date: {
      type: Date,
      required: [true, "Record date is required"],
    },
    ageInDays: {
      type: Number,
      required: true,
      min: [0, "Age in days cannot be negative"],
    },
    mortalityCount: {
      type: Number,
      required: true,
      min: [0, "Mortality count cannot be negative"],
      default: 0,
    },
    feedConsumedKg: {
      type: Number,
      required: [true, "Feed consumed (kg) is required"],
      min: [0, "Feed consumed cannot be negative"],
    },
    waterConsumedLiters: {
      type: Number,
      required: [true, "Water consumed (L) is required"],
      min: [0, "Water consumed cannot be negative"],
    },
    avgWeightGrams: {
      type: Number,
      required: [true, "Average bird weight (g) is required"],
      min: [1, "Average weight must be at least 1 gram"],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Guarantee at most one daily log per batch per calendar day
dailyRecordSchema.index({ batchId: 1, date: 1 }, { unique: true });
dailyRecordSchema.index({ batchId: 1, date: -1 });

module.exports = mongoose.model("DailyRecord", dailyRecordSchema);
