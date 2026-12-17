const Batch = require("../models/Batch");
const DailyRecord = require("../models/DailyRecord");
const { Expense } = require("../models/Expense");
const asyncHandler = require("../utils/asyncHandler");
const {
  buildBatchPerformanceReport,
  convertReportToCsv,
} = require("../services/analyticsService");

async function loadFilteredReport(query = {}) {
  const { shedId, status } = query;
  const batchFilter = {};
  if (shedId) batchFilter.shedId = shedId;
  if (status) batchFilter.status = status;

  const batches = await Batch.find(batchFilter)
    .populate("shedId", "shedCode name")
    .sort({ status: 1, placementDate: -1 })
    .lean();

  const batchIds = batches.map((b) => b._id);

  const [dailyRecords, expenses] = await Promise.all([
    batchIds.length > 0
      ? DailyRecord.find({ batchId: { $in: batchIds } }).lean()
      : [],
    Expense.find().lean(),
  ]);

  return buildBatchPerformanceReport({ batches, dailyRecords, expenses });
}

/**
 * GET /api/v1/reports/batches
 */
const getBatchReport = asyncHandler(async (req, res) => {
  const report = await loadFilteredReport(res.locals.validatedQuery);
  res.status(200).json({
    success: true,
    data: report,
  });
});

/**
 * GET /api/v1/reports/batches/export
 */
const exportBatchReportCsv = asyncHandler(async (req, res) => {
  const report = await loadFilteredReport(res.locals.validatedQuery);
  const csv = convertReportToCsv(report.rows);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="flocksense-batch-report.csv"'
  );
  res.status(200).send(csv);
});

module.exports = {
  getBatchReport,
  exportBatchReportCsv,
};
