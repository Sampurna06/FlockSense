const Alert = require("../models/Alert");
const Batch = require("../models/Batch");
const { DEFAULT_FLOCK_PULSE_RULES } = require("../models/FlockPulseConfig");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const {
  getOrCreatePulseConfig,
  reEvaluateAllActiveBatches,
} = require("../services/flockPulseService");

/**
 * GET /api/v1/alerts
 * Lists Flock Pulse alerts with filters plus farm-wide active/critical counts.
 */
const listAlerts = asyncHandler(async (req, res) => {
  const { status, severity, batchId, shedId } = res.locals.validatedQuery || {};
  const filter = {};

  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (batchId) {
    filter.batchId = batchId;
  } else if (shedId) {
    const shedBatches = await Batch.find({ shedId }).select("_id").lean();
    filter.batchId = { $in: shedBatches.map((b) => b._id) };
  }

  const [alerts, summaryAgg] = await Promise.all([
    Alert.find(filter)
      .populate({
        path: "batchId",
        select: "batchCode breed shedId currentBirdCount status",
        populate: { path: "shedId", select: "shedCode name" },
      })
      .sort({ status: 1, recordDate: -1, createdAt: -1 })
      .lean(),
    Alert.aggregate([
      {
        $group: {
          _id: { status: "$status", severity: "$severity" },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const counts = {
    active: 0,
    acknowledged: 0,
    resolved: 0,
    criticalActive: 0,
  };

  for (const row of summaryAgg) {
    counts[row._id.status] = (counts[row._id.status] || 0) + row.count;
    if (row._id.status === "active" && row._id.severity === "critical") {
      counts.criticalActive += row.count;
    }
  }

  res.status(200).json({
    success: true,
    data: {
      alerts,
      counts,
    },
  });
});

/**
 * PATCH /api/v1/alerts/:id/status
 */
const updateAlertStatus = asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) {
    throw new ApiError(404, "Alert not found");
  }

  const { status } = req.body;
  alert.status = status;

  if (status === "acknowledged") {
    alert.acknowledgedAt = new Date();
  } else if (status === "resolved") {
    alert.resolvedAt = new Date();
  } else if (status === "active") {
    alert.resolvedAt = null;
  }

  await alert.save();

  res.status(200).json({
    success: true,
    message: `Alert marked as ${status}`,
    data: alert,
  });
});

/**
 * GET /api/v1/alerts/config
 */
const getPulseConfig = asyncHandler(async (req, res) => {
  const config = await getOrCreatePulseConfig();
  res.status(200).json({
    success: true,
    data: {
      config,
      illustrativeDefaults: DEFAULT_FLOCK_PULSE_RULES,
    },
  });
});

/**
 * PUT /api/v1/alerts/config
 * Saves farmer-customized thresholds and re-evaluates active batches.
 */
const updatePulseConfig = asyncHandler(async (req, res) => {
  const config = await getOrCreatePulseConfig();
  config.rules = req.body.rules;
  config.isIllustrativeDefault = false;
  await config.save();

  const evalSummary = await reEvaluateAllActiveBatches();

  res.status(200).json({
    success: true,
    message: "Flock Pulse thresholds updated and active batches re-evaluated",
    data: {
      config,
      evaluation: evalSummary,
    },
  });
});

/**
 * POST /api/v1/alerts/config/reset
 * Resets Flock Pulse thresholds back to illustrative operational defaults.
 */
const resetPulseConfig = asyncHandler(async (req, res) => {
  const config = await getOrCreatePulseConfig();
  config.rules = DEFAULT_FLOCK_PULSE_RULES;
  config.isIllustrativeDefault = true;
  await config.save();

  const evalSummary = await reEvaluateAllActiveBatches();

  res.status(200).json({
    success: true,
    message: "Reset to illustrative operational defaults and re-evaluated",
    data: {
      config,
      evaluation: evalSummary,
    },
  });
});

/**
 * POST /api/v1/alerts/evaluate
 * Manually re-runs Flock Pulse across all active batches' recorded logs.
 */
const evaluatePulseNow = asyncHandler(async (req, res) => {
  const evalSummary = await reEvaluateAllActiveBatches();
  res.status(200).json({
    success: true,
    message: "Flock Pulse evaluation completed",
    data: evalSummary,
  });
});

module.exports = {
  listAlerts,
  updateAlertStatus,
  getPulseConfig,
  updatePulseConfig,
  resetPulseConfig,
  evaluatePulseNow,
};
