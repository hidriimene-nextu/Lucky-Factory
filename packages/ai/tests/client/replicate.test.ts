import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { isMockMode, ReplicateError, runModel } from "@lf/ai/replicate";

const TOKEN = "r8_SECRETtokenVALUE_1234567890";
const GET_URL = "https://api.replicate.com/v1/predictions/abc123";

type Reply = { status: number; body: unknown };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function fakeFetch(replies: Reply[]) {
  let i = 0;
  return vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => {
    const r = replies[Math.min(i, replies.length - 1)];
    i++;
    return json(r.status, r.body);
  });
}

const pred = (status: string, extra: Record<string, unknown> = {}) => ({
  id: "abc123",
  status,
  urls: { get: GET_URL },
  ...extra,
});

const fast = { pollIntervalMs: 5, timeoutMs: 1000 };

async function catchErr(p: Promise<unknown>): Promise<ReplicateError> {
  try {
    await p;
  } catch (e) {
    return e as ReplicateError;
  }
  throw new Error("expected rejection");
}

describe("isMockMode", () => {
  it("is true when token missing", () => {
    expect(isMockMode({})).toBe(true);
  });
  it("is true when token empty", () => {
    expect(isMockMode({ REPLICATE_API_TOKEN: "" })).toBe(true);
  });
  it("is false when token present", () => {
    expect(isMockMode({ REPLICATE_API_TOKEN: TOKEN })).toBe(false);
  });
});

describe("runModel mock mode", () => {
  const input = { prompt: "a cat", steps: 4 };
  const expected = `mock://owner/model/${createHash("sha256")
    .update(JSON.stringify(input))
    .digest("hex")
    .slice(0, 12)}`;

  it("returns the deterministic mock string", async () => {
    const f = fakeFetch([]);
    await expect(runModel("owner/model", input, { fetch: f, env: {} })).resolves.toBe(expected);
  });

  it("same input gives same output", async () => {
    const f = fakeFetch([]);
    const a = await runModel("owner/model", { ...input }, { fetch: f, env: {} });
    const b = await runModel("owner/model", { ...input }, { fetch: f, env: {} });
    expect(a).toBe(b);
  });

  it("different input gives different output", async () => {
    const f = fakeFetch([]);
    const a = await runModel("owner/model", { prompt: "a cat" }, { fetch: f, env: {} });
    const b = await runModel("owner/model", { prompt: "a dog" }, { fetch: f, env: {} });
    expect(a).not.toBe(b);
  });

  it("never calls fetch", async () => {
    const f = fakeFetch([]);
    await runModel("owner/model", input, { fetch: f, env: { REPLICATE_API_TOKEN: "" } });
    expect(f).not.toHaveBeenCalled();
  });
});

