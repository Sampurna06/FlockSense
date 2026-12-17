const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const { connectDB, disconnectDB } = require("../config/db");
const Shed = require("../models/Shed");
const Batch = require("../models/Batch");
const DailyRecord = require("../models/DailyRecord");
const Alert = require("../models/Alert");
const { Expense } = require("../models/Expense");
const {
  FlockPulseConfig,
  DEFAULT_FLOCK_PULSE_RULES,
} = require("../models/FlockPulseConfig");
const { normalizeUtcDate } = require("../services/dailyRecordService");
const { reEvaluateAllActiveBatches } = require("../services/flockPulseService");

function utcDaysAgo(days) {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  todayUtc.setUTCDate(todayUtc.getUTCDate() - days);
  return todayUtc;
}

function buildDemoRecordsForBatch1(batchId, placementDate) {
  // 18 days of realistic broiler logs; Days 17 & 18 include operational anomalies for Flock Pulse demo
  const rows = [
    { day: 1, mort: 5, feed: 58, water: 112, weight: 56, notes: "Demo log: Chick placement & brooding" },
    { day: 2, mort: 4, feed: 72, water: 136, weight: 72, notes: "Demo log: Normal brooding intake" },
    { day: 3, mort: 3, feed: 88, water: 164, weight: 92, notes: "Demo log: Uniform flock spread" },
    { day: 4, mort: 4, feed: 105, water: 194, weight: 115, notes: "Demo log" },
    { day: 5, mort: 3, feed: 124, water: 228, weight: 142, notes: "Demo log" },
    { day: 6, mort: 4, feed: 142, water: 262, weight: 172, notes: "Demo log" },
    { day: 7, mort: 3, feed: 162, water: 298, weight: 205, notes: "Demo log: Week 1 weigh-in" },
    { day: 8, mort: 5, feed: 184, water: 338, weight: 242, notes: "Demo log" },
    { day: 9, mort: 4, feed: 206, water: 378, weight: 282, notes: "Demo log" },
    { day: 10, mort: 4, feed: 230, water: 422, weight: 325, notes: "Demo log" },
    { day: 11, mort: 5, feed: 254, water: 468, weight: 372, notes: "Demo log" },
    { day: 12, mort: 4, feed: 278, water: 512, weight: 422, notes: "Demo log" },
    { day: 13, mort: 5, feed: 304, water: 560, weight: 476, notes: "Demo log" },
    { day: 14, mort: 4, feed: 330, water: 608, weight: 532, notes: "Demo log: Week 2 weigh-in" },
    { day: 15, mort: 5, feed: 355, water: 654, weight: 590, notes: "Demo log" },
    { day: 16, mort: 6, feed: 378, water: 698, weight: 650, notes: "Demo log" },
    { day: 17, mort: 6, feed: 382, water: 1040, weight: 705, notes: "Demo log: Warm afternoon, high water draw" },
    { day: 18, mort: 26, feed: 285, water: 545, weight: 735, notes: "Demo log: Elevated mortality & feed drop observed" },
  ];

  return rows.map((r) => {
    const d = new Date(placementDate);
    d.setUTCDate(d.getUTCDate() + r.day);
    return {
      batchId,
      date: normalizeUtcDate(d),
      ageInDays: r.day,
      mortalityCount: r.mort,
      feedConsumedKg: r.feed,
      waterConsumedLiters: r.water,
      avgWeightGrams: r.weight,
      notes: r.notes,
    };
  });
}

function buildDemoRecordsForBatch2(batchId, placementDate) {
  const rows = [
    { day: 1, mort: 3, feed: 42, water: 80, weight: 55, notes: "Demo log: Chick placement" },
    { day: 2, mort: 3, feed: 54, water: 102, weight: 70, notes: "Demo log" },
    { day: 3, mort: 2, feed: 68, water: 126, weight: 88, notes: "Demo log" },
    { day: 4, mort: 2, feed: 82, water: 150, weight: 110, notes: "Demo log" },
    { day: 5, mort: 3, feed: 96, water: 176, weight: 136, notes: "Demo log" },
    { day: 6, mort: 2, feed: 112, water: 205, weight: 165, notes: "Demo log" },
    { day: 7, mort: 3, feed: 128, water: 235, weight: 198, notes: "Demo log: Week 1 weigh-in" },
    { day: 8, mort: 2, feed: 146, water: 268, weight: 234, notes: "Demo log" },
    { day: 9, mort: 3, feed: 164, water: 300, weight: 274, notes: "Demo log" },
    { day: 10, mort: 2, feed: 182, water: 332, weight: 316, notes: "Demo log" },
    { day: 11, mort: 3, feed: 202, water: 368, weight: 360, notes: "Demo log: Steady growth" },
  ];

  return rows.map((r) => {
    const d = new Date(placementDate);
    d.setUTCDate(d.getUTCDate() + r.day);
    return {
      batchId,
      date: normalizeUtcDate(d),
      ageInDays: r.day,
      mortalityCount: r.mort,
      feedConsumedKg: r.feed,
      waterConsumedLiters: r.water,
      avgWeightGrams: r.weight,
      notes: r.notes,
    };
  });
}

