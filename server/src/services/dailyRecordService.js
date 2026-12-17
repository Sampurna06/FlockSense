const ApiError = require("../utils/ApiError");

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Normalizes any Date or date string to UTC midnight (00:00:00.000Z)
 * so duplicate logs on the same calendar day are reliably prevented.
 */
function normalizeUtcDate(input) {
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, "Invalid date value");
  }
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
}

/**
 * Calculates the flock's age in days on the given record date and ensures
 * the log is not dated before the batch placement date.
 */
function computeRecordAgeInDays(placementDate, recordDate) {
  const start = normalizeUtcDate(placementDate);
  const current = normalizeUtcDate(recordDate);
  const diffDays = Math.floor((current.getTime() - start.getTime()) / MS_PER_DAY);

  if (diffDays < 0) {
    throw new ApiError(
      400,
      "Record date cannot be earlier than the batch placement date"
    );
  }

  return diffDays;
}

/**
 * Computes the updated Batch.currentBirdCount when a daily record is created,
 * edited, or deleted, preventing mortality from exceeding available live birds.
 */
function calculateNextLiveBirdCount({
  initialBirdCount,
  currentBirdCount,
  previousMortality = 0,
  nextMortality = 0,
}) {
  const restoredCount = currentBirdCount + previousMortality;

  if (nextMortality > restoredCount) {
    throw new ApiError(
      400,
      `Mortality (${nextMortality}) cannot exceed available live birds (${restoredCount})`
    );
  }

  const nextCount = restoredCount - nextMortality;
  if (typeof initialBirdCount === "number") {
    return Math.min(initialBirdCount, Math.max(0, nextCount));
  }
  return Math.max(0, nextCount);
}

/**
 * Enriches a daily record with derived operational metrics for UI display.
 */
function computeDailyRecordMetrics(record) {
  const plain = typeof record.toObject === "function" ? record.toObject() : { ...record };
  const feed = Number(plain.feedConsumedKg) || 0;
  const water = Number(plain.waterConsumedLiters) || 0;

  const waterToFeedRatio =
    feed > 0 ? Number((water / feed).toFixed(2)) : null;

  return {
    ...plain,
    waterToFeedRatio,
  };
}

module.exports = {
  normalizeUtcDate,
  computeRecordAgeInDays,
  calculateNextLiveBirdCount,
  computeDailyRecordMetrics,
};
