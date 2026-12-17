const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const {
  buildBatchPerformanceReport,
  convertReportToCsv,
} = require("../src/services/analyticsService");

describe("Batch Performance Report & CSV Service", () => {
  it("computes direct INR expenses, cost per live bird, and farm overhead totals", () => {
    const report = buildBatchPerformanceReport({
      batches: [
        {
          _id: "b1",
          batchCode: "DEMO-B26-01",
          shedId: { shedCode: "SHED-A" },
          breed: "Cobb 500",
          status: "active",
          placementDate: "2026-12-01T00:00:00.000Z",
          initialBirdCount: 1000,
          currentBirdCount: 950,
        },
      ],
      dailyRecords: [
        {
          batchId: "b1",
          date: "2026-12-10T00:00:00.000Z",
          ageInDays: 9,
          feedConsumedKg: 400,
          waterConsumedLiters: 760,
          avgWeightGrams: 500,
        },
      ],
      expenses: [
        { batchId: "b1", amountInr: 95000 },
        { batchId: null, amountInr: 15000 },
      ],
    });

    assert.equal(report.rows.length, 1);
    assert.equal(report.rows[0].directExpensesInr, 95000);
    assert.equal(report.rows[0].costPerLiveBirdInr, 100);
    assert.equal(report.rows[0].avgWaterFeedRatio, 1.9);
    assert.equal(report.totals.totalDirectExpensesInr, 95000);
    assert.equal(report.totals.overheadExpensesInr, 15000);
    assert.equal(report.totals.totalFarmSpendInr, 110000);
  });

  it("exports valid CSV with proper escaping for commas and quotes", () => {
    const csv = convertReportToCsv([
      {
        batchCode: 'DEMO-"A"',
        shedCode: "SHED-A",
        breed: "Cobb, 500",
        status: "active",
        ageInDays: 18,
        initialBirdCount: 4500,
        currentBirdCount: 4400,
        totalMortality: 100,
        livabilityPercent: 97.78,
        totalFeedKg: 3500,
        totalWaterLiters: 6500,
        avgWaterFeedRatio: 1.86,
        latestWeightGrams: 735,
        estimatedFcr: 1.08,
        directExpensesInr: 364000,
        costPerLiveBirdInr: 83,
      },
    ]);

    const lines = csv.split("\n");
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^Batch Code,Shed,Breed/);
    assert.ok(lines[1].includes('"DEMO-""A"""'));
    assert.ok(lines[1].includes('"Cobb, 500"'));
  });
});

describe("Expenses & Reports API Request Validation", () => {
  it("POST /api/v1/expenses rejects invalid category and zero/negative INR amount", async () => {
    const response = await request(app).post("/api/v1/expenses").send({
      category: "invalid_category",
      amountInr: 0,
      date: "2026-12-16",
      description: "x",
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.ok(response.body.details.length >= 2);
  });

  it("GET /api/v1/reports/batches rejects invalid status query parameter", async () => {
    const response = await request(app).get(
      "/api/v1/reports/batches?status=archived"
    );

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });
});
