// Read-only Google Workspace MCP readiness probe. No REST data calls, no writes,
// no credential or Workspace-content logging. Run only on the authorized host:
// node --env-file=/path/to/local.env scripts/verify-google-workspace-mcp.mjs
// This proves connectivity for the supplied OAuth credentials, NOT production cutover.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const services = [
  { name: "gmail", prefix: "AI_BOSS_GMAIL", host: "gmailmcp.googleapis.com",
    required: ["get_message", "search_threads", "reply", "send_message"],
    probe: "list_labels", args: {} },
  { name: "drive", prefix: "AI_BOSS_GOOGLE", host: "drivemcp.googleapis.com",
    required: ["get_file_metadata", "search_files", "list_recent_files"],
    probe: "list_recent_files", args: { pageSize: 1, excludeContentSnippets: true } },
  { name: "calendar", prefix: "AI_BOSS_GOOGLE", host: "calendarmcp.googleapis.com",
    required: ["get_event", "list_events", "search_events"],
    probe: "list_calendars", args: { pageSize: 1 } },
];
function fail(code) { throw new Error(code); }
async function tokenFor(prefix, env, fetcher) {
  const values = ["CLIENT_ID", "CLIENT_SECRET", "REFRESH_TOKEN"].map(k => env[prefix + "_" + k]);
  if (values.some(v => !v)) fail("missing_local_oauth_configuration");
  const response = await fetcher("https://oauth2.googleapis.com/token", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: values[0], client_secret: values[1],
      refresh_token: values[2], grant_type: "refresh_token" }),
  });
  if (!response.ok) fail("oauth_http_" + response.status);
  const result = await response.json();
  if (typeof result.access_token !== "string" || !result.access_token) fail("oauth_no_token");
  return result.access_token;
}
async function rpc(service, token, method, params, id, fetcher) {
  const res = await fetcher("https://" + service.host + "/mcp/v1", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(20000),
    headers: { authorization: "Bearer " + token, "content-type": "application/json",
      accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, ...(params ? { params } : {}) }),
  });
  if (!res.ok) fail("mcp_http_" + res.status);
  let payload;
  if ((res.headers.get("content-type") || "").includes("text/event-stream")) {
    // Stop after the matching response; never log any event content.
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let bytes = 0;
    try {
      while (!payload) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 2_000_000) fail("mcp_response_limit");
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || "";
        for (const frame of frames) {
          const data = frame.split(/\r?\n/).filter(line => line.startsWith("data:"))
            .map(line => line.slice(5).trimStart()).join("\n");
          if (!data) continue;
          const item = JSON.parse(data);
          if (item.id === id) { payload = item; break; }
        }
      }
    } finally { await reader.cancel().catch(() => {}); }
  } else {
    payload = await res.json();
  }
  if (!payload || payload.id !== id || payload.error || !payload.result) fail("mcp_rpc_failed");
  if (payload.result.isError || payload.result.content?.some(x => x.type === "elicitation")) fail("mcp_tool_failed_or_approval_required");
  return payload.result;
}
export async function verify({ env = process.env, fetcher = fetch } = {}) {
  const report = [];
  for (const service of services) {
    let phase = "oauth";
    try {
      const token = await tokenFor(service.prefix, env, fetcher);
      phase = "tools/list";
      const listed = await rpc(service, token, "tools/list", undefined, 1, fetcher);
      const tools = new Set((listed.tools || []).map(t => t.name));
      const missing = [...service.required, service.probe].filter(t => !tools.has(t));
      if (missing.length) {
        report.push({ service: service.name, ok: false, phase, missing });
        continue;
      }
      phase = "read_only_probe";
      const result = await rpc(service, token, "tools/call",
        { name: service.probe, arguments: service.args }, 2, fetcher);
      if (result.structuredContent == null && !Array.isArray(result.content)) fail("mcp_unrecognized_tool_result");
      report.push({ service: service.name, ok: true, phase, writeToolsListedOnly: service.name === "gmail" });
    } catch (error) {
      const code = String(error?.message || "");
      report.push({ service: service.name, ok: false, phase,
        code: /^(missing_local_oauth_configuration|oauth_http_\d+|oauth_no_token|mcp_http_\d+|mcp_rpc_failed|mcp_response_limit|mcp_tool_failed_or_approval_required|mcp_unrecognized_tool_result)$/.test(code) ? code : "transport_or_parse_error" });
    }
  }
  return report;
}
async function selfTest() {
  const env = {};
  for (const p of ["AI_BOSS_GMAIL", "AI_BOSS_GOOGLE"]) {
    for (const k of ["CLIENT_ID", "CLIENT_SECRET", "REFRESH_TOKEN"]) env[p + "_" + k] = "mock";
  }
  const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
    status, headers: { "content-type": "application/json" },
  });
  const mock = async (url, init) => {
    if (url === "https://oauth2.googleapis.com/token") return json({ access_token: "test" });
    const service = services.find(s => url === "https://" + s.host + "/mcp/v1");
    assert.ok(service, "Only official MCP endpoints allowed");
    const req = JSON.parse(init.body);
    if (req.method === "tools/list") return json({ id: req.id, result: {
      tools: [...service.required, service.probe].map(name => ({ name })),
    } });
    assert.equal(req.method, "tools/call");
    assert.equal(req.params.name, service.probe);
    assert.deepEqual(req.params.arguments, service.args);
    return new Response("data: " + JSON.stringify({ id: req.id, result: {
      structuredContent: {}, content: [],
    } }) + "\n\n", { headers: { "content-type": "text/event-stream" } });
  };
  assert.equal((await verify({ env, fetcher: mock })).every(r => r.ok), true);
  assert.equal((await verify({ env: {}, fetcher: mock })).every(r => !r.ok), true);
  const bad = await verify({ env, fetcher: async (url, init) =>
    url.includes("oauth2") ? mock(url, init) : json({}, 403) });
  assert.equal(bad.every(r => !r.ok && r.code === "mcp_http_403"), true);
  console.log("PASS: mocked JSON/SSE success, missing credentials, access denied");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes("--self-test")) await selfTest();
  else {
    const report = await verify();
    console.log(JSON.stringify({ check: "read-only MCP connectivity; not production migration", report }, null, 2));
    if (report.some(r => !r.ok)) process.exitCode = 1;
  }
}
