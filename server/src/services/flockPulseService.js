const Alert = require("../models/Alert");
const Batch = require("../models/Batch");
const DailyRecord = require("../models/DailyRecord");
const {
  FlockPulseConfig,
  DEFAULT_FLOCK_PULSE_RULES,
} = require("../models/FlockPulseConfig");

/**
 * Pure, deterministic evaluation of a single DailyRecord against the batch's
 * recorded history and farmer-configured Flock Pulse rules.
 * Strictly operational — never claims to diagnose poultry diseases.
 */
function evaluateRecordAgainstHistory({
  batch,
  record,
  previousRecords = [],
  rules = DEFAULT_FLOCK_PULSE_RULES,
  isThresholdIllustrative = true,
}) {
  const triggered = [];

  // Sort previous records chronologically oldest -> newest
  const sortedPrev = [...previousRecords].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  // 1. Mortality Spike vs. Batch Rolling Baseline & Configurable Ceiling
  const mortRule = rules.mortalitySpike;
  if (mortRule?.enabled) {
    const priorMortality = sortedPrev.reduce(
      (sum, r) => sum + (Number(r.mortalityCount) || 0),
      0
    );
    const birdsAtStartOfDay = Math.max(
      1,
      (Number(batch.initialBirdCount) || 0) - priorMortality
    );
    const todayMortality = Number(record.mortalityCount) || 0;
    const dailyPct = Number(
      ((todayMortality / birdsAtStartOfDay) * 100).toFixed(2)
    );

    const rollingWindow = sortedPrev.slice(-7);
    const avgBaselineBirds =
      rollingWindow.length > 0
        ? rollingWindow.reduce((sum, r) => sum + (Number(r.mortalityCount) || 0), 0) /
          rollingWindow.length
        : 0;

    const exceedsPercentCeiling = dailyPct > mortRule.maxDailyPercent;
    const exceedsRollingBaseline =
      rollingWindow.length >= 3 &&
      avgBaselineBirds > 0 &&
      todayMortality >= avgBaselineBirds * mortRule.baselineMultiplier;

    if (
      todayMortality >= mortRule.minBirdsThreshold &&
      (exceedsPercentCeiling || exceedsRollingBaseline)
    ) {
      const isCritical =
        dailyPct >= mortRule.maxDailyPercent * 2 ||
        (avgBaselineBirds > 0 &&
          todayMortality >= avgBaselineBirds * (mortRule.baselineMultiplier + 1));

      const baselineStr =
        rollingWindow.length >= 3
          ? `${avgBaselineBirds.toFixed(1)} birds/day (${rollingWindow.length}-day avg)`
          : "Insufficient prior days (<3)";

      triggered.push({
        ruleCode: "MORTALITY_SPIKE",
        severity: isCritical ? "critical" : "warning",
        title: `Elevated daily mortality in ${batch.batchCode}`,
        explanation: `Recorded mortality of ${todayMortality} birds (${dailyPct}% of ${birdsAtStartOfDay.toLocaleString(
          "en-IN"
        )} live birds) exceeded your configured operational threshold.`,
        evidence: {
          observedText: `${todayMortality} birds (${dailyPct}%)`,
          baselineText: baselineStr,
          thresholdText: `>${mortRule.maxDailyPercent}% daily or ≥${mortRule.baselineMultiplier}× rolling avg (min ${mortRule.minBirdsThreshold} birds)`,
        },
        suggestedChecks: [
          "Inspect shed ventilation, fan airflow, and temperature uniformity.",
          "Check drinker lines for clogs, airlocks, or leaks.",
          "Walk the shed for wet litter or localized crowding; consult a qualified veterinarian if elevated losses continue.",
        ],
        isThresholdIllustrative,
      });
    }
  }

  // 2. Feed Intake Drop vs. Recent Recorded Trend
  const feedRule = rules.feedDrop;
  if (feedRule?.enabled && sortedPrev.length >= 2) {
    const lookback = sortedPrev.slice(-feedRule.lookbackDays);
    const avgPriorFeed =
      lookback.reduce((sum, r) => sum + (Number(r.feedConsumedKg) || 0), 0) /
      lookback.length;

    const todayFeed = Number(record.feedConsumedKg) || 0;
    if (avgPriorFeed > 0) {
      const dropPercent = Number(
        (((avgPriorFeed - todayFeed) / avgPriorFeed) * 100).toFixed(1)
      );

      if (dropPercent >= feedRule.dropPercentThreshold) {
        const isCritical = dropPercent >= feedRule.dropPercentThreshold * 1.6;
        triggered.push({
          ruleCode: "FEED_DROP",
          severity: isCritical ? "critical" : "warning",
          title: `Feed intake dropped ${dropPercent}% in ${batch.batchCode}`,
          explanation: `Feed intake fell to ${todayFeed.toFixed(
            1
          )} kg compared to a ${lookback.length}-day recorded average of ${avgPriorFeed.toFixed(
            1
          )} kg.`,
          evidence: {
            observedText: `${todayFeed.toFixed(1)} kg (-${dropPercent}%)`,
            baselineText: `${avgPriorFeed.toFixed(1)} kg (${lookback.length}-day avg)`,
            thresholdText: `≥${feedRule.dropPercentThreshold}% drop vs. recent average`,
          },
          suggestedChecks: [
            "Check feeder pans/auger lines for mechanical jams or empty hoppers.",
            "Inspect feed bags/bins for moisture, clumping, or staleness.",
            "Verify water availability and shed heat levels, as heat stress often reduces feed intake.",
          ],
          isThresholdIllustrative,
        });
      }
    }
  }

  // 3. Water-to-Feed Ratio Shift
  const ratioRule = rules.waterFeedRatio;
  if (ratioRule?.enabled && Number(record.feedConsumedKg) > 0) {
    const ratio = Number(
      (Number(record.waterConsumedLiters) / Number(record.feedConsumedKg)).toFixed(2)
    );

    if (ratio < ratioRule.minRatio || ratio > ratioRule.maxRatio) {
      const isLow = ratio < ratioRule.minRatio;
      const isCritical =
        ratio < ratioRule.minRatio * 0.75 || ratio > ratioRule.maxRatio * 1.25;

      triggered.push({
        ruleCode: "WATER_FEED_RATIO",
        severity: isCritical ? "critical" : "warning",
        title: `${isLow ? "Low" : "High"} water-to-feed ratio in ${batch.batchCode}`,
        explanation: isLow
          ? `Recorded water-to-feed ratio (${ratio} L/kg) is below your configured ${ratioRule.minRatio} L/kg floor.`
          : `Recorded water-to-feed ratio (${ratio} L/kg) exceeded your configured ${ratioRule.maxRatio} L/kg ceiling.`,
        evidence: {
          observedText: `${ratio} L/kg (${record.waterConsumedLiters} L / ${record.feedConsumedKg} kg)`,
          baselineText: `Configured band ${ratioRule.minRatio}–${ratioRule.maxRatio} L/kg`,
          thresholdText: `<${ratioRule.minRatio} or >${ratioRule.maxRatio} L/kg`,
        },
        suggestedChecks: isLow
          ? [
              "Check water tank valve, pump pressure, and nipple drinker flow rates.",
              "Check water lines for blockages or closed zone valves.",
            ]
          : [
              "Inspect nipple drinkers and pipe joints for leaks or overflowing cups.",
              "Verify water meter readings and check shed ambient temperature (hot sheds raise water intake).",
            ],
        isThresholdIllustrative,
      });
    }
  }

  // 4. Growth Pace Stagnation / Weight Dip vs. Prior Weigh-In
  const growthRule = rules.growthStagnation;
  if (
    growthRule?.enabled &&
    sortedPrev.length >= 1 &&
    Number(record.ageInDays) >= 3
  ) {
    const lastRecord = sortedPrev[sortedPrev.length - 1];
    const recentWindow = sortedPrev.slice(-growthRule.lookbackRecords);
    const earliestRef = recentWindow[0];

    const lastDaysElapsed = Math.max(
      1,
      Number(record.ageInDays) - Number(lastRecord.ageInDays)
    );
    const lastDailyGain =
      (Number(record.avgWeightGrams) - Number(lastRecord.avgWeightGrams)) /
      lastDaysElapsed;

    const windowDaysElapsed = Math.max(
      1,
      Number(record.ageInDays) - Number(earliestRef.ageInDays)
    );
    const windowDailyGain =
      (Number(record.avgWeightGrams) - Number(earliestRef.avgWeightGrams)) /
      windowDaysElapsed;

    const hasImmediateDrop = Number(record.avgWeightGrams) <= Number(lastRecord.avgWeightGrams);
    const effectiveGain = Number(
      (hasImmediateDrop ? lastDailyGain : windowDailyGain).toFixed(1)
    );
    const referenceRecord = hasImmediateDrop ? lastRecord : earliestRef;
    const referenceDays = hasImmediateDrop ? lastDaysElapsed : windowDaysElapsed;

    if (hasImmediateDrop || windowDailyGain < growthRule.minDailyGainGrams) {
      const isCritical = effectiveGain <= 0;
      triggered.push({
        ruleCode: "GROWTH_STAGNATION",
        severity: isCritical ? "critical" : "warning",
        title: `Slowed weight gain in ${batch.batchCode}`,
        explanation: `Sampled average weight moved from ${referenceRecord.avgWeightGrams} g (Day ${referenceRecord.ageInDays}) to ${record.avgWeightGrams} g (Day ${record.ageInDays}), averaging ${effectiveGain} g/day.`,
        evidence: {
          observedText: `${effectiveGain} g/day (${record.avgWeightGrams} g)`,
          baselineText: `${referenceRecord.avgWeightGrams} g on Day ${referenceRecord.ageInDays}`,
          thresholdText: `<${growthRule.minDailyGainGrams} g/day over last ${referenceDays} day(s)`,
        },
        suggestedChecks: [
          "Confirm bird weighing sample covers multiple shed zones (front, middle, back).",
          "Check feeder height, feeder space per bird, and feed particle crumble/pellet quality.",
          "Review recent feed and water intake logs for interruptions.",
        ],
        isThresholdIllustrative,
      });
    }
  }

  return triggered;
}

