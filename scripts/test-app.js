const { MongoMemoryServer } = require("mongodb-memory-server");
const { spawn } = require("child_process");

async function waitForServer(url) {
  for (let i = 0; i < 40; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch (_) {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error("Server did not become ready.");
}

async function main() {
  const mongo = await MongoMemoryServer.create();
  const port = 5107;
  const server = spawn(process.execPath, ["server.js"], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port), MONGO_URI: mongo.getUri(), JWT_SECRET: "test-secret-123456789" },
    stdio: ["ignore", "pipe", "pipe"]
  });
  server.stdout.on("data", data => process.stdout.write(data));
  server.stderr.on("data", data => process.stderr.write(data));

  try {
    const base = `http://127.0.0.1:${port}/api`;
    await waitForServer(`${base}/health`);

    const register = await fetch(`${base}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test Student", email: "test@example.com", password: "password123" })
    });
    if (register.status !== 201) throw new Error(`Registration failed: ${register.status}`);
    const registerData = await register.json();

    const unauthorized = await fetch(`${base}/items`, { method: "POST" });
    if (unauthorized.status !== 401) throw new Error(`Unauthorized check failed: ${unauthorized.status}`);

    const missing = await fetch(`${base}/items`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${registerData.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    if (missing.status !== 400) throw new Error(`Invalid item check failed: ${missing.status}`);

    const invalidId = await fetch(`${base}/items/not-an-id`);
    if (invalidId.status !== 404) throw new Error(`Invalid ID check failed: ${invalidId.status}`);

    console.log("API runtime checks passed.");
  } finally {
    server.kill();
    await mongo.stop();
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
