const Shed = require("../models/Shed");
const Batch = require("../models/Batch");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { computeBatchMetrics } = require("../services/batchService");

/**
 * GET /api/v1/sheds
 * Lists all sheds along with active batch count and current bird occupancy.
 */
const listSheds = asyncHandler(async (req, res) => {
  const [sheds, activeSummary] = await Promise.all([
    Shed.find().sort({ shedCode: 1 }).lean(),
    Batch.aggregate([
      { $match: { status: "active" } },
      {
        $group: {
          _id: "$shedId",
          activeBatchCount: { $sum: 1 },
          currentActiveBirds: { $sum: "$currentBirdCount" },
        },
      },
    ]),
  ]);

  const summaryMap = new Map(
    activeSummary.map((item) => [String(item._id), item])
  );

  const enrichedSheds = sheds.map((shed) => {
    const stats = summaryMap.get(String(shed._id)) || {
      activeBatchCount: 0,
      currentActiveBirds: 0,
    };
    const utilizationPercent =
      shed.capacity > 0
        ? Number(((stats.currentActiveBirds / shed.capacity) * 100).toFixed(1))
        : 0;

    return {
      ...shed,
      activeBatchCount: stats.activeBatchCount,
      currentActiveBirds: stats.currentActiveBirds,
      utilizationPercent,
    };
  });

  res.status(200).json({
    success: true,
    data: enrichedSheds,
  });
});

/**
 * GET /api/v1/sheds/:id
 * Fetches a single shed and its associated batches.
 */
const getShedById = asyncHandler(async (req, res) => {
  const shed = await Shed.findById(req.params.id).lean();
  if (!shed) {
    throw new ApiError(404, "Shed not found");
  }

  const batches = await Batch.find({ shedId: shed._id })
    .sort({ placementDate: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      ...shed,
      batches: batches.map((b) => computeBatchMetrics(b)),
    },
  });
});

/**
 * POST /api/v1/sheds
 */
const createShed = asyncHandler(async (req, res) => {
  const shed = await Shed.create(req.body);

  res.status(201).json({
    success: true,
    message: "Shed created successfully",
    data: {
      ...shed.toObject(),
      activeBatchCount: 0,
      currentActiveBirds: 0,
      utilizationPercent: 0,
    },
  });
});

/**
 * PATCH /api/v1/sheds/:id
 */
const updateShed = asyncHandler(async (req, res) => {
  const shed = await Shed.findById(req.params.id);
  if (!shed) {
    throw new ApiError(404, "Shed not found");
  }

  const activeBatches = await Batch.find({
    shedId: shed._id,
    status: "active",
  }).lean();

  if (req.body.status === "maintenance" && activeBatches.length > 0) {
    throw new ApiError(
      400,
      "Cannot switch this shed to maintenance while it houses an active batch"
    );
  }

  const currentActiveBirds = activeBatches.reduce(
    (sum, batch) => sum + (batch.currentBirdCount || 0),
    0
  );

  if (
    req.body.capacity !== undefined &&
    req.body.capacity < currentActiveBirds
  ) {
    throw new ApiError(
      400,
      `Capacity cannot be lower than the ${currentActiveBirds.toLocaleString("en-IN")} active birds currently housed in this shed`
    );
  }

  Object.assign(shed, req.body);
  await shed.save();

  res.status(200).json({
    success: true,
    message: "Shed updated successfully",
    data: shed,
  });
});

/**
 * DELETE /api/v1/sheds/:id
 */
const deleteShed = asyncHandler(async (req, res) => {
  const shed = await Shed.findById(req.params.id);
  if (!shed) {
    throw new ApiError(404, "Shed not found");
  }

  const linkedBatchesCount = await Batch.countDocuments({ shedId: shed._id });
  if (linkedBatchesCount > 0) {
    throw new ApiError(
      400,
      "Cannot delete a shed that has existing batch records"
    );
  }

  await shed.deleteOne();

  res.status(200).json({
    success: true,
    message: "Shed deleted successfully",
  });
});

module.exports = {
  listSheds,
  getShedById,
  createShed,
  updateShed,
  deleteShed,
};
