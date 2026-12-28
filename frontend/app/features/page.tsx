import { MarketingShell } from "@/components/public-site"
import { Zap, Clock3, RotateCcw, Webhook, Shield, BarChart3, Database, Timer, RefreshCw, Globe, Lock, Activity } from "lucide-react"

const featureCategories = [
  {
    category: "Job Processing",
    icon: Zap,
    features: [
      { title: "Durable Job Storage", description: "All jobs are persisted to PostgreSQL before execution, ensuring no work is lost even if workers fail.", icon: Database },
      { title: "Priority Queuing", description: "Configure job priority levels (0-10) to ensure critical work gets processed first.", icon: Activity },
      { title: "Job Cancellation", description: "Cancel jobs before or during execution with immediate effect across all workers.", icon: Timer },
    ]
  },
  {
    category: "Scheduling & Timing",
    icon: Clock3,
    features: [
      { title: "Cron Schedules", description: "Full cron expression support with IANA timezone awareness and DST handling.", icon: Globe },
      { title: "Delayed Execution", description: "Schedule jobs for specific future times with millisecond precision.", icon: Timer },
      { title: "Recurring Jobs", description: "Automatic schedule generation for recurring workloads with flexible timing.", icon: RefreshCw },
    ]
  },
  {
    category: "Reliability & Recovery",
    icon: RotateCcw,
    features: [
      { title: "Smart Retries", description: "Configurable retry policies with fixed delay, exponential backoff, and jitter.", icon: RefreshCw },
      { title: "Dead Letter Queue", description: "Jobs that exhaust retries are preserved for inspection and manual recovery.", icon: Database },
      { title: "Error Details", description: "Structured error information captured for every failed attempt.", icon: Activity },
    ]
  },
  {
    category: "Integrations",
    icon: Webhook,
    features: [
      { title: "Webhook Delivery", description: "Automatic delivery of lifecycle events to your configured endpoints.", icon: Globe },
      { title: "Request Signing", description: "HMAC-SHA256 signature verification for secure webhook callbacks.", icon: Lock },
      { title: "Delivery History", description: "Complete audit trail of all webhook delivery attempts.", icon: BarChart3 },
    ]
  },
  {
    category: "Security",
    icon: Shield,
    features: [
      { title: "Multi-Tenancy", description: "Complete data separation between tenants with API key scoping.", icon: Lock },
      { title: "API Key Auth", description: "Secure, hashed API keys with scoped permissions per tenant.", icon: Shield },
      { title: "Rate Limiting", description: "Configurable per-tenant rate limits to prevent abuse.", icon: Activity },
    ]
  },
]

export default function FeaturesPage() {
  return <MarketingShell><main className="inner-page features-page">
    <div className="inner-hero">
      <span className="eyebrow">Platform features</span>
      <h1>Everything you need for reliable job processing</h1>
      <p>From durable job storage to intelligent retries, NEXUS CORE provides the complete infrastructure for dependable background work.</p>
    </div>
    <div className="features-categories">
      {featureCategories.map((category, catIndex) => (
        <section key={catIndex} className="feature-category">
          <div className="category-header">
            <category.icon className="category-icon" />
            <h2>{category.category}</h2>
          </div>
          <div className="category-features">
            {category.features.map((feature, featIndex) => (
              <article key={featIndex} className="category-feature">
                <feature.icon className="feature-icon" />
                <div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  </main></MarketingShell>
}
