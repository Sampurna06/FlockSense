/**
 * Pure dashboard & flock analytics calculations from recorded sheds, batches,
 * daily logs, and Flock Pulse alerts.
 */
function buildDashboardSummary({
  sheds = [],
  batches = [],
  dailyRecords = [],
  activeAlerts = [],
}) {
  const activeSheds = sheds.filter((s) => s.status === "active");
  const activeBatches = batches.filter((b) => b.status === "active");

  const totalLiveBirds = activeBatches.reduce(
    (sum, b) => sum + (Number(b.currentBirdCount) || 0),
    0
  );
  const totalInitialActiveBirds = activeBatches.reduce(
    (sum, b) => sum + (Number(b.initialBirdCount) || 0),
    0
  );
  const cumulativeMortalityCount = Math.max(
    0,
    totalInitialActiveBirds - totalLiveBirds
  );
  const cumulativeMortalityPercent =
    totalInitialActiveBirds > 0
      ? Number(((cumulativeMortalityCount / totalInitialActiveBirds) * 100).toFixed(2))
      : 0;

  // Group daily records by batchId for FCR and latest weight calculations
  const recordsByBatch = new Map();
  for (const rec of dailyRecords) {
    const key = String(rec.batchId?._id || rec.batchId);
    if (!recordsByBatch.has(key)) recordsByBatch.set(key, []);
    recordsByBatch.get(key).push(rec);
  }

  let totalFeedForFcrKg = 0;
  let totalLiveBiomassKg = 0;

  const batchSummaries = activeBatches.map((batch) => {
    const key = String(batch._id);
    const batchRecs = (recordsByBatch.get(key) || []).sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );
    const latestRec = batchRecs[batchRecs.length - 1] || null;
    const totalFeedKg = batchRecs.reduce(
      (sum, r) => sum + (Number(r.feedConsumedKg) || 0),
      0
    );

    const latestWeightGrams = latestRec ? Number(latestRec.avgWeightGrams) : null;
    let estimatedFcr = null;
    if (latestWeightGrams && batch.currentBirdCount > 0 && totalFeedKg > 0) {
      const liveBiomassKg = (batch.currentBirdCount * latestWeightGrams) / 1000;
      if (liveBiomassKg > 0) {
        estimatedFcr = Number((totalFeedKg / liveBiomassKg).toFixed(2));
        totalFeedForFcrKg += totalFeedKg;
        totalLiveBiomassKg += liveBiomassKg;
      }
    }

    const initial = Number(batch.initialBirdCount) || 0;
    const current = Number(batch.currentBirdCount) || 0;
    const livabilityPercent =
      initial > 0 ? Number(((current / initial) * 100).toFixed(2)) : 0;

    return {
      _id: batch._id,
      batchCode: batch.batchCode,
      breed: batch.breed,
      shedCode: batch.shedId?.shedCode || "—",
      shedName: batch.shedId?.name || "—",
      ageInDays: latestRec?.ageInDays ?? 0,
      targetHarvestDays: batch.targetHarvestDays,
      initialBirdCount: initial,
      currentBirdCount: current,
      livabilityPercent,
      latestWeightGrams,
      totalFeedKg: Number(totalFeedKg.toFixed(1)),
      estimatedFcr,
    };
  });

  const estimatedFcr =
    totalLiveBiomassKg > 0 && totalFeedForFcrKg > 0
      ? Number((totalFeedForFcrKg / totalLiveBiomassKg).toFixed(2))
      : null;

  // Aggregate daily trends by ISO date (last 14 recorded days)
  const dayMap = new Map();
  for (const rec of dailyRecords) {
    const isoDate = new Date(rec.date).toISOString().slice(0, 10);
    if (!dayMap.has(isoDate)) {
      dayMap.set(isoDate, {
        isoDate,
        mortalityCount: 0,
        feedConsumedKg: 0,
        waterConsumedLiters: 0,
      });
    }
    const bucket = dayMap.get(isoDate);
    bucket.mortalityCount += Number(rec.mortalityCount) || 0;
    bucket.feedConsumedKg += Number(rec.feedConsumedKg) || 0;
    bucket.waterConsumedLiters += Number(rec.waterConsumedLiters) || 0;
  }

  const dailyTrends = Array.from(dayMap.values())
    .sort((a, b) => a.isoDate.localeCompare(b.isoDate))
    .slice(-14)
    .map((d) => {
      const dateObj = new Date(`${d.isoDate}T00:00:00.000Z`);
      const dateLabel = dateObj.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        timeZone: "UTC",
      });
      return {
        isoDate: d.isoDate,
        dateLabel,
        mortalityCount: d.mortalityCount,
        feedConsumedKg: Number(d.feedConsumedKg.toFixed(1)),
        waterConsumedLiters: Number(d.waterConsumedLiters.toFixed(1)),
        waterToFeedRatio:
          d.feedConsumedKg > 0
            ? Number((d.waterConsumedLiters / d.feedConsumedKg).toFixed(2))
            : null,
      };
    });

  // Aggregate growth curve by ageInDays across filtered records
  const ageMap = new Map();
  for (const rec of dailyRecords) {
    const age = Number(rec.ageInDays);
    if (!Number.isFinite(age)) continue;
    if (!ageMap.has(age)) {
      ageMap.set(age, { ageInDays: age, totalWeight: 0, count: 0 });
    }
    const bucket = ageMap.get(age);
    bucket.totalWeight += Number(rec.avgWeightGrams) || 0;
    bucket.count += 1;
  }

  const growthCurve = Array.from(ageMap.values())
    .sort((a, b) => a.ageInDays - b.ageInDays)
    .map((entry) => ({
      ageInDays: entry.ageInDays,
      dayLabel: `Day ${entry.ageInDays}`,
      avgWeightGrams: Math.round(entry.totalWeight / entry.count),
    }));

  const criticalAlertsCount = activeAlerts.filter(
    (a) => a.severity === "critical"
  ).length;

  return {
    kpis: {
      totalSheds: sheds.length,
      activeSheds: activeSheds.length,
      activeBatchesCount: activeBatches.length,
      totalBatchesCount: batches.length,
      totalLiveBirds,
      totalInitialActiveBirds,
      cumulativeMortalityCount,
      cumulativeMortalityPercent,
      estimatedFcr,
      activeAlertsCount: activeAlerts.length,
      criticalAlertsCount,
    },
    dailyTrends,
    growthCurve,
    batchSummaries,
    recentAlerts: activeAlerts.slice(0, 4),
  };
}

