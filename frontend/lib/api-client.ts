const API_URL = process.env.NEXUS_API_URL || "http://localhost:8080";

async function getAuthToken(): Promise<string> {
  const response = await fetch('/api/dashboard/token');
  if (!response.ok) {
    throw new Error("Not authenticated");
  }
  const data = await response.json();
  return data.token;
}

export interface Job {
  id: string;
  tenantId: string;
  jobType: string;
  status: string;
  priority: number;
  createdAt: string;
  completedAt?: string;
}

export interface Schedule {
  id: string;
  tenantId: string;
  jobType: string;
  cronExpression: string;
  enabled: boolean;
  createdAt: string;
}

export interface WebhookEndpoint {
  id: string;
  tenantId: string;
  url: string;
  eventTypes: string[];
  enabled: boolean;
  createdAt: string;
}

export interface CreateJobRequest {
  jobType: string;
  payload: any;
  priority?: number;
  scheduledAt?: string;
}

export async function fetchJobs(tenantId?: string): Promise<Job[]> {
  const token = await getAuthToken();
  const params = new URLSearchParams();
  if (tenantId) params.append("tenantId", tenantId);
  
  const response = await fetch(`${API_URL}/api/v1/jobs?${params}`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch jobs");
  }

  return response.json();
}

export async function createJob(data: CreateJobRequest): Promise<Job> {
  const token = await getAuthToken();
  
  const response = await fetch(`${API_URL}/api/v1/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jobType: data.jobType,
      payload: data.payload,
      priority: data.priority || 5,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt).toISOString() : null,
      maxAttempts: 3,
      timeoutSeconds: 300,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Failed to create job");
  }

  return response.json();
}

export async function fetchSchedules(tenantId?: string): Promise<Schedule[]> {
  const token = await getAuthToken();
  const params = new URLSearchParams();
  if (tenantId) params.append("tenantId", tenantId);
  
  const response = await fetch(`${API_URL}/api/v1/schedules?${params}`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch schedules");
  }

  return response.json();
}

export async function fetchWebhooks(tenantId?: string): Promise<WebhookEndpoint[]> {
  const token = await getAuthToken();
  const params = new URLSearchParams();
  if (tenantId) params.append("tenantId", tenantId);
  
  const response = await fetch(`${API_URL}/api/v1/webhook-endpoints?${params}`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch webhooks");
  }

  return response.json();
}
