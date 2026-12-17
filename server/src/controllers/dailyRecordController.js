const Batch = require("../models/Batch");
const DailyRecord = require("../models/DailyRecord");
const Alert = require("../models/Alert");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const {
  normalizeUtcDate,
  computeRecordAgeInDays,
  calculateNextLiveBirdCount,
  computeDailyRecordMetrics,
} = require("../services/dailyRecordService");
const {
  evaluateAlertsForSingleRecord,
} = require("../services/flockPulseService");

/**
 * GET /api/v1/daily-records
 * Lists daily farm records with optional ?batchId=..., ?shedId=..., and ?limit= filters.
 */
const listDailyRecords = asyncHandler(async (req, res) => {
  const { batchId, shedId, limit } = res.locals.validatedQuery || {};
  const filter = {};

  if (batchId) {
    filter.batchId = batchId;
  } else if (shedId) {
    const shedBatches = await Batch.find({ shedId }).select("_id").lean();
    filter.batchId = { $in: shedBatches.map((b) => b._id) };
  }

  let query = DailyRecord.find(filter)
    .populate({
      path: "batchId",
      select: "batchCode breed shedId initialBirdCount currentBirdCount status",
      populate: {
        path: "shedId",
        select: "shedCode name",
      },
    })
    .sort({ date: -1, createdAt: -1 });

  if (limit) {
    query = query.limit(limit);
  }

  const records = await query.lean();

  res.status(200).json({
    success: true,
    data: records.map((record) => computeDailyRecordMetrics(record)),
  });
});

/**
 * POST /api/v1/daily-records
 * Logs a daily record for an active batch and automatically updates Batch.currentBirdCount.
 */
const createDailyRecord = asyncHandler(async (req, res) => {
  const {
    batchId,
    date,
    mortalityCount,
    feedConsumedKg,
    waterConsumedLiters,
    avgWeightGrams,
    notes,
  } = req.body;

  const batch = await Batch.findById(batchId);
  if (!batch) {
    throw new ApiError(404, "Selected batch was not found");
  }

  if (batch.status !== "active") {
    throw new ApiError(
      400,
      `Cannot log daily records for ${batch.batchCode} because it is already harvested`
    );
  }

  const normalizedDate = normalizeUtcDate(date);
  const ageInDays = computeRecordAgeInDays(batch.placementDate, normalizedDate);

  const existingRecord = await DailyRecord.findOne({
    batchId: batch._id,
    date: normalizedDate,
  }).lean();

  if (existingRecord) {
    throw new ApiError(
      409,
      `A daily record already exists for ${batch.batchCode} on ${normalizedDate
        .toISOString()
        .slice(0, 10)}. Edit the existing record instead.`
    );
  }

  const nextLiveCount = calculateNextLiveBirdCount({
    initialBirdCount: batch.initialBirdCount,
    currentBirdCount: batch.currentBirdCount,
    previousMortality: 0,
    nextMortality: mortalityCount,
  });

  const record = await DailyRecord.create({
    batchId: batch._id,
    date: normalizedDate,
    ageInDays,
    mortalityCount,
    feedConsumedKg,
    waterConsumedLiters,
    avgWeightGrams,
    notes,
  });

  try {
    batch.currentBirdCount = nextLiveCount;
    await batch.save();
  } catch (err) {
    // Roll back the daily record if batch bird-count sync fails
    await record.deleteOne();
    throw err;
  }

  const triggeredAlertsCount = await evaluateAlertsForSingleRecord(batch, record);

  const populated = await DailyRecord.findById(record._id)
    .populate({
      path: "batchId",
      select: "batchCode breed shedId initialBirdCount currentBirdCount status",
      populate: {
        path: "shedId",
        select: "shedCode name",
      },
    })
    .lean();

  res.status(201).json({
    success: true,
    message:
      triggeredAlertsCount > 0
        ? `Daily log saved — Flock Pulse flagged ${triggeredAlertsCount} operational pattern(s)`
        : "Daily farm record logged and live bird count updated",
    data: computeDailyRecordMetrics(populated),
    meta: { triggeredAlertsCount },
  });
});

/**
 * PATCH /api/v1/daily-records/:id
 * Edits a daily record and reconciles Batch.currentBirdCount if mortality changed.
 */
const updateDailyRecord = asyncHandler(async (req, res) => {
  const record = await DailyRecord.findById(req.params.id);
  if (!record) {
    throw new ApiError(404, "Daily record not found");
  }

  const batch = await Batch.findById(record.batchId);
  if (!batch) {
    throw new ApiError(404, "Associated batch not found");
  }

  const previousMortality = record.mortalityCount;
  const nextMortality =
    req.body.mortalityCount !== undefined
      ? req.body.mortalityCount
      : previousMortality;

  const nextLiveCount = calculateNextLiveBirdCount({
    initialBirdCount: batch.initialBirdCount,
    currentBirdCount: batch.currentBirdCount,
    previousMortality,
    nextMortality,
  });

  Object.assign(record, req.body);
  await record.save();

  if (nextLiveCount !== batch.currentBirdCount) {
    batch.currentBirdCount = nextLiveCount;
    await batch.save();
  }

  const triggeredAlertsCount = await evaluateAlertsForSingleRecord(batch, record);

  const populated = await DailyRecord.findById(record._id)
    .populate({
      path: "batchId",
      select: "batchCode breed shedId initialBirdCount currentBirdCount status",
      populate: {
        path: "shedId",
        select: "shedCode name",
      },
    })
    .lean();

  res.status(200).json({
    success: true,
    message: "Daily record updated",
    data: computeDailyRecordMetrics(populated),
    meta: { triggeredAlertsCount },
  });
});

/**
 * DELETE /api/v1/daily-records/:id
 * Deletes a daily record and restores its mortality count to Batch.currentBirdCount.
 */
const deleteDailyRecord = asyncHandler(async (req, res) => {
  const record = await DailyRecord.findById(req.params.id);
  if (!record) {
    throw new ApiError(404, "Daily record not found");
  }

  const batch = await Batch.findById(record.batchId);
  if (batch) {
    batch.currentBirdCount = calculateNextLiveBirdCount({
      initialBirdCount: batch.initialBirdCount,
      currentBirdCount: batch.currentBirdCount,
      previousMortality: record.mortalityCount,
      nextMortality: 0,
    });
    await batch.save();
  }

  await Promise.all([
    Alert.deleteMany({ dailyRecordId: record._id }),
    record.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: "Daily record deleted and bird count reconciled",
  });
});

module.exports = {
  listDailyRecords,
  createDailyRecord,
  updateDailyRecord,
  deleteDailyRecord,
};
