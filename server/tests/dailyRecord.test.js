const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const {
  normalizeUtcDate,
  computeRecordAgeInDays,
  calculateNextLiveBirdCount,
  computeDailyRecordMetrics,
} = require("../src/services/dailyRecordService");

describe("Daily Record Service Domain Rules", () => {
  it("normalizes date inputs to UTC midnight", () => {
    const normalized = normalizeUtcDate("2026-12-16T18:45:10.000Z");
    assert.equal(normalized.toISOString(), "2026-12-16T00:00:00.000Z");
  });

  it("computes flock ageInDays and rejects dates before placementDate", () => {
    assert.equal(
      computeRecordAgeInDays("2026-12-01", "2026-12-16"),
      15
    );

    assert.throws(
      () => computeRecordAgeInDays("2026-12-10", "2026-12-08"),
      (err) => err.statusCode === 400 && /earlier than/i.test(err.message)
    );
  });

  it("reconciles Batch.currentBirdCount on create, edit, and delete", () => {
    // Create log with 12 mortality out of 2500 live birds
    const afterCreate = calculateNextLiveBirdCount({
      initialBirdCount: 2500,
      currentBirdCount: 2500,
      previousMortality: 0,
      nextMortality: 12,
    });
    assert.equal(afterCreate, 2488);

    // Edit log from 12 mortality down to 8 mortality -> restores 4 birds
    const afterEdit = calculateNextLiveBirdCount({
      initialBirdCount: 2500,
      currentBirdCount: afterCreate,
      previousMortality: 12,
      nextMortality: 8,
    });
    assert.equal(afterEdit, 2492);

    // Delete log with 8 mortality -> restores all 8 birds
    const afterDelete = calculateNextLiveBirdCount({
      initialBirdCount: 2500,
      currentBirdCount: afterEdit,
      previousMortality: 8,
      nextMortality: 0,
    });
    assert.equal(afterDelete, 2500);
  });

  it("rejects mortality exceeding available live birds", () => {
    assert.throws(
      () =>
        calculateNextLiveBirdCount({
          initialBirdCount: 100,
          currentBirdCount: 15,
          previousMortality: 2,
          nextMortality: 20,
        }),
      (err) => err.statusCode === 400 && /cannot exceed/i.test(err.message)
    );
  });

  it("computes waterToFeedRatio safely when feed is positive or zero", () => {
    const withFeed = computeDailyRecordMetrics({
      feedConsumedKg: 100,
      waterConsumedLiters: 185,
    });
    assert.equal(withFeed.waterToFeedRatio, 1.85);

    const zeroFeed = computeDailyRecordMetrics({
      feedConsumedKg: 0,
      waterConsumedLiters: 40,
    });
    assert.equal(zeroFeed.waterToFeedRatio, null);
  });
});

describe("Daily Record API Request Validation", () => {
  it("POST /api/v1/daily-records rejects negative metrics and invalid batchId with 400", async () => {
    const response = await request(app).post("/api/v1/daily-records").send({
      batchId: "invalid-id",
      date: "2026-12-16",
      mortalityCount: -3,
      feedConsumedKg: -5,
      waterConsumedLiters: 100,
      avgWeightGrams: 5,
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Validation failed");
    assert.ok(response.body.details.length >= 4);
  });

  it("PATCH /api/v1/daily-records/:id rejects empty body updates with 400", async () => {
    const response = await request(app)
      .patch("/api/v1/daily-records/6570c1b2a1b2c3d4e5f60708")
      .send({});

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  it("GET /api/v1/daily-records rejects invalid shedId query parameter with 400", async () => {
    const response = await request(app).get(
      "/api/v1/daily-records?shedId=bad-shed"
    );

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });
});
