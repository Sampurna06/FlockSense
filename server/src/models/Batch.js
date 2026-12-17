const mongoose = require("mongoose");

const batchSchema = new mongoose.Schema(
  {
    batchCode: {
      type: String,
      required: [true, "Batch code is required"],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 30,
    },
    shedId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shed",
      required: [true, "Shed assignment is required"],
      index: true,
    },
    breed: {
      type: String,
      required: [true, "Broiler breed/strain is required"],
      trim: true,
      maxlength: 60,
      default: "Cobb 500",
    },
    placementDate: {
      type: Date,
      required: [true, "Placement date is required"],
    },
    initialBirdCount: {
      type: Number,
      required: [true, "Initial bird count is required"],
      min: [1, "Initial bird count must be at least 1"],
    },
    currentBirdCount: {
      type: Number,
      required: true,
      min: [0, "Current bird count cannot be negative"],
    },
    targetHarvestDays: {
      type: Number,
      required: true,
      min: [21, "Target harvest age must be at least 21 days"],
      max: [70, "Target harvest age cannot exceed 70 days"],
      default: 40,
    },
    status: {
      type: String,
      enum: ["active", "harvested"],
      default: "active",
      index: true,
    },
    harvestDate: {
      type: Date,
      default: null,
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

module.exports = mongoose.model("Batch", batchSchema);
