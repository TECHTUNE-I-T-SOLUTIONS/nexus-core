"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Code2, LockKeyhole, BookOpen, Rocket, Terminal, Zap, FileText, Database, Settings, AlertCircle, Play, Copy, Check, X, Send, KeyRound } from "lucide-react"
import { MarketingShell } from "@/components/public-site"
import { Button } from "@/components/ui/button"
import { Input, Select, Textarea } from "@/components/ui/field"
import toast from "react-hot-toast"

const apiEndpoints = [
  { method: "GET", path: "/api/v1/jobs", description: "List all jobs", scopes: ["jobs:read"] },
  { method: "POST", path: "/api/v1/jobs", description: "Create a new job", scopes: ["jobs:write"] },
  { method: "GET", path: "/api/v1/jobs/{id}", description: "Get job by ID", scopes: ["jobs:read"] },
  { method: "POST", path: "/api/v1/jobs/{id}/cancel", description: "Cancel a job", scopes: ["jobs:cancel"] },
  { method: "POST", path: "/api/v1/jobs/{id}/retry", description: "Retry a failed job", scopes: ["jobs:retry"] },
  { method: "GET", path: "/api/v1/schedules", description: "List all schedules", scopes: ["schedules:read"] },
  { method: "POST", path: "/api/v1/schedules", description: "Create a schedule", scopes: ["schedules:write"] },
  { method: "PUT", path: "/api/v1/schedules/{id}", description: "Update a schedule", scopes: ["schedules:write"] },
  { method: "POST", path: "/api/v1/schedules/{id}/pause", description: "Pause a schedule", scopes: ["schedules:write"] },
  { method: "POST", path: "/api/v1/schedules/{id}/resume", description: "Resume a schedule", scopes: ["schedules:write"] },
  { method: "GET", path: "/api/v1/webhook-endpoints", description: "List webhook endpoints", scopes: ["webhooks:read"] },
  { method: "POST", path: "/api/v1/webhook-endpoints", description: "Create webhook endpoint", scopes: ["webhooks:write"] },
]

const jobExample = {
  tenantId: "your-tenant-id",
  jobType: "http-request",
  payload: {
    url: "https://api.example.com/hook",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer your-token"
    },
    body: {
      message: "Hello from NEXUS CORE"
    }
  },
  priority: 5,
  maxAttempts: 3,
  timeoutSeconds: 30
}

const scheduleExample = {
  tenantId: "your-tenant-id",
  jobType: "http-request",
  payload: {
    url: "https://api.example.com/daily-report",
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: {
      type: "daily_report"
    }
  },
  cronExpression: "0 9 * * 1-5",
  timezone: "UTC",
  jobPriority: 5,
  jobMaxAttempts: 3,
  jobTimeoutSeconds: 30
}

