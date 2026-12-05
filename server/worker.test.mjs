import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

function createMockKV() {
  const servicesList = [
    { id: "acritarch", name: "Acritarch", category: "docs", domain: "docs.infortts.site" },
  ];
  const servicesMap = {
    acritarch: {
      id: "acritarch",
      name: "Acritarch",
      domain: "docs.infortts.site",
      default_port: 8035,
      description: "Docs gateway",
      tags: ["docs", "mcp"],
      openapi: {
        paths: {
          "/api/services": { get: { summary: "List services", description: "Registry" } },
        },
      },
    },
  };
  const map = new Map([
    ["services:list", JSON.stringify(servicesList)],
    ["services:map", JSON.stringify(servicesMap)],
    ["spec:acritarch", JSON.stringify({ openapi: "3.0.0", info: { title: "Acritarch" } })],
    ["docs:acritarch", JSON.stringify([{ file: "README.md", content: "# Acritarch" }])],
    ["projects:list", JSON.stringify([{ name: "acritarch" }])],
  ]);
  return {
    async get(k) {
      return map.has(k) ? map.get(k) : null;
    },
  };
}

test("GET /health and /api/services return indexed registry", async () => {
  const env = { ACRITARCH_KV: createMockKV() };
  const h = await (await worker.fetch(new Request("https://example.com/health"), env)).json();
  assert.equal(h.status, "online");
  assert.equal(h.indexed_services, 1);

  const s = await (await worker.fetch(new Request("https://example.com/api/services"), env)).json();
  assert.equal(s.total, 1);
  assert.equal(s.services[0].id, "acritarch");
});

test("GET /api/specs/:id, /api/docs/:id/markdown, and /api/search work", async () => {
  const env = { ACRITARCH_KV: createMockKV() };

  const spec = await worker.fetch(new Request("https://example.com/api/specs/acritarch"), env);
  assert.equal(spec.status, 200);
  assert.equal((await spec.json()).openapi, "3.0.0");

  const docs = await (
    await worker.fetch(new Request("https://example.com/api/docs/acritarch/markdown"), env)
  ).json();
  assert.equal(docs.files[0].file, "README.md");

  const search = await (
    await worker.fetch(new Request("https://example.com/api/search?q=services"), env)
  ).json();
  assert.equal(search.total_matches, 1);
  assert.equal(search.results[0].path, "/api/services");
});

test("POST /mcp handles tools/list and tools/call", async () => {
  const env = { ACRITARCH_KV: createMockKV() };

  const listRes = await (
    await worker.fetch(
      new Request("https://example.com/mcp", {
        method: "POST",
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
      env
    )
  ).json();
  assert.equal(listRes.result.tools.length, 5);

  const callRes = await (
    await worker.fetch(
      new Request("https://example.com/mcp", {
        method: "POST",
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: { name: "list_infortts_services", arguments: {} },
        }),
      }),
      env
    )
  ).json();
  const parsed = JSON.parse(callRes.result.content[0].text);
  assert.equal(parsed[0].id, "acritarch");
});
