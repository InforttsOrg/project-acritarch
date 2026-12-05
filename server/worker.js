/**
 * Acritarch Docs & MCP Gateway Cloudflare Worker.
 * Replaces the standalone FastAPI server (port 8035) using Cloudflare KV.
 */

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Content-Type",
};

const MCP_TOOLS = [
  {
    name: "list_infortts_services",
    description: "Lists all active Infortts microservices, their ports, domains, and responsibilities.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_service_api_spec",
    description: "Retrieves the full OpenAPI 3.0 JSON specification for a specific Infortts service.",
    inputSchema: {
      type: "object",
      properties: {
        service_id: { type: "string", description: "e.g. glycocalyx, mitochondria, spark, prism, pikaia" },
      },
      required: ["service_id"],
    },
  },
  {
    name: "search_ecosystem_apis",
    description: "Searches across all endpoints and routes in the entire Infortts ecosystem.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search keyword like 'auth', 'stream', 'options', 'events', 'rbac'" },
      },
      required: ["query"],
    },
  },
  {
    name: "scan_infortts_projects",
    description: "Scans and indexes all project repositories across inforttsOrg.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_project_markdown_docs",
    description: "Retrieves indexed Markdown documentation files for a specific project.",
    inputSchema: {
      type: "object",
      properties: {
        project_id: { type: "string", description: "e.g. acritarch, primata, pikaia" },
      },
      required: ["project_id"],
    },
  },
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}

async function kvJson(kv, key, fallback) {
  if (!kv) return fallback;
  const raw = await kv.get(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function searchServices(servicesMap, qClean) {
  const matches = [];
  for (const [sid, svc] of Object.entries(servicesMap)) {
    const svcMatch =
      (svc.name || "").toLowerCase().includes(qClean) ||
      (svc.description || "").toLowerCase().includes(qClean) ||
      (svc.tags || []).some((t) => String(t).toLowerCase().includes(qClean));

    const paths = svc.openapi?.paths || {};
    for (const [pathKey, methods] of Object.entries(paths)) {
      for (const [method, details] of Object.entries(methods)) {
        const summary = details?.summary || "";
        const desc = details?.description || "";
        if (
          svcMatch ||
          pathKey.toLowerCase().includes(qClean) ||
          summary.toLowerCase().includes(qClean) ||
          desc.toLowerCase().includes(qClean)
        ) {
          matches.push({
            service_id: sid,
            service_name: svc.name,
            domain: svc.domain,
            port: svc.default_port,
            path: pathKey,
            method: method.toUpperCase(),
            summary,
            description: desc,
          });
        }
      }
    }
  }
  return matches;
}

export default {
  async fetch(request, env = {}) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const kv = env.ACRITARCH_KV;

    if (request.method === "GET" && (path === "/health" || path === "/healthz")) {
      const services = await kvJson(kv, "services:list", []);
      return json({
        status: "online",
        service: "project-acritarch",
        domain: "docs.infortts.site",
        port: 8035,
        indexed_services: services.length,
        runtime: "cloudflare-worker",
      });
    }

    if (request.method === "GET" && path === "/api/services") {
      let services = await kvJson(kv, "services:list", []);
      const category = url.searchParams.get("category");
      if (category) {
        const catLower = category.toLowerCase();
        services = services.filter((s) => (s.category || "").toLowerCase() === catLower);
      }
      return json({ status: "success", total: services.length, services });
    }

    if (request.method === "GET" && path.startsWith("/api/services/")) {
      const sid = decodeURIComponent(path.slice("/api/services/".length)).toLowerCase();
      const map = await kvJson(kv, "services:map", {});
      if (!map[sid]) {
        return json({ detail: `Service '${sid}' not found in registry` }, 404);
      }
      return json({ status: "success", service: map[sid] });
    }

    if (request.method === "GET" && path.startsWith("/api/specs/")) {
      const sid = decodeURIComponent(path.slice("/api/specs/".length)).toLowerCase();
      const spec = await kvJson(kv, `spec:${sid}`, null);
      if (!spec) {
        return json({ detail: `OpenAPI spec for '${sid}' not found` }, 404);
      }
      return json(spec);
    }

    if (request.method === "GET" && path.startsWith("/api/docs/") && path.endsWith("/markdown")) {
      const sid = decodeURIComponent(
        path.slice("/api/docs/".length, -"/markdown".length)
      ).toLowerCase();
      const files = await kvJson(kv, `docs:${sid}`, []);
      return json({ status: "success", project: sid, files });
    }

    if (request.method === "GET" && path === "/api/projects") {
      const projects = await kvJson(kv, "projects:list", []);
      return json({ status: "success", total: projects.length, projects });
    }

    if (request.method === "GET" && path === "/api/search") {
      const q = url.searchParams.get("q") || "";
      if (q.length < 2) {
        return json({ error: "Query parameter 'q' must be at least 2 characters" }, 400);
      }
      const map = await kvJson(kv, "services:map", {});
      const matches = searchServices(map, q.toLowerCase());
      return json({ query: q, total_matches: matches.length, results: matches });
    }

    if (request.method === "POST" && path === "/mcp") {
      let payload;
      try {
        payload = await request.json();
      } catch {
        return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
      }
      const method = payload?.method;
      const params = payload?.params || {};
      const id = payload?.id ?? 1;

      if (method === "tools/list") {
        return json({ jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } });
      }

      if (method === "tools/call") {
        const toolName = params.name;
        const args = params.arguments || {};
        let textPayload = null;

        if (toolName === "list_infortts_services") {
          textPayload = await kvJson(kv, "services:list", []);
        } else if (toolName === "get_service_api_spec") {
          textPayload = await kvJson(kv, `spec:${String(args.service_id || "").toLowerCase()}`, null);
        } else if (toolName === "search_ecosystem_apis") {
          const map = await kvJson(kv, "services:map", {});
          textPayload = searchServices(map, String(args.query || "").toLowerCase());
        } else if (toolName === "scan_infortts_projects") {
          textPayload = await kvJson(kv, "projects:list", []);
        } else if (toolName === "get_project_markdown_docs") {
          textPayload = await kvJson(kv, `docs:${String(args.project_id || "").toLowerCase()}`, []);
        } else {
          return json({ jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } }, 404);
        }

        return json({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(textPayload, null, 2) }] },
        });
      }

      return json({ jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } }, 404);
    }

    if (request.method === "GET" && (path === "/" || path === "/docs")) {
      const target = env.FRONTEND_URL || "https://docs.infortts.site";
      return Response.redirect(target, 302);
    }

    return json({ error: "not_found", path }, 404);
  },
};
