const mongoose = require("mongoose");

const shedSchema = new mongoose.Schema(
  {
    shedCode: {
      type: String,
      required: [true, "Shed code is required"],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 20,
    },
    name: {
      type: String,
      required: [true, "Shed name is required"],
      trim: true,
      maxlength: 80,
    },
    capacity: {
      type: Number,
      required: [true, "Shed capacity is required"],
      min: [1, "Capacity must be at least 1 bird"],
    },
    status: {
      type: String,
      enum: ["active", "maintenance"],
      default: "active",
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

module.exports = mongoose.model("Shed", shedSchema);
