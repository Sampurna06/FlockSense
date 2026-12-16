const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const apiRoutes = require("./routes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Security headers
app.use(helmet());

// Restrict CORS to configured frontend origin(s), defaulting to Vite dev server
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
  })
);

// Parse JSON bodies with a safe size limit
app.use(express.json({ limit: "100kb" }));

// Log HTTP requests in non-test environments
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Mount versioned API routes
app.use("/api/v1", apiRoutes);

// Handle unknown routes and forward errors to the centralized JSON error handler
app.use(notFound);
app.use(errorHandler);

module.exports = app;
