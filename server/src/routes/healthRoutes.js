const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const READY_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

/**
 * GET /api/v1/health
 * Reports API readiness and current MongoDB connection state without exposing secrets.
 */
router.get("/", (req, res) => {
  const readyState = mongoose.connection.readyState;

  res.status(200).json({
    success: true,
    message: "FlockSense API is running!",
    database: READY_STATES[readyState] || "unknown",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