/**
 * Fetches (or initializes) the singleton FlockPulseConfig document.
 */
async function getOrCreatePulseConfig() {
  let config = await FlockPulseConfig.findOne({ configKey: "default" });
  if (!config) {
    config = await FlockPulseConfig.create({
      configKey: "default",
      rules: DEFAULT_FLOCK_PULSE_RULES,
      isIllustrativeDefault: true,
    });
  }
  return config;
}

/**
 * Evaluates a single DailyRecord and synchronizes its Alert documents in MongoDB.
 */
async function syncAlertsForRecord({ batch, record, allBatchRecords, config }) {
  const recordTime = new Date(record.date).getTime();
  const previousRecords = allBatchRecords.filter(
    (r) => new Date(r.date).getTime() < recordTime
  );

  const triggeredAlerts = evaluateRecordAgainstHistory({
    batch,
    record,
    previousRecords,
    rules: config.rules,
    isThresholdIllustrative: config.isIllustrativeDefault,
  });

  const existingAlerts = await Alert.find({ dailyRecordId: record._id });
  const existingByRule = new Map(existingAlerts.map((a) => [a.ruleCode, a]));
  const triggeredCodes = new Set(triggeredAlerts.map((a) => a.ruleCode));

  // Upsert triggered alerts (preserving 'acknowledged' status if user already acknowledged)
  for (const item of triggeredAlerts) {
    const existing = existingByRule.get(item.ruleCode);
    if (existing) {
      existing.severity = item.severity;
      existing.title = item.title;
      existing.explanation = item.explanation;
      existing.evidence = item.evidence;
      existing.suggestedChecks = item.suggestedChecks;
      existing.isThresholdIllustrative = item.isThresholdIllustrative;
      if (existing.status === "resolved") {
        existing.status = "active";
        existing.resolvedAt = null;
      }
      await existing.save();
    } else {
      await Alert.create({
        batchId: batch._id,
        dailyRecordId: record._id,
        recordDate: record.date,
        ageInDays: record.ageInDays,
        ...item,
        status: "active",
      });
    }
  }

  // Resolve any previously triggered alert on this record that no longer fires
  for (const existing of existingAlerts) {
    if (!triggeredCodes.has(existing.ruleCode) && existing.status !== "resolved") {
      existing.status = "resolved";
      existing.resolvedAt = new Date();
      await existing.save();
    }
  }

  return triggeredAlerts.length;
}

