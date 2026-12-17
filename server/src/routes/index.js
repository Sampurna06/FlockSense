const express = require("express");
const healthRoutes = require("./healthRoutes");
const shedRoutes = require("./shedRoutes");
const batchRoutes = require("./batchRoutes");
const dailyRecordRoutes = require("./dailyRecordRoutes");
const alertRoutes = require("./alertRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const expenseRoutes = require("./expenseRoutes");
const reportRoutes = require("./reportRoutes");

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/sheds", shedRoutes);
router.use("/batches", batchRoutes);
router.use("/daily-records", dailyRecordRoutes);
router.use("/alerts", alertRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/expenses", expenseRoutes);
router.use("/reports", reportRoutes);

module.exports = router;
