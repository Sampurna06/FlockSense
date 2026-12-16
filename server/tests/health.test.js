const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

// Ensure NODE_ENV=test so morgan stays quiet during automated tests
process.env.NODE_ENV = "test";

const app = require("../src/app");

describe("FlockSense API - Milestone 1 Foundation", () => {
  it("GET /api/v1/health returns 200 and operational metadata", async () => {
    const response = await request(app).get("/api/v1/health");

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.message, "FlockSense API is running!");
    assert.ok(["connected", "disconnected", "connecting", "disconnecting"].includes(response.body.database));
    assert.ok(response.body.timestamp);
  });

  it("returns clean 404 JSON for unknown routes", async () => {
    const response = await request(app).get("/api/v1/does-not-exist");

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.match(response.body.message, /Route not found/i);
  });
});
