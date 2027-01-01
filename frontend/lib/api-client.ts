async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error || body?.message || `Request failed (${response.status})`)
  }
  if (response.status === 204) return undefined as T
  return response.json()
}

const q = (value: string) => encodeURIComponent(value)

export interface Tenant { id: string; name: string; status: string; createdAt?: string; updatedAt?: string }
export interface Job {
  id: string; tenantId: string; jobType: string; title?: string; status: string; priority: number;
  payload?: unknown; createdAt: string; updatedAt?: string; completedAt?: string;
  attemptCount: number; maxAttempts: number; scheduledAt?: string; workerId?: string;
  lastExecutionStartedAt?: string; lastExecutionCompletedAt?: string;
  lastErrorMessage?: string; lastErrorDetails?: unknown; timeoutSeconds?: number
}
export interface Schedule {
  id: string; tenantId: string; jobType: string; title?: string; cronExpression: string; timezone: string;
  enabled: boolean; createdAt: string; updatedAt?: string; nextExecutionAt?: string;
  jobPriority?: number; jobMaxAttempts?: number; jobTimeoutSeconds?: number; payload?: unknown;
  emailNotificationsEnabled?: boolean
}
export interface WebhookEndpoint {
  id: string; tenantId: string; url: string; eventTypes: string[]; enabled: boolean;
  createdAt: string; updatedAt?: string
}
export interface WebhookDelivery {
  id: string; tenantId: string; jobId?: string; webhookUrl: string; eventType: string;
  eventVersion?: string; payload?: string; retryCount: number; maxRetries: number;
  nextRetryAt?: string; deliveredAt?: string; deliveryStatus: string; httpStatus?: number;
  errorMessage?: string; createdAt: string; updatedAt?: string
}
export interface ApiKeyMetadata {
  id: string; tenantId: string; publicKeyId: string; scopes: string[];
  expiresAt?: string; lastUsedAt?: string; active: boolean
}
export interface CreatedApiKey { publicKeyId: string; secret: string; expiresAt?: string }
export interface ExecutionAttempt {
  id: string; workerId: string; attemptNumber: number; startedAt: string; completedAt?: string;
  outcome: string; errorMessage?: string; errorDetails?: string
}

export interface CreateJobRequest {
  tenantId: string; jobType: string; title?: string; payload: unknown; priority?: number;
  scheduledAt?: string; maxAttempts?: number; timeoutSeconds?: number; idempotencyKey?: string
}
export interface CreateScheduleRequest {
  tenantId: string; jobType: string; title?: string; payload: unknown; cronExpression: string; timezone: string;
  jobPriority?: number; jobMaxAttempts?: number; jobTimeoutSeconds?: number; emailNotificationsEnabled?: boolean
}
export interface CreateWebhookRequest { tenantId: string; url: string; eventTypes: string[]; secret?: string }
export interface UpdateWebhookRequest { url?: string; eventTypes?: string[]; enabled?: boolean; secret?: string }
export interface TestJobRequest { tenantId: string; jobType: string; payload: unknown; priority?: number; timeoutSeconds?: number }
export interface TestJobResult { accepted: boolean; status: number; durationMs: number; responseBody: string; error?: string }

export const fetchTenants = () => request<Tenant[]>("/api/dashboard/tenants")
export const createTenant = (name: string) => request<Tenant>("/api/dashboard/tenants", { method: "POST", body: JSON.stringify({ tenantName: name }) })
export const suspendTenant = (id: string) => request<Tenant>(`/api/dashboard/tenants/${id}/suspend`, { method: "POST" })
export const activateTenant = (id: string) => request<Tenant>(`/api/dashboard/tenants/${id}/activate`, { method: "POST" })
export const deleteTenant = (id: string) => request<void>(`/api/dashboard/tenants/${id}`, { method: "DELETE" })

