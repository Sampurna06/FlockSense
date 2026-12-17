const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const {
  computeBatchMetrics,
  validateShedPlacement,
} = require("../src/services/batchService");

describe("Batch Service Domain Rules", () => {
  it("computes ageInDays, totalMortality, and livabilityPercent accurately", () => {
    const metrics = computeBatchMetrics(
      {
        placementDate: "2026-12-01T00:00:00.000Z",
        initialBirdCount: 5000,
        currentBirdCount: 4925,
        status: "active",
      },
      new Date("2026-12-16T00:00:00.000Z")
    );

    assert.equal(metrics.ageInDays, 15);
    assert.equal(metrics.totalMortality, 75);
    assert.equal(metrics.livabilityPercent, 98.5);
  });

  it("uses harvestDate instead of current date when batch is harvested", () => {
    const metrics = computeBatchMetrics(
      {
        placementDate: "2026-10-01T00:00:00.000Z",
        harvestDate: "2026-11-10T00:00:00.000Z",
        initialBirdCount: 2000,
        currentBirdCount: 1960,
        status: "harvested",
      },
      new Date("2026-12-16T00:00:00.000Z")
    );

    assert.equal(metrics.ageInDays, 40);
    assert.equal(metrics.totalMortality, 40);
    assert.equal(metrics.livabilityPercent, 98);
  });

  it("allows placement when shed is active and capacity is sufficient", () => {
    assert.doesNotThrow(() =>
      validateShedPlacement({
        shed: { name: "Shed A", status: "active", capacity: 5000 },
        activeBirdsInShed: 2000,
        newBirdCount: 3000,
      })
    );
  });

  it("rejects placement when shed is under maintenance", () => {
    assert.throws(
      () =>
        validateShedPlacement({
          shed: { name: "Shed B", status: "maintenance", capacity: 5000 },
          activeBirdsInShed: 0,
          newBirdCount: 1000,
        }),
      (err) => err.statusCode === 400 && /maintenance/i.test(err.message)
    );
  });

  it("rejects placement when new birds exceed remaining shed capacity", () => {
    assert.throws(
      () =>
        validateShedPlacement({
          shed: { name: "Shed A", status: "active", capacity: 5000 },
          activeBirdsInShed: 4200,
          newBirdCount: 1000,
        }),
      (err) => err.statusCode === 400 && /capacity exceeded/i.test(err.message)
    );
  });
});

describe("Shed & Batch API Request Validation", () => {
  it("POST /api/v1/sheds rejects invalid capacity and missing fields with 400", async () => {
    const response = await request(app).post("/api/v1/sheds").send({
      shedCode: "A",
      name: "",
      capacity: -10,
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Validation failed");
    assert.ok(Array.isArray(response.body.details));
    assert.ok(response.body.details.length >= 2);
  });

  it("GET /api/v1/sheds/:id rejects malformed Mongo ObjectId with 400", async () => {
    const response = await request(app).get("/api/v1/sheds/not-a-valid-id");

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  it("POST /api/v1/batches rejects invalid shedId and out-of-range harvest days", async () => {
    const response = await request(app).post("/api/v1/batches").send({
      batchCode: "FS-2026-01",
      shedId: "123",
      placementDate: "2026-12-10",
      initialBirdCount: 0,
      targetHarvestDays: 10,
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.ok(response.body.details.length >= 3);
  });

  it("GET /api/v1/batches rejects invalid status query parameter", async () => {
    const response = await request(app).get("/api/v1/batches?status=unknown");

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });
});
