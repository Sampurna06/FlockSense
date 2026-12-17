const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const {
  evaluateRecordAgainstHistory,
} = require("../src/services/flockPulseService");
const {
  DEFAULT_FLOCK_PULSE_RULES,
} = require("../src/models/FlockPulseConfig");

const sampleBatch = {
  _id: "6570c1b2a1b2c3d4e5f60708",
  batchCode: "FS-B26-01",
  initialBirdCount: 2500,
};

const normalHistory = [
  {
    date: "2026-12-08",
    ageInDays: 8,
    mortalityCount: 4,
    feedConsumedKg: 140,
    waterConsumedLiters: 252,
    avgWeightGrams: 220,
  },
  {
    date: "2026-12-09",
    ageInDays: 9,
    mortalityCount: 5,
    feedConsumedKg: 150,
    waterConsumedLiters: 270,
    avgWeightGrams: 260,
  },
  {
    date: "2026-12-10",
    ageInDays: 10,
    mortalityCount: 4,
    feedConsumedKg: 160,
    waterConsumedLiters: 288,
    avgWeightGrams: 305,
  },
];

describe("Flock Pulse Explainable Rule Engine", () => {
  it("stays silent when all operational metrics are within configured bands", () => {
    const alerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory,
      record: {
        date: "2026-12-11",
        ageInDays: 11,
        mortalityCount: 4,
        feedConsumedKg: 168,
        waterConsumedLiters: 305,
        avgWeightGrams: 355,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });

    assert.equal(alerts.length, 0);
  });

  it("triggers explainable MORTALITY_SPIKE when mortality exceeds ceiling or rolling baseline", () => {
    const alerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory,
      record: {
        date: "2026-12-11",
        ageInDays: 11,
        mortalityCount: 18,
        feedConsumedKg: 165,
        waterConsumedLiters: 300,
        avgWeightGrams: 350,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });

    const mortAlert = alerts.find((a) => a.ruleCode === "MORTALITY_SPIKE");
    assert.ok(mortAlert);
    assert.equal(mortAlert.severity, "critical");
    assert.ok(mortAlert.evidence.observedText.includes("18 birds"));
    assert.ok(mortAlert.suggestedChecks.length >= 2);
  });

  it("triggers FEED_DROP when feed consumption falls below configured drop threshold", () => {
    const alerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory,
      record: {
        date: "2026-12-11",
        ageInDays: 11,
        mortalityCount: 4,
        feedConsumedKg: 110, // ~26.7% drop vs 150 kg 3-day avg
        waterConsumedLiters: 210, // ratio 1.91 (normal)
        avgWeightGrams: 350,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });

    const feedAlert = alerts.find((a) => a.ruleCode === "FEED_DROP");
    assert.ok(feedAlert);
    assert.equal(feedAlert.severity, "critical");
    assert.ok(feedAlert.evidence.baselineText.includes("150.0 kg"));
  });

  it("triggers WATER_FEED_RATIO and adapts when farmer changes configured thresholds", () => {
    const record = {
      date: "2026-12-11",
      ageInDays: 11,
      mortalityCount: 3,
      feedConsumedKg: 160,
      waterConsumedLiters: 432, // ratio = 2.70 L/kg
      avgWeightGrams: 350,
    };

    const withDefaults = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory,
      record,
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });
    assert.ok(withDefaults.some((a) => a.ruleCode === "WATER_FEED_RATIO"));

    const customRules = {
      ...DEFAULT_FLOCK_PULSE_RULES,
      waterFeedRatio: { enabled: true, minRatio: 1.4, maxRatio: 2.9 },
    };
    const withRelaxedCap = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory,
      record,
      rules: customRules,
      isThresholdIllustrative: false,
    });
    assert.equal(
      withRelaxedCap.some((a) => a.ruleCode === "WATER_FEED_RATIO"),
      false
    );
  });

  it("triggers GROWTH_STAGNATION on flat or negative weight gain after day 3", () => {
    const alerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory,
      record: {
        date: "2026-12-11",
        ageInDays: 11,
        mortalityCount: 4,
        feedConsumedKg: 162,
        waterConsumedLiters: 295,
        avgWeightGrams: 300, // lower than day 10's 305g
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });

    const growthAlert = alerts.find((a) => a.ruleCode === "GROWTH_STAGNATION");
    assert.ok(growthAlert);
    assert.equal(growthAlert.severity, "critical");
  });

  it("never claims to diagnose poultry diseases in generated alert copy", () => {
    const alerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory,
      record: {
        date: "2026-12-11",
        ageInDays: 11,
        mortalityCount: 25,
        feedConsumedKg: 80,
        waterConsumedLiters: 350,
        avgWeightGrams: 290,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });

    assert.equal(alerts.length, 4);
    for (const alert of alerts) {
      assert.equal(
        /\bdiagnos(e|is|tic)\b/i.test(`${alert.title} ${alert.explanation}`),
        false
      );
    }
  });

  it("handles 0, 1, and 2 prior records safely across lookback rules", () => {
    const baseRecord = {
      date: "2026-12-03",
      ageInDays: 3,
      mortalityCount: 15, // 0.6% of 2500 -> triggers MORTALITY_SPIKE ceiling
      feedConsumedKg: 50,
      waterConsumedLiters: 90,
      avgWeightGrams: 80,
    };

    // 0 prior records: mortality ceiling + water/feed evaluate; feed drop & growth stay silent
    const zeroPrev = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: [],
      record: baseRecord,
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });
    assert.equal(zeroPrev.length, 1);
    assert.equal(zeroPrev[0].ruleCode, "MORTALITY_SPIKE");
    assert.match(zeroPrev[0].evidence.baselineText, /Insufficient prior days/);

    // 1 prior record: growth can evaluate (>= day 3), feed drop still needs >= 2 prior days
    const onePrev = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: [
        {
          date: "2026-12-02",
          ageInDays: 2,
          mortalityCount: 2,
          feedConsumedKg: 100,
          waterConsumedLiters: 180,
          avgWeightGrams: 75,
        },
      ],
      record: { ...baseRecord, mortalityCount: 2 },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });
    assert.equal(
      onePrev.some((a) => a.ruleCode === "FEED_DROP"),
      false
    );
    assert.ok(onePrev.some((a) => a.ruleCode === "GROWTH_STAGNATION"));

    // 2 prior records: feed drop now evaluates, while mortality rolling avg (<3 days) does not
    const twoPrev = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory.slice(0, 2),
      record: {
        date: "2026-12-10",
        ageInDays: 10,
        mortalityCount: 6, // 0.24% (below 0.5% ceiling), would be >=2x 4.5 avg only if 3+ days existed
        feedConsumedKg: 100, // ~31% drop vs 145 kg 2-day avg
        waterConsumedLiters: 185,
        avgWeightGrams: 320,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });
    assert.ok(twoPrev.some((a) => a.ruleCode === "FEED_DROP"));
    assert.equal(
      twoPrev.some((a) => a.ruleCode === "MORTALITY_SPIKE"),
      false
    );
  });

  it("clamps birdsAtStartOfDay safely when cumulative prior mortality exceeds initialBirdCount", () => {
    const alerts = evaluateRecordAgainstHistory({
      batch: { ...sampleBatch, initialBirdCount: 10 },
      previousRecords: [
        {
          date: "2026-12-08",
          ageInDays: 8,
          mortalityCount: 12,
          feedConsumedKg: 50,
          waterConsumedLiters: 90,
          avgWeightGrams: 200,
        },
      ],
      record: {
        date: "2026-12-09",
        ageInDays: 9,
        mortalityCount: 3,
        feedConsumedKg: 50,
        waterConsumedLiters: 90,
        avgWeightGrams: 240,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });

    const mortAlert = alerts.find((a) => a.ruleCode === "MORTALITY_SPIKE");
    assert.ok(mortAlert);
    assert.ok(!mortAlert.evidence.observedText.includes("NaN"));
    assert.ok(!mortAlert.evidence.observedText.includes("Infinity"));
  });

  it("handles zero feed and zero water inputs without division-by-zero errors", () => {
    const zeroPriorFeedHistory = normalHistory.map((r) => ({
      ...r,
      feedConsumedKg: 0,
    }));

    // Zero feed today and zero prior feed -> neither WATER_FEED_RATIO nor FEED_DROP divides by zero
    const zeroFeedAlerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: zeroPriorFeedHistory,
      record: {
        date: "2026-12-11",
        ageInDays: 11,
        mortalityCount: 0,
        feedConsumedKg: 0,
        waterConsumedLiters: 100,
        avgWeightGrams: 350,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });
    assert.equal(zeroFeedAlerts.length, 0);

    // Zero water with positive feed -> ratio 0.00 triggers critical low WATER_FEED_RATIO
    const zeroWaterAlerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory,
      record: {
        date: "2026-12-11",
        ageInDays: 11,
        mortalityCount: 2,
        feedConsumedKg: 160,
        waterConsumedLiters: 0,
        avgWeightGrams: 350,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });
    const ratioAlert = zeroWaterAlerts.find(
      (a) => a.ruleCode === "WATER_FEED_RATIO"
    );
    assert.ok(ratioAlert);
    assert.equal(ratioAlert.severity, "critical");
    assert.ok(ratioAlert.evidence.observedText.startsWith("0 L/kg"));
  });

  it("handles duplicate or negative elapsed ages safely in GROWTH_STAGNATION", () => {
    const alerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: normalHistory, // last record ageInDays = 10, avgWeight = 305
      record: {
        date: "2026-12-11",
        ageInDays: 9, // negative elapsed age vs prior record's 10
        mortalityCount: 2,
        feedConsumedKg: 160,
        waterConsumedLiters: 290,
        avgWeightGrams: 310, // +5g over last record, clamped to 1 day -> 5 g/day (<15)
      },
      rules: {
        ...DEFAULT_FLOCK_PULSE_RULES,
        growthStagnation: {
          enabled: true,
          minDailyGainGrams: 15,
          lookbackRecords: 1,
        },
      },
    });

    const growthAlert = alerts.find((a) => a.ruleCode === "GROWTH_STAGNATION");
    assert.ok(growthAlert);
    assert.equal(growthAlert.severity, "warning");
    assert.ok(growthAlert.evidence.observedText.startsWith("5 g/day"));
    assert.ok(!growthAlert.evidence.observedText.includes("NaN"));
    assert.ok(!growthAlert.evidence.observedText.includes("Infinity"));
  });

  it("does not falsely trigger rolling mortality baseline when historical mortality is zero", () => {
    const zeroMortHistory = normalHistory.map((r) => ({
      ...r,
      mortalityCount: 0,
    }));

    // 4 birds out of 2500 = 0.16% (above minBirdsThreshold 3, below 0.5% ceiling)
    const alerts = evaluateRecordAgainstHistory({
      batch: sampleBatch,
      previousRecords: zeroMortHistory,
      record: {
        date: "2026-12-11",
        ageInDays: 11,
        mortalityCount: 4,
        feedConsumedKg: 165,
        waterConsumedLiters: 295,
        avgWeightGrams: 350,
      },
      rules: DEFAULT_FLOCK_PULSE_RULES,
    });

    assert.equal(
      alerts.some((a) => a.ruleCode === "MORTALITY_SPIKE"),
      false
    );
  });
});

describe("Flock Pulse API Validation", () => {
  it("PUT /api/v1/alerts/config rejects minRatio >= maxRatio with 400", async () => {
    const invalidRules = {
      ...DEFAULT_FLOCK_PULSE_RULES,
      waterFeedRatio: { enabled: true, minRatio: 2.8, maxRatio: 2.0 },
    };

    const response = await request(app)
      .put("/api/v1/alerts/config")
      .send({ rules: invalidRules });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  it("PATCH /api/v1/alerts/:id/status rejects invalid status with 400", async () => {
    const response = await request(app)
      .patch("/api/v1/alerts/6570c1b2a1b2c3d4e5f60708/status")
      .send({ status: "ignored" });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  it("GET /api/v1/alerts rejects invalid severity query parameter with 400", async () => {
    const response = await request(app).get("/api/v1/alerts?severity=extreme");

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });
});
