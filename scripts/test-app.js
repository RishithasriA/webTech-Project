require("dotenv").config();
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { app } = require("../server");

async function request(baseUrl, path, options = {}) {
  const response = await fetch(baseUrl + path, options);
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

async function main() {
  process.env.JWT_SECRET = process.env.JWT_SECRET || "api-test-secret";
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const server = app.listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  try {
    let result = await request(baseUrl, "/health");
    if (result.status !== 200) throw new Error("Health route failed.");

    result = await request(baseUrl, "/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test User", email: "test@example.com", password: "password123" })
    });
    if (result.status !== 201) throw new Error(`Registration failed: ${result.body.message}`);
    const token = result.body.token;

    result = await request(baseUrl, "/items", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: "Test Wallet", category: "Accessories", description: "Brown wallet",
        location: "Library", date: "2026-11-29", listingType: "lost"
      })
    });
    if (result.status !== 201) throw new Error(`Item creation failed: ${result.body.message}`);

    result = await request(baseUrl, "/items?keyword=Wallet&sort=date-desc");
    if (result.status !== 200 || result.body.count !== 1) throw new Error("Item search failed.");

    result = await request(baseUrl, "/items/mine", { headers: { Authorization: `Bearer ${token}` } });
    if (result.status !== 200 || result.body.count !== 1) throw new Error("Personal report listing failed.");

    console.log("API smoke tests passed.");
  } finally {
    await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
