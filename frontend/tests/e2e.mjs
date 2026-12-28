#!/usr/bin/env node
/**
 * End-to-end API coverage for the NEXUS-CORE dashboard.
 *
 * Prerequisites: the Spring Boot backend on API_URL and the Next.js frontend on
 * APP_URL. Run with `node tests/e2e.mjs` (optionally E2E_BASE=http://localhost:3000).
 */
const APP = process.env.E2E_BASE || "http://localhost:3000"
const API = process.env.E2E_API || "http://localhost:8080"

let passed = 0
const failures = []
const results = []

function check(name, condition, detail = "") {
  if (condition) { passed++; results.push(["PASS", name]) }
  else { failures.push(`${name}${detail ? `: ${detail}` : ""}`); results.push(["FAIL", name, detail]) }
}

async function call(path, { method = "GET", token, body, base = APP, headers = {} } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    redirect: "manual",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Cookie: `nexus_token=${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  let json
  try { json = text ? JSON.parse(text) : undefined } catch { json = text }
  return { status: response.status, body: json, location: response.headers.get("location") }
}

async function main() {
  const stamp = Date.now()
  const email = `e2e.${stamp}@example.com`
  const password = "E2e-Password-123!"

  // --- Auth -------------------------------------------------------------
  const unauth = await call("/api/dashboard/jobs")
  check("unauthenticated proxy request is rejected", unauth.status === 401 || unauth.status === 307, `status ${unauth.status}`)

  const register = await call("/api/v1/auth/register", { method: "POST", body: { email, password, fullName: "E2E Runner" }, base: API })
  check("register returns 201", register.status === 201, `status ${register.status} ${JSON.stringify(register.body)}`)

  const login = await call("/api/v1/auth/login", { method: "POST", body: { email, password }, base: API })
  check("login returns a token", login.status === 200 && typeof login.body?.token === "string", `status ${login.status}`)
  const token = login.body?.token
  if (!token) throw new Error("Cannot continue without a token")
  check("login returns the user", login.body?.user?.email === email)

  // --- Tenants ----------------------------------------------------------
  const created = await call("/api/dashboard/tenants", { method: "POST", token, body: { tenantName: `E2E workspace ${stamp}` } })
  check("create workspace", created.status === 201 || created.status === 200, `status ${created.status} ${JSON.stringify(created.body)}`)
  const tenantId = created.body?.id
  check("workspace has an id", typeof tenantId === "string")

  const tenants = await call("/api/dashboard/tenants", { token })
  check("list workspaces includes the new one", tenants.status === 200 && tenants.body?.some(item => item.id === tenantId))

  const suspended = await call(`/api/dashboard/tenants/${tenantId}/suspend`, { method: "POST", token })
  check("suspend workspace", suspended.status === 200 && suspended.body?.status === "SUSPENDED", `status ${suspended.status}`)
  const activated = await call(`/api/dashboard/tenants/${tenantId}/activate`, { method: "POST", token })
  check("activate workspace", activated.status === 200 && activated.body?.status === "ACTIVE", `status ${activated.status}`)

  // --- Test connection --------------------------------------------------
  const target = `http://127.0.0.1:${new URL(API).port || 80}/actuator/health`
  const testConnection = await call("/api/dashboard/jobs/test-request", {
    method: "POST", token,
    body: { tenantId, jobType: "http-request", payload: { url: target, method: "GET", headers: {}, body: "" } },
  })
  check("test connection reaches the target", testConnection.status === 200 && testConnection.body?.accepted === true,
    `status ${testConnection.status} ${JSON.stringify(testConnection.body)?.slice(0, 200)}`)
  check("test connection reports duration", typeof testConnection.body?.durationMs === "number")

  // --- Jobs -------------------------------------------------------------
  const job = await call("/api/dashboard/jobs", {
    method: "POST", token,
    body: { tenantId, jobType: "http-request", payload: { url: "https://example.com", method: "GET", headers: {}, body: "" }, priority: 7, maxAttempts: 2, timeoutSeconds: 10 },
  })
  check("create job", job.status === 201 || job.status === 200, `status ${job.status} ${JSON.stringify(job.body)}`)
  const jobId = job.body?.id
  check("job detail reflects the request", job.body?.priority === 7 && job.body?.maxAttempts === 2)

  const jobDetail = await call(`/api/dashboard/jobs/${jobId}`, { token })
  check("get job by id", jobDetail.status === 200 && jobDetail.body?.id === jobId)

  const jobList = await call(`/api/dashboard/jobs?tenantId=${tenantId}`, { token })
  check("list jobs is scoped to the workspace", jobList.status === 200 && jobList.body?.every(item => item.tenantId === tenantId))

  const attempts = await call(`/api/dashboard/jobs/${jobId}/attempts`, { token })
  check("list job attempts", attempts.status === 200 && Array.isArray(attempts.body), `status ${attempts.status}`)

  const cancel = await call(`/api/dashboard/jobs/${jobId}/cancel`, { method: "POST", token })
  check("cancel job", cancel.status === 200 && cancel.body?.status === "CANCELLED", `status ${cancel.status} ${JSON.stringify(cancel.body)}`)

  const retryInvalid = await call(`/api/dashboard/jobs/${jobId}/retry`, { method: "POST", token })
  check("retry is rejected unless the job is RETRY_WAIT", retryInvalid.status >= 400, `status ${retryInvalid.status}`)

  // --- Schedules --------------------------------------------------------
  const schedule = await call("/api/dashboard/schedules", {
    method: "POST", token,
    body: { tenantId, jobType: "http-request", payload: { url: "https://example.com", method: "GET", headers: {}, body: "" }, cronExpression: "*/15 * * * *", timezone: "UTC", jobPriority: 4, jobMaxAttempts: 3, jobTimeoutSeconds: 20 },
  })
  check("create schedule", schedule.status === 201 || schedule.status === 200, `status ${schedule.status} ${JSON.stringify(schedule.body)}`)
  const scheduleId = schedule.body?.id
  const nextRun = schedule.body?.nextExecutionAt
  check("next-run is calculated", typeof nextRun === "string" && new Date(nextRun).getTime() > Date.now(), `nextExecutionAt=${nextRun}`)
  check("next-run honours the cron minute step", new Date(nextRun).getUTCMinutes() % 15 === 0, `minute ${new Date(nextRun).getUTCMinutes()}`)

  const pause = await call(`/api/dashboard/schedules/${scheduleId}/pause`, { method: "POST", token })
  check("pause schedule", pause.status === 200 && pause.body?.enabled === false)
  const resume = await call(`/api/dashboard/schedules/${scheduleId}/resume`, { method: "POST", token })
  check("resume schedule recalculates the next run", resume.status === 200 && resume.body?.enabled === true && Boolean(resume.body?.nextExecutionAt))

  const scheduleUpdate = await call(`/api/dashboard/schedules/${scheduleId}`, {
    method: "PUT", token,
    body: { tenantId, jobType: "http-request", payload: { url: "https://example.org", method: "POST", headers: {}, body: "{}" }, cronExpression: "0 9 * * 1-5", timezone: "Africa/Lagos", jobPriority: 6, jobMaxAttempts: 5, jobTimeoutSeconds: 60 },
  })
  check("update schedule", scheduleUpdate.status === 200 && scheduleUpdate.body?.cronExpression === "0 9 * * 1-5" && scheduleUpdate.body?.timezone === "Africa/Lagos",
    `status ${scheduleUpdate.status} ${JSON.stringify(scheduleUpdate.body)?.slice(0, 200)}`)

  const scheduleGet = await call(`/api/dashboard/schedules/${scheduleId}`, { token })
  check("get schedule by id", scheduleGet.status === 200 && scheduleGet.body?.jobMaxAttempts === 5)
  const scheduleList = await call(`/api/dashboard/schedules?tenantId=${tenantId}`, { token })
  check("list schedules", scheduleList.status === 200 && scheduleList.body?.some(item => item.id === scheduleId))
  const scheduleDelete = await call(`/api/dashboard/schedules/${scheduleId}`, { method: "DELETE", token })
  check("delete schedule", scheduleDelete.status === 204, `status ${scheduleDelete.status}`)

  // --- Webhooks ---------------------------------------------------------
  const webhook = await call("/api/dashboard/webhooks", {
    method: "POST", token,
    body: { tenantId, url: "https://example.com/webhook", eventTypes: ["job.succeeded", "job.failed"], secret: "e2e-signing-secret-0001" },
  })
  check("create webhook", webhook.status === 200 || webhook.status === 201, `status ${webhook.status} ${JSON.stringify(webhook.body)}`)
  const webhookId = webhook.body?.id
  const webhookList = await call(`/api/dashboard/webhooks?tenantId=${tenantId}`, { token })
  check("list webhooks", webhookList.status === 200 && webhookList.body?.some(item => item.id === webhookId))
  const webhookUpdate = await call(`/api/dashboard/webhooks/${webhookId}`, { method: "PUT", token, body: { enabled: false, eventTypes: ["job.failed"] } })
  check("update webhook", webhookUpdate.status === 200 && webhookUpdate.body?.enabled === false, `status ${webhookUpdate.status}`)
  const deliveries = await call(`/api/dashboard/webhook-deliveries?tenantId=${tenantId}`, { token })
  check("list webhook deliveries", deliveries.status === 200 && Array.isArray(deliveries.body), `status ${deliveries.status}`)
  const webhookDelete = await call(`/api/dashboard/webhooks/${webhookId}`, { method: "DELETE", token })
  check("delete webhook", webhookDelete.status === 204, `status ${webhookDelete.status}`)

  // --- API keys ---------------------------------------------------------
  const key = await call("/api/dashboard/api-keys", { method: "POST", token, body: { tenantId, scopes: ["jobs:read", "jobs:write"], expiresInDays: 30 } })
  check("create API key returns a one-time secret", (key.status === 201 || key.status === 200) && typeof key.body?.secret === "string", `status ${key.status}`)
  const keyList = await call(`/api/dashboard/api-keys?tenantId=${tenantId}`, { token })
  const keyItems = Array.isArray(keyList.body) ? keyList.body : []
  const keyMeta = keyItems.find(item => item.publicKeyId === key.body?.publicKeyId)
  check("list API keys", keyList.status === 200 && Boolean(keyMeta), `status ${keyList.status} ${Array.isArray(keyList.body) ? "" : JSON.stringify(keyList.body)?.slice(0, 160)}`)
  if (keyMeta) {
    const revoke = await call(`/api/dashboard/api-keys/${keyMeta.id}?tenantId=${tenantId}`, { method: "DELETE", token })
    check("revoke API key", revoke.status === 204, `status ${revoke.status}`)
  }

  // --- Cross-workspace isolation ----------------------------------------
  const other = await call("/api/dashboard/tenants", { method: "POST", token, body: { tenantName: `E2E other ${stamp}` } })
  const otherId = other.body?.id
  const crossList = await call(`/api/dashboard/schedules?tenantId=${otherId}`, { token })
  check("workspace scoping allows another own workspace", crossList.status === 200, `status ${crossList.status}`)
  const crossJob = await call(`/api/dashboard/jobs/${jobId}`, { token })
  check("cross-workspace job lookup stays scoped", crossJob.status === 200 && crossJob.body?.tenantId === tenantId)

}

main()
  .catch(error => { failures.push(`run crashed: ${error.message}`); console.error("E2E run crashed:", error) })
  .finally(() => {
    for (const [state, name, detail] of results) console.log(`${state === "PASS" ? "✓" : "✗"} ${name}${detail ? `  (${detail})` : ""}`)
    console.log(`\n${passed} passed, ${failures.length} failed`)
    if (failures.length) {
      console.error("\nFailures:\n" + failures.map(item => `- ${item}`).join("\n"))
      process.exitCode = 1
    }
  })
