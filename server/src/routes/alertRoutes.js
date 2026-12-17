const express = require("express");
const validateRequest = require("../middleware/validateRequest");
const {
  listAlertsQuerySchema,
  updateAlertStatusSchema,
  updatePulseConfigSchema,
} = require("../validators/alertValidator");
const {
  listAlerts,
  updateAlertStatus,
  getPulseConfig,
  updatePulseConfig,
  resetPulseConfig,
  evaluatePulseNow,
} = require("../controllers/alertController");

const router = express.Router();

router.get("/config", getPulseConfig);
router.put("/config", validateRequest(updatePulseConfigSchema), updatePulseConfig);
router.post("/config/reset", resetPulseConfig);
router.post("/evaluate", evaluatePulseNow);

router.get("/", validateRequest(listAlertsQuerySchema), listAlerts);
router.patch(
  "/:id/status",
  validateRequest(updateAlertStatusSchema),
  updateAlertStatus
);

module.exports = router;