describe("runModel real mode", () => {
  it("POSTs to the model predictions URL for owner/name", async () => {
    const f = fakeFetch([{ status: 201, body: pred("succeeded", { output: "x" }) }]);
    await runModel("acme/gen", { a: 1 }, { token: TOKEN, fetch: f, env: {}, ...fast });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0];
    expect(String(url)).toBe("https://api.replicate.com/v1/models/acme/gen/predictions");
    expect(init?.method).toBe("POST");
  });

  it("POSTs to /v1/predictions with version for owner/name:version", async () => {
    const f = fakeFetch([{ status: 201, body: pred("succeeded", { output: "x" }) }]);
    await runModel("acme/gen:v123abc", { a: 1 }, { token: TOKEN, fetch: f, env: {}, ...fast });
    const [url, init] = f.mock.calls[0];
    expect(String(url)).toBe("https://api.replicate.com/v1/predictions");
    expect(JSON.parse(String(init?.body))).toEqual({ version: "v123abc", input: { a: 1 } });
  });

  it("sends Authorization bearer, JSON content type and {input} body", async () => {
    const f = fakeFetch([{ status: 201, body: pred("succeeded", { output: "x" }) }]);
    await runModel("acme/gen", { prompt: "hi" }, { token: TOKEN, fetch: f, env: {}, ...fast });
    const [, init] = f.mock.calls[0];
    const h = new Headers(init?.headers);
    expect(h.get("authorization")).toBe(`Bearer ${TOKEN}`);
    expect(h.get("content-type")).toMatch(/application\/json/);
    expect(JSON.parse(String(init?.body))).toEqual({ input: { prompt: "hi" } });
  });

  it("uses token from env when opts.token absent", async () => {
    const f = fakeFetch([{ status: 201, body: pred("succeeded", { output: "x" }) }]);
    await runModel("acme/gen", {}, { fetch: f, env: { REPLICATE_API_TOKEN: TOKEN }, ...fast });
    const h = new Headers(f.mock.calls[0][1]?.headers);
    expect(h.get("authorization")).toBe(`Bearer ${TOKEN}`);
  });

  it("returns output on immediate success without polling", async () => {
    const f = fakeFetch([{ status: 201, body: pred("succeeded", { output: ["img.png"] }) }]);
    const out = await runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, ...fast });
    expect(out).toEqual(["img.png"]);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("polls urls.get until succeeded and returns output", async () => {
    const f = fakeFetch([
      { status: 201, body: pred("starting") },
      { status: 200, body: pred("processing") },
      { status: 200, body: pred("succeeded", { output: "done" }) },
    ]);
    const out = await runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, ...fast });
    expect(out).toBe("done");
    expect(f).toHaveBeenCalledTimes(3);
    for (const call of f.mock.calls.slice(1)) {
      expect(String(call[0])).toBe(GET_URL);
      expect((call[1]?.method ?? "GET").toUpperCase()).toBe("GET");
    }
  });

  it("throws code failed with prediction error message", async () => {
    const f = fakeFetch([
      { status: 201, body: pred("starting") },
      { status: 200, body: pred("failed", { error: "CUDA out of memory" }) },
    ]);
    const e = await catchErr(runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, ...fast }));
    expect(e).toBeInstanceOf(ReplicateError);
    expect(e.code).toBe("failed");
    expect(e.message).toContain("CUDA out of memory");
  });

  it("throws code failed when canceled", async () => {
    const f = fakeFetch([
      { status: 201, body: pred("starting") },
      { status: 200, body: pred("canceled") },
    ]);
    const e = await catchErr(runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, ...fast }));
    expect(e).toBeInstanceOf(ReplicateError);
    expect(e.code).toBe("failed");
  });

  it("throws code timeout when never finishing", async () => {
    const f = fakeFetch([
      { status: 201, body: pred("starting") },
      { status: 200, body: pred("processing") },
    ]);
    const e = await catchErr(
      runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, pollIntervalMs: 5, timeoutMs: 50 }),
    );
    expect(e).toBeInstanceOf(ReplicateError);
    expect(e.code).toBe("timeout");
  });

  it("maps 401 to code auth", async () => {
    const f = fakeFetch([{ status: 401, body: { detail: "Unauthenticated" } }]);
    const e = await catchErr(runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, ...fast }));
    expect(e).toBeInstanceOf(ReplicateError);
    expect(e.code).toBe("auth");
  });

  it("maps 403 to code auth", async () => {
    const f = fakeFetch([{ status: 403, body: { detail: "Forbidden" } }]);
    const e = await catchErr(runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, ...fast }));
    expect(e.code).toBe("auth");
  });

  it("maps 500 to code http with status", async () => {
    const f = fakeFetch([{ status: 500, body: { detail: "boom" } }]);
    const e = await catchErr(runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, ...fast }));
    expect(e).toBeInstanceOf(ReplicateError);
    expect(e.code).toBe("http");
    expect(e.status).toBe(500);
  });

  it("never includes the token in error messages", async () => {
    const cases: Reply[][] = [
      [{ status: 401, body: { detail: `bad token ${TOKEN}` } }],
      [{ status: 500, body: { detail: "boom" } }],
      [{ status: 201, body: pred("starting") }, { status: 200, body: pred("failed", { error: "x" }) }],
    ];
    for (const replies of cases) {
      const f = fakeFetch(replies);
      const e = await catchErr(runModel("acme/gen", {}, { token: TOKEN, fetch: f, env: {}, ...fast }));
      expect(e.message).not.toContain(TOKEN);
      expect(String(e.stack ?? "")).not.toContain(TOKEN);
    }
  });
});
