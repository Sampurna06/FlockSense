const express = require("express");
const validateRequest = require("../middleware/validateRequest");
const {
  createDailyRecordSchema,
  updateDailyRecordSchema,
  listDailyRecordsQuerySchema,
  dailyRecordIdParamSchema,
} = require("../validators/dailyRecordValidator");
const {
  listDailyRecords,
  createDailyRecord,
  updateDailyRecord,
  deleteDailyRecord,
} = require("../controllers/dailyRecordController");

const router = express.Router();

router.get("/", validateRequest(listDailyRecordsQuerySchema), listDailyRecords);
router.post("/", validateRequest(createDailyRecordSchema), createDailyRecord);
router.patch("/:id", validateRequest(updateDailyRecordSchema), updateDailyRecord);
router.delete("/:id", validateRequest(dailyRecordIdParamSchema), deleteDailyRecord);

module.exports = router;