async function runSeed() {
  await connectDB();

  console.log("Clearing existing collections for clean demonstration workspace...");
  await Promise.all([
    Alert.deleteMany({}),
    DailyRecord.deleteMany({}),
    Expense.deleteMany({}),
    Batch.deleteMany({}),
    Shed.deleteMany({}),
    FlockPulseConfig.deleteMany({}),
  ]);

  const [shedA, shedB, shedC] = await Shed.insertMany([
    {
      shedCode: "SHED-A",
      name: "Shed A — North Broiler House (Demo)",
      capacity: 5000,
      status: "active",
      notes: "Demonstration shed: automated nipple drinkers and tunnel fans.",
    },
    {
      shedCode: "SHED-B",
      name: "Shed B — East Tunnel House (Demo)",
      capacity: 4000,
      status: "active",
      notes: "Demonstration shed: evaporative cooling pads.",
    },
    {
      shedCode: "SHED-C",
      name: "Shed C — South Grower House (Demo)",
      capacity: 3000,
      status: "maintenance",
      notes: "Demonstration shed: litter sanitation & turnaround prep.",
    },
  ]);

  const placement1 = utcDaysAgo(19);
  const placement2 = utcDaysAgo(12);
  const placementOld = utcDaysAgo(65);
  const harvestOld = utcDaysAgo(25);

  const [batch1, batch2, batchOld] = await Batch.insertMany([
    {
      batchCode: "DEMO-B26-01",
      shedId: shedA._id,
      breed: "Cobb 500",
      placementDate: placement1,
      initialBirdCount: 4500,
      currentBirdCount: 4500,
      targetHarvestDays: 40,
      status: "active",
      notes: "Demonstration batch showing live Flock Pulse operational alerts.",
    },
    {
      batchCode: "DEMO-B26-02",
      shedId: shedB._id,
      breed: "Ross 308",
      placementDate: placement2,
      initialBirdCount: 3200,
      currentBirdCount: 3200,
      targetHarvestDays: 40,
      status: "active",
      notes: "Demonstration batch operating smoothly within baselines.",
    },
    {
      batchCode: "DEMO-B26-00",
      shedId: shedA._id,
      breed: "Cobb 500",
      placementDate: placementOld,
      initialBirdCount: 4200,
      currentBirdCount: 4065,
      targetHarvestDays: 40,
      status: "harvested",
      harvestDate: harvestOld,
      notes: "Demonstration historical harvested batch.",
    },
  ]);

  const records1 = buildDemoRecordsForBatch1(batch1._id, placement1);
  const records2 = buildDemoRecordsForBatch2(batch2._id, placement2);

  await DailyRecord.insertMany([...records1, ...records2]);

  // Sync live bird counts on active batches from seeded mortality
  const mort1 = records1.reduce((sum, r) => sum + r.mortalityCount, 0);
  const mort2 = records2.reduce((sum, r) => sum + r.mortalityCount, 0);

  await Promise.all([
    Batch.findByIdAndUpdate(batch1._id, { currentBirdCount: 4500 - mort1 }),
    Batch.findByIdAndUpdate(batch2._id, { currentBirdCount: 3200 - mort2 }),
    FlockPulseConfig.create({
      configKey: "default",
      rules: DEFAULT_FLOCK_PULSE_RULES,
      isIllustrativeDefault: true,
    }),
    Expense.insertMany([
      {
        batchId: batch1._id,
        category: "chicks",
        amountInr: 157500,
        date: placement1,
        vendor: "Venkateshwara Hatcheries (Demo)",
        description: "4,500 Cobb 500 day-old broiler chicks @ ₹35",
      },
      {
        batchId: batch1._id,
        category: "feed",
        amountInr: 192000,
        date: utcDaysAgo(10),
        vendor: "Godrej Agrovet Feeds (Demo)",
        description: "Starter & Grower crumbled broiler feed (4,000 kg)",
      },
      {
        batchId: batch1._id,
        category: "veterinary_supplements",
        amountInr: 14500,
        date: utcDaysAgo(14),
        vendor: "AgroVet Pharmacy (Demo)",
        description: "Electrolytes, vitamin premix & water sanitizer",
      },
      {
        batchId: batch2._id,
        category: "chicks",
        amountInr: 112000,
        date: placement2,
        vendor: "Suguna Hatcheries (Demo)",
        description: "3,200 Ross 308 day-old broiler chicks @ ₹35",
      },
      {
        batchId: batch2._id,
        category: "feed",
        amountInr: 86400,
        date: utcDaysAgo(6),
        vendor: "Godrej Agrovet Feeds (Demo)",
        description: "Broiler pre-starter & starter feed (1,800 kg)",
      },
      {
        batchId: batchOld._id,
        category: "feed",
        amountInr: 418000,
        date: utcDaysAgo(35),
        vendor: "Godrej Agrovet Feeds (Demo)",
        description: "Full cycle feed supply for harvested batch",
      },
      {
        batchId: null,
        category: "utilities",
        amountInr: 18400,
        date: utcDaysAgo(5),
        vendor: "MSEDCL Power Utility (Demo)",
        description: "Tunnel ventilation fans & borewell pump electricity",
      },
      {
        batchId: null,
        category: "labor",
        amountInr: 32000,
        date: utcDaysAgo(3),
        vendor: "Farm Payroll (Demo)",
        description: "Monthly shed supervisor & feeder staff wages",
      },
    ]),
  ]);

  const evalSummary = await reEvaluateAllActiveBatches();
  const [alertCount, expenseCount] = await Promise.all([
    Alert.countDocuments(),
    Expense.countDocuments(),
  ]);

  console.log(
    `Demo seed complete: 3 sheds, 3 batches, ${records1.length + records2.length} daily logs, ${expenseCount} INR expenses, ${alertCount} Flock Pulse alert(s) generated across ${evalSummary.evaluatedBatches} active batch(es).`
  );

  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error("Demo seed failed:", err.message);
  await disconnectDB();
  process.exit(1);
});
