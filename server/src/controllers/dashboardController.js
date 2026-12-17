const Shed = require("../models/Shed");
const Batch = require("../models/Batch");
const DailyRecord = require("../models/DailyRecord");
const Alert = require("../models/Alert");
const asyncHandler = require("../utils/asyncHandler");
const { buildDashboardSummary } = require("../services/analyticsService");

/**
 * GET /api/v1/dashboard
 * Returns farm KPIs, 14-day consumption/mortality trends, growth curve,
 * batch snapshots, and active Flock Pulse alerts (supports ?shedId= & ?batchId=).
 */
const getDashboardSummary = asyncHandler(async (req, res) => {
  const { shedId, batchId } = res.locals.validatedQuery || {};

  const shedFilter = shedId ? { _id: shedId } : {};
  const batchFilter = {};
  if (batchId) {
    batchFilter._id = batchId;
  } else if (shedId) {
    batchFilter.shedId = shedId;
  }

  const [sheds, batches] = await Promise.all([
    Shed.find(shedFilter).sort({ shedCode: 1 }).lean(),
    Batch.find(batchFilter)
      .populate("shedId", "shedCode name capacity status")
      .sort({ status: 1, placementDate: -1 })
      .lean(),
  ]);

  const batchIds = batches.map((b) => b._id);

  const [dailyRecords, activeAlerts] = await Promise.all([
    batchIds.length > 0
      ? DailyRecord.find({ batchId: { $in: batchIds } })
          .sort({ date: 1 })
          .lean()
      : [],
    batchIds.length > 0
      ? Alert.find({ batchId: { $in: batchIds }, status: "active" })
          .populate({
            path: "batchId",
            select: "batchCode shedId",
            populate: { path: "shedId", select: "shedCode name" },
          })
          .sort({ severity: 1, recordDate: -1 })
          .lean()
      : [],
  ]);

  const summary = buildDashboardSummary({
    sheds,
    batches,
    dailyRecords,
    activeAlerts,
  });

  const hasDemoBatches = batches.some((b) =>
    String(b.batchCode || "").startsWith("DEMO-")
  );

  res.status(200).json({
    success: true,
    data: {
      ...summary,
      isDemoDataPresent: hasDemoBatches,
    },
  });
});

module.exports = {
  getDashboardSummary,
};
