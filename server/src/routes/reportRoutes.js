const express = require("express");
const { z } = require("zod");
const validateRequest = require("../middleware/validateRequest");
const {
  getBatchReport,
  exportBatchReportCsv,
} = require("../controllers/reportController");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const reportQuerySchema = {
  query: z.object({
    shedId: z.string().regex(objectIdRegex, "Invalid shed ID filter").optional(),
    status: z.enum(["active", "harvested"]).optional(),
  }),
};

const router = express.Router();

router.get("/batches", validateRequest(reportQuerySchema), getBatchReport);
router.get(
  "/batches/export",
  validateRequest(reportQuerySchema),
  exportBatchReportCsv
);

module.exports = router;
