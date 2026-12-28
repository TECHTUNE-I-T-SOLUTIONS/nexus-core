import Link from "next/link"
import { ArrowRight, Code2, LockKeyhole, BookOpen, Rocket, Terminal, Zap, FileText, Database, Settings, AlertCircle } from "lucide-react"
import { MarketingShell } from "@/components/public-site"

const docSections = [
  {
    category: "Getting Started",
    icon: Rocket,
    docs: [
      { title: "Quick Start", description: "Get up and running in 5 minutes with our quick start guide.", link: "#quick-start" },
      { title: "Authentication", description: "Learn how to authenticate with API keys and set up secure access.", link: "#authentication" },
      { title: "Your First Job", description: "Submit your first background job and monitor its execution.", link: "#first-job" },
    ]
  },
  {
    category: "Core Concepts",
    icon: BookOpen,
    docs: [
      { title: "Job Lifecycle", description: "Understand the complete lifecycle of a job from enqueue to completion.", link: "#job-lifecycle" },
      { title: "Scheduling", description: "Master cron expressions, delayed execution, and recurring jobs.", link: "#scheduling" },
      { title: "Retry Policies", description: "Configure retry strategies with backoff and jitter.", link: "#retry-policies" },
    ]
  },
  {
    category: "API Reference",
    icon: Code2,
    docs: [
      { title: "Jobs API", description: "Create, list, cancel, and retry jobs via REST API.", link: "#jobs-api" },
      { title: "Schedules API", description: "Manage recurring job schedules.", link: "#schedules-api" },
      { title: "Webhooks API", description: "Configure webhook endpoints and view delivery history.", link: "#webhooks-api" },
    ]
  },
  {
    category: "Guides",
    icon: FileText,
    docs: [
      { title: "Error Handling", description: "Best practices for handling job failures and errors.", link: "#error-handling" },
      { title: "Rate Limiting", description: "Work within API rate limits effectively.", link: "#rate-limiting" },
      { title: "Security Best Practices", description: "Secure your API keys and webhook endpoints.", link: "#security" },
    ]
  },
  {
    category: "Infrastructure",
    icon: Database,
    docs: [
      { title: "Database Schema", description: "Understand the PostgreSQL schema and relationships.", link: "#database" },
      { title: "Worker Configuration", description: "Configure and scale your worker instances.", link: "#workers" },
      { title: "Monitoring", description: "Set up monitoring and alerting for your jobs.", link: "#monitoring" },
    ]
  },
  {
    category: "Reference",
    icon: Settings,
    docs: [
      { title: "Configuration", description: "All configuration options and environment variables.", link: "#configuration" },
      { title: "Error Codes", description: "Reference for all error codes and their meanings.", link: "#error-codes" },
      { title: "API Changelog", description: "Track changes and updates to the API.", link: "#changelog" },
    ]
  },
]

export default function DocsPage() {
  return <MarketingShell><main className="inner-page docs-page">
    <div className="inner-hero">
      <span className="eyebrow">Developer documentation</span>
      <h1>Build reliable background workflows</h1>
      <p>Comprehensive guides, API references, and best practices for integrating NEXUS CORE into your application.</p>
    </div>
    
    <div className="docs-quickstart">
      <div className="quickstart-content">
        <Terminal className="quickstart-icon" />
        <div>
          <h2>Quick Start</h2>
          <p>Get started in minutes with our step-by-step guide.</p>
        </div>
        <Link href="#quick-start" className="button button-primary">Start here <ArrowRight /></Link>
      </div>
    </div>

    <div className="docs-grid">
      {docSections.map((section, index) => (
        <section key={index} className="doc-category">
          <div className="doc-category-header">
            <section.icon className="doc-category-icon" />
            <h2>{section.category}</h2>
          </div>
          <div className="doc-category-items">
            {section.docs.map((doc, docIndex) => (
              <Link key={docIndex} href={doc.link} className="doc-item">
                <h3>{doc.title}</h3>
                <p>{doc.description}</p>
                <ArrowRight className="doc-item-arrow" />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>

    <div className="docs-resources">
      <div className="docs-resources-grid">
        <article className="resource-card">
          <Zap className="resource-icon" />
          <h3>API Examples</h3>
          <p>Ready-to-use code examples in multiple languages for common operations.</p>
          <Link href="#examples">View examples <ArrowRight /></Link>
        </article>
        <article className="resource-card">
          <AlertCircle className="resource-icon" />
          <h3>Troubleshooting</h3>
          <p>Common issues and solutions for debugging job processing problems.</p>
          <Link href="#troubleshooting">Get help <ArrowRight /></Link>
        </article>
        <article className="resource-card">
          <LockKeyhole className="resource-icon" />
          <h3>Security Guide</h3>
          <p>Security best practices for production deployments.</p>
          <Link href="/security">Read security docs <ArrowRight /></Link>
        </article>
      </div>
    </div>

    <div className="docs-callout">
      <strong>Need help?</strong>
      <span>Check our GitHub discussions or contact support at support@techtune.com for assistance.</span>
    </div>
  </main></MarketingShell>
}
