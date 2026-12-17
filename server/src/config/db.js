const mongoose = require("mongoose");

/**
 * Connects to MongoDB Atlas using the URI stored in server/.env.
 * Fails fast with a clear message if MONGODB_URI is missing.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "MONGODB_URI is not defined. Check your server/.env file before starting the server."
    );
  }

  // Force IPv4 DNS resolution so Windows dual-stack networks connect reliably to Atlas
  const connection = await mongoose.connect(uri, {
    family: 4,
    serverSelectionTimeoutMS: 10000,
  });
  console.log(
    `MongoDB connected: ${connection.connection.host} (db: ${connection.connection.name})`
  );
  return connection;
}

/**
 * Gracefully closes the MongoDB connection during server shutdown.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
  }
}

module.exports = { connectDB, disconnectDB };
