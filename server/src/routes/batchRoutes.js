const express = require("express");
const validateRequest = require("../middleware/validateRequest");
const {
  createBatchSchema,
  updateBatchSchema,
  listBatchesQuerySchema,
  batchIdParamSchema,
} = require("../validators/batchValidator");
const {
  listBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
} = require("../controllers/batchController");

const router = express.Router();

router.get("/", validateRequest(listBatchesQuerySchema), listBatches);
router.post("/", validateRequest(createBatchSchema), createBatch);
router.get("/:id", validateRequest(batchIdParamSchema), getBatchById);
router.patch("/:id", validateRequest(updateBatchSchema), updateBatch);
router.delete("/:id", validateRequest(batchIdParamSchema), deleteBatch);

module.exports = router;
