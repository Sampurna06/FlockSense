const path = require("path");
const dotenv = require("dotenv");

// Always load server/.env even if the command is run from the project root
dotenv.config({ path: path.resolve(__dirname, ".env") });

const app = require("./src/app");
const { connectDB, disconnectDB } = require("./src/config/db");

const PORT = Number(process.env.PORT) || 5000;
let httpServer;

async function startServer() {
  try {
    await connectDB();

    httpServer = app.listen(PORT, () => {
      console.log(`FlockSense server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start FlockSense server:", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down FlockSense server...`);

  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }

  await disconnectDB();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
