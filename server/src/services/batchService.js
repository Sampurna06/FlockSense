const ApiError = require("../utils/ApiError");

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Computes age in days, total mortality, and livability percentage for a batch.
 */
function computeBatchMetrics(batch, referenceDate = new Date()) {
  const plain = typeof batch.toObject === "function" ? batch.toObject() : { ...batch };
  const start = new Date(plain.placementDate);
  const end = plain.harvestDate ? new Date(plain.harvestDate) : new Date(referenceDate);

  const rawDays = Math.floor((end.getTime() - start.getTime()) / MS_PER_DAY);
  const ageInDays = Number.isFinite(rawDays) ? Math.max(0, rawDays) : 0;

  const initial = Number(plain.initialBirdCount) || 0;
  const current = Number(plain.currentBirdCount) || 0;
  const totalMortality = Math.max(0, initial - current);
  const livabilityPercent =
    initial > 0 ? Number(((current / initial) * 100).toFixed(2)) : 0;

  return {
    ...plain,
    ageInDays,
    totalMortality,
    livabilityPercent,
  };
}

/**
 * Ensures a shed is active and has enough remaining capacity for a new batch.
 */
function validateShedPlacement({ shed, activeBirdsInShed, newBirdCount }) {
  if (!shed) {
    throw new ApiError(404, "Selected shed was not found");
  }

  if (shed.status !== "active") {
    throw new ApiError(
      400,
      `Cannot place a batch in ${shed.name} while it is under maintenance`
    );
  }

  const remainingCapacity = shed.capacity - activeBirdsInShed;
  if (newBirdCount > remainingCapacity) {
    throw new ApiError(
      400,
      `Shed capacity exceeded: ${shed.name} has ${remainingCapacity.toLocaleString("en-IN")} remaining bird capacity (${activeBirdsInShed.toLocaleString("en-IN")} active / ${shed.capacity.toLocaleString("en-IN")} max)`
    );
  }
}

module.exports = {
  computeBatchMetrics,
  validateShedPlacement,
};
