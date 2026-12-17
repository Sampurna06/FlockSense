const Batch = require("../models/Batch");
const Shed = require("../models/Shed");
const DailyRecord = require("../models/DailyRecord");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const {
  computeBatchMetrics,
  validateShedPlacement,
} = require("../services/batchService");

/**
 * GET /api/v1/batches
 * Supports optional ?shedId=... and ?status=active|harvested filters.
 */
const listBatches = asyncHandler(async (req, res) => {
  const { shedId, status } = res.locals.validatedQuery || {};
  const filter = {};

  if (shedId) filter.shedId = shedId;
  if (status) filter.status = status;

  const batches = await Batch.find(filter)
    .populate("shedId", "shedCode name capacity status")
    .sort({ status: 1, placementDate: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: batches.map((batch) => computeBatchMetrics(batch)),
  });
});

/**
 * GET /api/v1/batches/:id
 */
const getBatchById = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id)
    .populate("shedId", "shedCode name capacity status")
    .lean();

  if (!batch) {
    throw new ApiError(404, "Batch not found");
  }

  res.status(200).json({
    success: true,
    data: computeBatchMetrics(batch),
  });
});

/**
 * POST /api/v1/batches
 */
const createBatch = asyncHandler(async (req, res) => {
  const { shedId, initialBirdCount } = req.body;

  const [shed, activeBatchesInShed] = await Promise.all([
    Shed.findById(shedId).lean(),
    Batch.find({ shedId, status: "active" }).select("currentBirdCount").lean(),
  ]);

  const activeBirdsInShed = activeBatchesInShed.reduce(
    (sum, b) => sum + (b.currentBirdCount || 0),
    0
  );

  validateShedPlacement({
    shed,
    activeBirdsInShed,
    newBirdCount: initialBirdCount,
  });

  const batch = await Batch.create({
    ...req.body,
    currentBirdCount: initialBirdCount,
  });

  const populatedBatch = await Batch.findById(batch._id)
    .populate("shedId", "shedCode name capacity status")
    .lean();

  res.status(201).json({
    success: true,
    message: "Broiler batch created successfully",
    data: computeBatchMetrics(populatedBatch),
  });
});

/**
 * PATCH /api/v1/batches/:id
 */
const updateBatch = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id);
  if (!batch) {
    throw new ApiError(404, "Batch not found");
  }

  const updates = { ...req.body };

  if (updates.status === "harvested" && !updates.harvestDate && !batch.harvestDate) {
    updates.harvestDate = new Date();
  }

  if (updates.status === "active" && batch.status === "harvested") {
    const [shed, otherActiveBatches] = await Promise.all([
      Shed.findById(batch.shedId).lean(),
      Batch.find({
        shedId: batch.shedId,
        status: "active",
        _id: { $ne: batch._id },
      })
        .select("currentBirdCount")
        .lean(),
    ]);

    const activeBirdsInShed = otherActiveBatches.reduce(
      (sum, b) => sum + (b.currentBirdCount || 0),
      0
    );

    validateShedPlacement({
      shed,
      activeBirdsInShed,
      newBirdCount: batch.currentBirdCount,
    });

    updates.harvestDate = null;
  }

  Object.assign(batch, updates);
  await batch.save();

  const populatedBatch = await Batch.findById(batch._id)
    .populate("shedId", "shedCode name capacity status")
    .lean();

  res.status(200).json({
    success: true,
    message: "Batch updated successfully",
    data: computeBatchMetrics(populatedBatch),
  });
});

/**
 * DELETE /api/v1/batches/:id
 */
const deleteBatch = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id);
  if (!batch) {
    throw new ApiError(404, "Batch not found");
  }

  const recordCount = await DailyRecord.countDocuments({ batchId: batch._id });
  if (recordCount > 0) {
    throw new ApiError(
      400,
      "Cannot delete a batch with existing daily records. Mark it as harvested instead."
    );
  }

  await batch.deleteOne();

  res.status(200).json({
    success: true,
    message: "Batch deleted successfully",
  });
});

module.exports = {
  listBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
};
