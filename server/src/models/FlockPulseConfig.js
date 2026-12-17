const mongoose = require("mongoose");

/**
 * Illustrative operational defaults — explicitly configurable by each farm
 * based on breed, local climate, housing setup, and veterinary guidance.
 */
const DEFAULT_FLOCK_PULSE_RULES = {
  mortalitySpike: {
    enabled: true,
    maxDailyPercent: 0.5,
    baselineMultiplier: 2.0,
    minBirdsThreshold: 3,
  },
  feedDrop: {
    enabled: true,
    dropPercentThreshold: 15,
    lookbackDays: 3,
  },
  waterFeedRatio: {
    enabled: true,
    minRatio: 1.4,
    maxRatio: 2.5,
  },
  growthStagnation: {
    enabled: true,
    minDailyGainGrams: 15,
    lookbackRecords: 2,
  },
};

const flockPulseConfigSchema = new mongoose.Schema(
  {
    configKey: {
      type: String,
      default: "default",
      unique: true,
    },
    rules: {
      mortalitySpike: {
        enabled: { type: Boolean, default: true },
        maxDailyPercent: { type: Number, default: 0.5, min: 0.1, max: 10 },
        baselineMultiplier: { type: Number, default: 2.0, min: 1.2, max: 10 },
        minBirdsThreshold: { type: Number, default: 3, min: 1, max: 500 },
      },
      feedDrop: {
        enabled: { type: Boolean, default: true },
        dropPercentThreshold: { type: Number, default: 15, min: 5, max: 80 },
        lookbackDays: { type: Number, default: 3, min: 2, max: 14 },
      },
      waterFeedRatio: {
        enabled: { type: Boolean, default: true },
        minRatio: { type: Number, default: 1.4, min: 0.5, max: 3.0 },
        maxRatio: { type: Number, default: 2.5, min: 1.5, max: 6.0 },
      },
      growthStagnation: {
        enabled: { type: Boolean, default: true },
        minDailyGainGrams: { type: Number, default: 15, min: 0, max: 150 },
        lookbackRecords: { type: Number, default: 2, min: 1, max: 7 },
      },
    },
    isIllustrativeDefault: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const FlockPulseConfig = mongoose.model(
  "FlockPulseConfig",
  flockPulseConfigSchema
);

module.exports = {
  FlockPulseConfig,
  DEFAULT_FLOCK_PULSE_RULES,
};
