const express = require("express");
const validateRequest = require("../middleware/validateRequest");
const {
  createShedSchema,
  updateShedSchema,
  shedIdParamSchema,
} = require("../validators/shedValidator");
const {
  listSheds,
  getShedById,
  createShed,
  updateShed,
  deleteShed,
} = require("../controllers/shedController");

const router = express.Router();

router.get("/", listSheds);
router.post("/", validateRequest(createShedSchema), createShed);
router.get("/:id", validateRequest(shedIdParamSchema), getShedById);
router.patch("/:id", validateRequest(updateShedSchema), updateShed);
router.delete("/:id", validateRequest(shedIdParamSchema), deleteShed);

module.exports = router;
