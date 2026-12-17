const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const { buildDashboardSummary } = require("../src/services/analyticsService");

describe("Dashboard Analytics Service", () => {
  it("computes farm KPIs, estimated FCR, dailyTrends, and growthCurve accurately", () => {
    const summary = buildDashboardSummary({
      sheds: [
        { _id: "s1", shedCode: "SHED-A", status: "active" },
        { _id: "s2", shedCode: "SHED-B", status: "maintenance" },
      ],
      batches: [
        {
          _id: "b1",
          batchCode: "DEMO-B26-01",
          breed: "Cobb 500",
          shedId: { _id: "s1", shedCode: "SHED-A", name: "Shed A" },
          initialBirdCount: 1000,
          currentBirdCount: 980,
          targetHarvestDays: 40,
          status: "active",
        },
      ],
      dailyRecords: [
        {
          batchId: "b1",
          date: "2026-12-14T00:00:00.000Z",
          ageInDays: 14,
          mortalityCount: 10,
          feedConsumedKg: 500,
          waterConsumedLiters: 900,
          avgWeightGrams: 500,
        },
        {
          batchId: "b1",
          date: "2026-12-15T00:00:00.000Z",
          ageInDays: 15,
          mortalityCount: 10,
          feedConsumedKg: 480,
          waterConsumedLiters: 960,
          avgWeightGrams: 1000,
        },
      ],
      activeAlerts: [{ _id: "a1", severity: "critical", status: "active" }],
    });

    assert.equal(summary.kpis.totalSheds, 2);
    assert.equal(summary.kpis.activeSheds, 1);
    assert.equal(summary.kpis.totalLiveBirds, 980);
    assert.equal(summary.kpis.cumulativeMortalityCount, 20);
    assert.equal(summary.kpis.cumulativeMortalityPercent, 2);
    // Total feed = 980 kg; live biomass = 980 birds * 1.0 kg = 980 kg -> FCR = 1.00
    assert.equal(summary.kpis.estimatedFcr, 1);
    assert.equal(summary.kpis.activeAlertsCount, 1);
    assert.equal(summary.kpis.criticalAlertsCount, 1);
    assert.equal(summary.dailyTrends.length, 2);
    assert.equal(summary.growthCurve.length, 2);
    assert.equal(summary.growthCurve[1].avgWeightGrams, 1000);
  });

  it("handles empty farm state safely without NaN or division errors", () => {
    const summary = buildDashboardSummary({
      sheds: [],
      batches: [],
      dailyRecords: [],
      activeAlerts: [],
    });

    assert.equal(summary.kpis.totalLiveBirds, 0);
    assert.equal(summary.kpis.cumulativeMortalityPercent, 0);
    assert.equal(summary.kpis.estimatedFcr, null);
    assert.deepEqual(summary.dailyTrends, []);
    assert.deepEqual(summary.growthCurve, []);
  });
});

describe("Dashboard API Query Validation", () => {
  it("GET /api/v1/dashboard rejects invalid shedId query parameter with 400", async () => {
    const response = await request(app).get("/api/v1/dashboard?shedId=invalid");

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });
});
