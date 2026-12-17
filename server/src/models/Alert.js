const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
      index: true,
    },
    dailyRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DailyRecord",
      required: true,
      index: true,
    },
    recordDate: {
      type: Date,
      required: true,
    },
    ageInDays: {
      type: Number,
      required: true,
    },
    ruleCode: {
      type: String,
      enum: [
        "MORTALITY_SPIKE",
        "FEED_DROP",
        "WATER_FEED_RATIO",
        "GROWTH_STAGNATION",
      ],
      required: true,
    },
    severity: {
      type: String,
      enum: ["warning", "critical"],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    explanation: {
      type: String,
      required: true,
    },
    evidence: {
      observedText: { type: String, required: true },
      baselineText: { type: String, required: true },
      thresholdText: { type: String, required: true },
    },
    suggestedChecks: {
      type: [String],
      default: [],
    },
    isThresholdIllustrative: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ["active", "acknowledged", "resolved"],
      default: "active",
      index: true,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate alerts for the same daily log and rule
alertSchema.index({ dailyRecordId: 1, ruleCode: 1 }, { unique: true });

module.exports = mongoose.model("Alert", alertSchema);