/**
 * Evaluates alerts for a single DailyRecord (called after create/update).
 */
async function evaluateAlertsForSingleRecord(batch, record) {
  const [config, allBatchRecords] = await Promise.all([
    getOrCreatePulseConfig(),
    DailyRecord.find({ batchId: batch._id }).sort({ date: 1 }).lean(),
  ]);

  return syncAlertsForRecord({ batch, record, allBatchRecords, config });
}

/**
 * Re-evaluates all active batches' daily records against the current FlockPulseConfig.
 */
async function reEvaluateAllActiveBatches() {
  const [config, activeBatches] = await Promise.all([
    getOrCreatePulseConfig(),
    Batch.find({ status: "active" }).lean(),
  ]);

  let evaluatedRecords = 0;

  for (const batch of activeBatches) {
    const records = await DailyRecord.find({ batchId: batch._id })
      .sort({ date: 1 })
      .lean();

    for (const record of records) {
      await syncAlertsForRecord({
        batch,
        record,
        allBatchRecords: records,
        config,
      });
      evaluatedRecords += 1;
    }
  }

  return { evaluatedBatches: activeBatches.length, evaluatedRecords };
}

module.exports = {
  evaluateRecordAgainstHistory,
  getOrCreatePulseConfig,
  evaluateAlertsForSingleRecord,
  reEvaluateAllActiveBatches,
};
