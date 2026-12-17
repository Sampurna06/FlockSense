const express = require("express");
const { z } = require("zod");
const validateRequest = require("../middleware/validateRequest");
const { getDashboardSummary } = require("../controllers/dashboardController");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const dashboardQuerySchema = {
  query: z.object({
    shedId: z.string().regex(objectIdRegex, "Invalid shed ID filter").optional(),
    batchId: z.string().regex(objectIdRegex, "Invalid batch ID filter").optional(),
  }),
};

const router = express.Router();

router.get("/", validateRequest(dashboardQuerySchema), getDashboardSummary);

module.exports = router;