export default function DocsPage() {
  const [publicKeyId, setPublicKeyId] = useState("")
  const [secret, setSecret] = useState("")
  const [selectedEndpoint, setSelectedEndpoint] = useState(apiEndpoints[0])
  const [requestBody, setRequestBody] = useState(JSON.stringify(jobExample, null, 2))
  const [response, setResponse] = useState("")
  const [status, setStatus] = useState("")
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<"playground" | "docs">("playground")

  const sendRequest = async () => {
    if (!publicKeyId || !secret) {
      toast.error("Please enter both public key ID and secret")
      return
    }

    setLoading(true)
    setResponse("")
    setStatus("")

    try {
      const baseUrl = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
      const url = `${baseUrl}/api${selectedEndpoint.path.replace("{id}", "test-id")}`
      
      const options: RequestInit = {
        method: selectedEndpoint.method,
        headers: {
          "X-API-Key": `${publicKeyId}:${secret}`,
          "Content-Type": "application/json",
        },
      }

      if (selectedEndpoint.method !== "GET") {
        options.body = requestBody
      }

      const res = await fetch(url, options)
      setStatus(res.status.toString())
      
      const text = await res.text()
      try {
        const json = JSON.parse(text)
        setResponse(JSON.stringify(json, null, 2))
      } catch {
        setResponse(text)
      }

      if (res.ok) {
        toast.success("Request successful")
      } else {
        toast.error(`Request failed: ${res.status}`)
      }
    } catch (err) {
      setStatus("Error")
      setResponse(err instanceof Error ? err.message : "Request failed")
      toast.error("Request failed")
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard")
  }

  const loadExample = (type: "job" | "schedule") => {
    if (type === "job") {
      setSelectedEndpoint(apiEndpoints[1]) // POST /api/v1/jobs
      setRequestBody(JSON.stringify(jobExample, null, 2))
    } else {
      setSelectedEndpoint(apiEndpoints[6]) // POST /api/v1/schedules
      setRequestBody(JSON.stringify(scheduleExample, null, 2))
    }
  }

  return (
    <MarketingShell>
      <main className="inner-page docs-page">
        <div className="inner-hero">
          <span className="eyebrow">Developer documentation</span>
          <h1>API Playground & Documentation</h1>
          <p>Test the NEXUS CORE API directly from your browser. No need for curl or Postman.</p>
        </div>

        <div className="docs-tabs">
          <button
            onClick={() => setTab("playground")}
            className={`docs-tab ${tab === "playground" ? "active" : ""}`}
          >
            <Terminal className="size-4" /> API Playground
          </button>
          <button
            onClick={() => setTab("docs")}
            className={`docs-tab ${tab === "docs" ? "active" : ""}`}
          >
            <BookOpen className="size-4" /> Documentation
          </button>
        </div>

        {tab === "playground" && (
          <div className="api-playground">
            <div className="playground-sidebar">
              <h3>Endpoints</h3>
              <div className="endpoint-list">
                {apiEndpoints.map((endpoint, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedEndpoint(endpoint)}
                    className={`endpoint-item ${selectedEndpoint.path === endpoint.path ? "active" : ""}`}
                  >
                    <span className={`method-badge method-${endpoint.method.toLowerCase()}`}>{endpoint.method}</span>
                    <span className="endpoint-path">{endpoint.path}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="playground-main">
              <div className="playground-section">
                <h3>Authentication</h3>
                <div className="space-y-3">
                  <div className="auth-input">
                    <KeyRound className="size-4 text-[var(--muted-foreground)]" />
                    <Input
                      placeholder="Public Key ID (e.g., f6c1a022-b3b2-415a-b960-5032c587b990)"
                      value={publicKeyId}
                      onChange={(e) => setPublicKeyId(e.target.value)}
                      className="flex-1"
                    />
                  </div>
                  <div className="auth-input">
                    <LockKeyhole className="size-4 text-[var(--muted-foreground)]" />
                    <Input
                      type="password"
                      placeholder="Secret (e.g., f9c59b8006d1b7d740d0bc616e91ba21dbf2dae774ed4c5744c4b3514a3721d9)"
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-2">
                  Get your API key from the <Link href="/dashboard/api-keys" className="text-[var(--primary)] hover:underline">API Keys page</Link>
                </p>
              </div>

              <div className="playground-section">
                <div className="flex items-center justify-between mb-3">
                  <h3>Request</h3>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => loadExample("job")}>
                      Load Job Example
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => loadExample("schedule")}>
                      Load Schedule Example
                    </Button>
                  </div>
                </div>
                <div className="request-info">
                  <span className={`method-badge method-${selectedEndpoint.method.toLowerCase()}`}>
                    {selectedEndpoint.method}
                  </span>
                  <code className="endpoint-url">{selectedEndpoint.path}</code>
                </div>
                <p className="text-sm text-[var(--muted-foreground)] mb-3">{selectedEndpoint.description}</p>
                <p className="text-xs text-[var(--muted-foreground)] mb-3">
                  Required scopes: {selectedEndpoint.scopes.map(s => <code key={s} className="ml-1">{s}</code>)}
                </p>
                {selectedEndpoint.method !== "GET" && (
                  <div className="request-body">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium">Request Body (JSON)</label>
                      <Button variant="ghost" size="sm" onClick={() => copyToClipboard(requestBody)}>
                        <Copy className="size-3" /> Copy
                      </Button>
                    </div>
                    <Textarea
                      value={requestBody}
                      onChange={(e) => setRequestBody(e.target.value)}
                      rows={12}
                      className="font-mono text-xs"
                    />
                  </div>
                )}
                <Button onClick={sendRequest} disabled={loading} className="mt-4">
                  {loading ? <span className="flex items-center gap-2"><div className="size-4 animate-spin rounded-full border-2 border-[var(--foreground)] border-t-transparent" /> Sending...</span> : <span className="flex items-center gap-2"><Send className="size-4" /> Send Request</span>}
                </Button>
              </div>

              {response && (
                <div className="playground-section">
                  <div className="flex items-center justify-between mb-3">
                    <h3>Response</h3>
                    <div className="flex items-center gap-2">
                      <span className={`status-badge ${status.startsWith("2") ? "success" : status.startsWith("4") || status.startsWith("5") ? "error" : "warning"}`}>
                        {status}
                      </span>
                      <Button variant="ghost" size="sm" onClick={() => copyToClipboard(response)}>
                        <Copy className="size-3" /> Copy
                      </Button>
                    </div>
                  </div>
                  <pre className="response-body">{response}</pre>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "docs" && (
          <div className="docs-content">
            <section className="doc-section">
              <h2>Getting Started</h2>
              <div className="doc-content">
                <h3>Authentication</h3>
                <p>All API requests require authentication using an API key. Include your API key in the X-API-Key header with the format <code>publicKeyId:secret</code>:</p>
                <pre className="code-block">X-API-Key: f6c1a022-b3b2-415a-b960-5032c587b990:f9c59b8006d1b7d740d0bc616e91ba21dbf2dae774ed4c5744c4b3514a3721d9</pre>
                
                <h3>Quick Start</h3>
                <ol className="doc-list">
                  <li>Create an account and workspace in the dashboard</li>
                  <li>Generate an API key from the API Keys page</li>
                  <li>Use the public key ID and secret to authenticate your requests</li>
                  <li>Start creating jobs and schedules</li>
                </ol>
              </div>
            </section>

            <section className="doc-section">
              <h2>Common Operations</h2>
              <div className="doc-content">
                <h3>Create a Job</h3>
                <pre className="code-block">{`POST /api/v1/jobs
X-API-Key: your-public-key-id:your-secret
Content-Type: application/json

{
  "tenantId": "your-tenant-id",
  "jobType": "http-request",
  "payload": {
    "url": "https://api.example.com/hook",
    "method": "POST",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": {
      "message": "Hello"
    }
  },
  "priority": 5,
  "maxAttempts": 3
}`}</pre>

                <h3>Create a Schedule</h3>
                <pre className="code-block">{`POST /api/v1/schedules
X-API-Key: your-public-key-id:your-secret
Content-Type: application/json

{
  "tenantId": "your-tenant-id",
  "jobType": "http-request",
  "payload": {
    "url": "https://api.example.com/hook",
    "method": "POST"
  },
  "cronExpression": "0 9 * * 1-5",
  "timezone": "UTC",
  "jobPriority": 5
}`}</pre>
              </div>
            </section>

            <section className="doc-section">
              <h2>API Scopes</h2>
              <div className="doc-content">
                <p>API keys are created with specific scopes that determine what operations they can perform:</p>
                <ul className="doc-list">
                  <li><code>jobs:read</code> - List and view jobs</li>
                  <li><code>jobs:write</code> - Create jobs</li>
                  <li><code>jobs:cancel</code> - Cancel jobs</li>
                  <li><code>jobs:retry</code> - Retry failed jobs</li>
                  <li><code>schedules:read</code> - List and view schedules</li>
                  <li><code>schedules:write</code> - Create and update schedules</li>
                  <li><code>webhooks:read</code> - List webhook endpoints</li>
                  <li><code>webhooks:write</code> - Create webhook endpoints</li>
                </ul>
              </div>
            </section>
          </div>
        )}
      </main>
    </MarketingShell>
  )
}
