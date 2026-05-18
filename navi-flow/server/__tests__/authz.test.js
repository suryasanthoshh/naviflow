/**
 * Authorization regression tests.
 *
 * These are the tests that should have existed before. They specifically
 * cover the mass-assignment vulnerability the old code had:
 *   - User A cannot read User B's trip
 *   - User A cannot PATCH User B's trip
 *   - User A cannot send { userId: "B" } to take ownership of their own trip
 *   - User A cannot send unknown fields at all (Zod .strict())
 *
 * Run with: npx vitest run server/__tests__/authz.test.js
 *
 * Requires the API running at http://localhost:4000 (or set API_URL).
 * For CI, prefer starting an in-process server and using supertest;
 * this version uses fetch so it works as a smoke test against any deploy.
 */
import { describe, it, expect, beforeAll } from "vitest";

const API = process.env.API_URL || "http://localhost:4000";

const json = (r) => r.json().catch(() => ({}));

// Cookies need to be captured manually because we're not in a browser
const grabCookies = (res) => res.headers.get("set-cookie") || "";

const post = (path, body, cookies = "") =>
  fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: cookies },
    body: JSON.stringify(body),
  });

const patch = (path, body, cookies = "") =>
  fetch(`${API}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", cookie: cookies },
    body: JSON.stringify(body),
  });

const get = (path, cookies = "") =>
  fetch(`${API}${path}`, { headers: { cookie: cookies } });

describe("Authorization", () => {
  let aliceCookies, bobCookies, aliceTrip;

  beforeAll(async () => {
    const tag = Date.now();
    const aliceEmail = `alice-${tag}@test.com`;
    const bobEmail = `bob-${tag}@test.com`;

    const aRes = await post("/api/auth/register", {
      email: aliceEmail,
      password: "AlicePass123",
    });
    expect(aRes.ok).toBe(true);
    aliceCookies = grabCookies(aRes);

    const bRes = await post("/api/auth/register", {
      email: bobEmail,
      password: "BobPass123",
    });
    expect(bRes.ok).toBe(true);
    bobCookies = grabCookies(bRes);

    const tripRes = await post(
      "/api/trips",
      { title: "Alice's trip", origin: "A", destination: "B" },
      aliceCookies,
    );
    expect(tripRes.ok).toBe(true);
    aliceTrip = await json(tripRes);
  });

  it("Bob cannot GET Alice's trip", async () => {
    const r = await get(`/api/trips/${aliceTrip.id}`, bobCookies);
    expect(r.status).toBe(404);
  });

  it("Bob cannot PATCH Alice's trip", async () => {
    const r = await patch(`/api/trips/${aliceTrip.id}`, { title: "hacked" }, bobCookies);
    expect(r.status).toBe(404);
  });

  it("Bob cannot DELETE Alice's trip", async () => {
    const r = await fetch(`${API}/api/trips/${aliceTrip.id}`, {
      method: "DELETE",
      headers: { cookie: bobCookies },
    });
    expect(r.status).toBe(404);
  });

  it("Alice cannot send unknown fields on PATCH (mass-assignment protection)", async () => {
    const r = await patch(
      `/api/trips/${aliceTrip.id}`,
      { userId: "evil", role: "admin", id: "spoof" },
      aliceCookies,
    );
    expect(r.status).toBe(400);
  });

  it("Alice cannot promote herself to admin via PATCH on her trip", async () => {
    // Same as above but worth keeping as a dedicated check that survives Zod schema changes
    const r = await patch(`/api/trips/${aliceTrip.id}`, { role: "admin" }, aliceCookies);
    expect(r.status).toBe(400);
  });

  it("Unauthenticated request gets 401", async () => {
    const r = await get(`/api/trips/${aliceTrip.id}`);
    expect(r.status).toBe(401);
  });

  it("Login rate limit kicks in after 5 failed attempts", async () => {
    const email = `ratelimit-${Date.now()}@test.com`;
    let lastStatus;
    for (let i = 0; i < 7; i++) {
      const r = await post("/api/auth/login", { email, password: "wrong" });
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });
});
