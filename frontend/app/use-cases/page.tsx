import { MarketingShell } from "@/components/public-site"
import { Mail, FileText, BarChart3, RefreshCw, Webhook, Zap, Shield, Users, CheckCircle2 } from "lucide-react"

const useCases = [
  {
    title: "Email & Notification Systems",
    icon: Mail,
    description: "Queue and deliver transactional emails, push notifications, SMS, and in-app messages with built-in retries and delivery tracking.",
    benefits: ["Automatic retry on delivery failures", "Rate limiting to respect provider limits", "Delivery history for compliance", "Template-based job types"],
    example: "Send welcome emails, password resets, and marketing campaigns without slowing down user interactions."
  },
  {
    title: "Document & File Processing",
    icon: FileText,
    description: "Parse, transform, and enrich documents asynchronously. Handle PDFs, images, spreadsheets, and custom file formats reliably.",
    benefits: ["Retry on transient failures", "Progress tracking for long operations", "Parallel processing capability", "Error preservation for debugging"],
    example: "Process uploaded invoices, generate reports from raw data, or transcribe audio files."
  },
  {
    title: "Scheduled Reports & Analytics",
    icon: BarChart3,
    description: "Generate recurring reports, compute analytics, and deliver insights on cron schedules with timezone awareness.",
    benefits: ["Cron expression support", "Timezone-aware scheduling", "Automatic job generation", "Webhook notifications on completion"],
    example: "Daily sales reports, weekly analytics summaries, or monthly compliance audits."
  },
  {
    title: "Data Synchronization",
    icon: RefreshCw,
    description: "Sync data between systems, handle API rate limits, and manage third-party integrations gracefully with retry logic.",
    benefits: ["Rate limit handling", "Incremental sync support", "Conflict resolution patterns", "Audit trail for all changes"],
    example: "Sync CRM data, update inventory systems, or mirror data to data warehouses."
  },
  {
    title: "Payment & Billing Workflows",
    icon: Shield,
    description: "Handle payment webhooks, reconcile transactions, manage subscriptions, and process refunds with reliability guarantees.",
    benefits: ["Idempotent processing", "Webhook signature verification", "Dead letter queue for failures", "Complete audit trail"],
    example: "Process Stripe webhooks, manage subscription renewals, or handle payment disputes."
  },
  {
    title: "API Integration Pipelines",
    icon: Webhook,
    description: "Chain multiple API calls, transform data between services, and handle external dependencies with fault tolerance.",
    benefits: ["Sequential job chaining", "Error handling per step", "Retry at any stage", "Progress visibility"],
    example: "Fetch user data, enrich with external APIs, and update multiple systems atomically."
  },
]

export default function UseCasesPage() {
  return <MarketingShell><main className="inner-page use-cases-page">
    <div className="inner-hero">
      <span className="eyebrow">Real-world applications</span>
      <h1>How teams use NEXUS CORE</h1>
      <p>From startups to enterprises, teams trust NEXUS CORE to power their critical background workflows.</p>
    </div>
    <div className="use-cases-list">
      {useCases.map((useCase, index) => (
        <article key={index} className="use-case-item">
          <div className="use-case-header">
            <useCase.icon className="use-case-icon" />
            <div>
              <h2>{useCase.title}</h2>
              <p>{useCase.description}</p>
            </div>
          </div>
          <div className="use-case-details">
            <div className="use-case-benefits">
              <strong>Key benefits:</strong>
              <ul>
                {useCase.benefits.map((benefit, bIndex) => (
                  <li key={bIndex}><CheckCircle2 /> {benefit}</li>
                ))}
              </ul>
            </div>
            <div className="use-case-example">
              <strong>Example use:</strong>
              <p>{useCase.example}</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  </main></MarketingShell>
}