/**
 * Builds detailed batch-by-batch performance & INR cost comparisons for Reports.
 */
function buildBatchPerformanceReport({
  batches = [],
  dailyRecords = [],
  expenses = [],
}) {
  const recordsByBatch = new Map();
  for (const rec of dailyRecords) {
    const key = String(rec.batchId?._id || rec.batchId);
    if (!recordsByBatch.has(key)) recordsByBatch.set(key, []);
    recordsByBatch.get(key).push(rec);
  }

  const expensesByBatch = new Map();
  let overheadExpensesInr = 0;
  for (const exp of expenses) {
    const amount = Number(exp.amountInr) || 0;
    const batchKey = exp.batchId?._id || exp.batchId;
    if (batchKey) {
      const key = String(batchKey);
      expensesByBatch.set(key, (expensesByBatch.get(key) || 0) + amount);
    } else {
      overheadExpensesInr += amount;
    }
  }

  const rows = batches.map((batch) => {
    const key = String(batch._id);
    const batchRecs = (recordsByBatch.get(key) || []).sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );
    const latestRec = batchRecs[batchRecs.length - 1] || null;

    const totalFeedKg = batchRecs.reduce(
      (sum, r) => sum + (Number(r.feedConsumedKg) || 0),
      0
    );
    const totalWaterLiters = batchRecs.reduce(
      (sum, r) => sum + (Number(r.waterConsumedLiters) || 0),
      0
    );

    const initial = Number(batch.initialBirdCount) || 0;
    const current = Number(batch.currentBirdCount) || 0;
    const totalMortality = Math.max(0, initial - current);
    const livabilityPercent =
      initial > 0 ? Number(((current / initial) * 100).toFixed(2)) : 0;

    const latestWeightGrams = latestRec ? Number(latestRec.avgWeightGrams) : null;
    let estimatedFcr = null;
    if (latestWeightGrams && current > 0 && totalFeedKg > 0) {
      const biomassKg = (current * latestWeightGrams) / 1000;
      if (biomassKg > 0) {
        estimatedFcr = Number((totalFeedKg / biomassKg).toFixed(2));
      }
    }

    const directExpensesInr = expensesByBatch.get(key) || 0;
    const costPerLiveBirdInr =
      current > 0 && directExpensesInr > 0
        ? Math.round(directExpensesInr / current)
        : null;

    const msPerDay = 1000 * 60 * 60 * 24;
    const end = batch.harvestDate ? new Date(batch.harvestDate) : new Date();
    const ageInDays = latestRec?.ageInDays ??
      Math.max(0, Math.floor((end - new Date(batch.placementDate)) / msPerDay));

    return {
      _id: batch._id,
      batchCode: batch.batchCode,
      shedCode: batch.shedId?.shedCode || "—",
      breed: batch.breed,
      status: batch.status,
      placementDate: batch.placementDate,
      ageInDays,
      initialBirdCount: initial,
      currentBirdCount: current,
      totalMortality,
      livabilityPercent,
      loggedDays: batchRecs.length,
      totalFeedKg: Number(totalFeedKg.toFixed(1)),
      totalWaterLiters: Number(totalWaterLiters.toFixed(1)),
      avgWaterFeedRatio:
        totalFeedKg > 0
          ? Number((totalWaterLiters / totalFeedKg).toFixed(2))
          : null,
      latestWeightGrams,
      estimatedFcr,
      directExpensesInr,
      costPerLiveBirdInr,
    };
  });

  const totalDirectExpensesInr = rows.reduce(
    (sum, r) => sum + r.directExpensesInr,
    0
  );

  return {
    rows,
    totals: {
      batchCount: rows.length,
      totalDirectExpensesInr,
      overheadExpensesInr,
      totalFarmSpendInr: totalDirectExpensesInr + overheadExpensesInr,
    },
  };
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts batch performance report rows into a downloadable CSV string.
 */
function convertReportToCsv(rows = []) {
  const headers = [
    "Batch Code",
    "Shed",
    "Breed",
    "Status",
    "Age (Days)",
    "Initial Birds",
    "Live Birds",
    "Total Mortality",
    "Livability (%)",
    "Total Feed (kg)",
    "Total Water (L)",
    "Avg Water/Feed (L/kg)",
    "Latest Weight (g)",
    "Estimated FCR",
    "Direct Expenses (INR)",
    "Cost Per Live Bird (INR)",
  ];

  const lines = [headers.map(escapeCsvCell).join(",")];

  for (const r of rows) {
    lines.push(
      [
        r.batchCode,
        r.shedCode,
        r.breed,
        r.status,
        r.ageInDays,
        r.initialBirdCount,
        r.currentBirdCount,
        r.totalMortality,
        r.livabilityPercent,
        r.totalFeedKg,
        r.totalWaterLiters,
        r.avgWaterFeedRatio ?? "",
        r.latestWeightGrams ?? "",
        r.estimatedFcr ?? "",
        r.directExpensesInr,
        r.costPerLiveBirdInr ?? "",
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  return lines.join("\n");
}

module.exports = {
  buildDashboardSummary,
  buildBatchPerformanceReport,
  convertReportToCsv,
};