export const fetchJobs = (tenantId?: string, scheduleId?: string) => {
  const params = new URLSearchParams()
  if (tenantId) params.set("tenantId", tenantId)
  if (scheduleId) params.set("scheduleId", scheduleId)
  const query = params.toString()
  return request<Job[]>(`/api/dashboard/jobs${query ? `?${query}` : ""}`)
}
export const fetchJob = (id: string) => request<Job>(`/api/dashboard/jobs/${id}`)
export const createJob = (data: CreateJobRequest) => request<Job>("/api/dashboard/jobs", { method: "POST", body: JSON.stringify(data) })
export const updateJob = (id: string, data: CreateJobRequest) => request<Job>(`/api/dashboard/jobs/${id}`, { method: "PUT", body: JSON.stringify(data) })
export const cancelJob = (id: string) => request<Job>(`/api/dashboard/jobs/${id}/cancel`, { method: "POST" })
export const retryJob = (id: string) => request<Job>(`/api/dashboard/jobs/${id}/retry`, { method: "POST" })
export const fetchJobAttempts = (jobId: string) => request<ExecutionAttempt[]>(`/api/dashboard/jobs/${jobId}/attempts`)
export const testJobRequest = (data: TestJobRequest) => {
  console.log("Sending test request with payload:", data.payload)
  return request<TestJobResult>("/api/dashboard/jobs/test-request", { method: "POST", body: JSON.stringify(data) })
}

export const fetchSchedules = (tenantId: string) => request<Schedule[]>(`/api/dashboard/schedules?tenantId=${q(tenantId)}`)
export const fetchSchedule = (id: string) => request<Schedule>(`/api/dashboard/schedules/${id}`)
export const createSchedule = (data: CreateScheduleRequest) => request<Schedule>("/api/dashboard/schedules", { method: "POST", body: JSON.stringify(data) })
export const updateSchedule = (id: string, data: CreateScheduleRequest) => request<Schedule>(`/api/dashboard/schedules/${id}`, { method: "PUT", body: JSON.stringify(data) })
export const updateScheduleState = (id: string, enabled: boolean) => request<Schedule>(`/api/dashboard/schedules/${id}/${enabled ? "resume" : "pause"}`, { method: "POST" })
export const triggerSchedule = (id: string) => request<string>(`/api/dashboard/schedules/${id}/trigger`, { method: "POST" })
export const deleteSchedule = (id: string) => request<void>(`/api/dashboard/schedules/${id}`, { method: "DELETE" })

export const fetchWebhooks = (tenantId: string) => request<WebhookEndpoint[]>(`/api/dashboard/webhooks?tenantId=${q(tenantId)}`)
export const createWebhook = (data: CreateWebhookRequest) => request<WebhookEndpoint>("/api/dashboard/webhooks", { method: "POST", body: JSON.stringify(data) })
export const updateWebhook = (id: string, data: UpdateWebhookRequest) => request<WebhookEndpoint>(`/api/dashboard/webhooks/${id}`, { method: "PUT", body: JSON.stringify(data) })
export const deleteWebhook = (id: string) => request<void>(`/api/dashboard/webhooks/${id}`, { method: "DELETE" })
export const fetchWebhookDeliveries = (tenantId: string, deliveryStatus?: string) =>
  request<WebhookDelivery[]>(`/api/dashboard/webhook-deliveries?tenantId=${q(tenantId)}${deliveryStatus ? `&deliveryStatus=${q(deliveryStatus)}` : ""}`)
export const replayWebhookDelivery = (id: string) => request<WebhookDelivery>(`/api/dashboard/webhook-deliveries/${id}/replay`, { method: "POST" })

export const fetchApiKeys = (tenantId: string) => request<ApiKeyMetadata[]>(`/api/dashboard/api-keys?tenantId=${q(tenantId)}`)
export const createApiKey = (tenantId: string, scopes: string[], expiresInDays?: number) =>
  request<CreatedApiKey>("/api/dashboard/api-keys", { method: "POST", body: JSON.stringify({ tenantId, scopes, expiresInDays }) })
export const revokeApiKey = (id: string, tenantId: string) => request<void>(`/api/dashboard/api-keys/${id}?tenantId=${q(tenantId)}`, { method: "DELETE" })
