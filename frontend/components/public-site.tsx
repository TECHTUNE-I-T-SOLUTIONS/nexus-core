import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Check, Clock3, Code2, LockKeyhole, RotateCcw, Webhook, Zap, Shield, Users, BarChart3, Rocket, TrendingUp, Play, CheckCircle2, Star } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

const features = [
  [Zap, "Durable job processing", "Persist work in PostgreSQL, then let workers execute and recover it without coupling your request path to execution."],
  [Clock3, "Delayed and recurring work", "Schedule one-off or recurring jobs with explicit timing and inspectable lifecycle state."],
  [RotateCcw, "Retries with backoff", "Keep retry policy close to the job definition and make failures visible instead of silently dropping work."],
  [Webhook, "Webhook delivery", "Deliver lifecycle events to your systems with delivery history and backend-owned signing controls."],
]

const benefits = [
  { icon: Shield, title: "Enterprise-Grade Security", description: "Multi-tenant isolation, API key authentication, and secure webhook signing keep your data protected." },
  { icon: BarChart3, title: "Full Observability", description: "Track every job execution, monitor system health, and get insights into your workflow performance." },
  { icon: Users, title: "Developer Friendly", description: "Clean REST APIs, comprehensive documentation, and SDKs that integrate seamlessly with your stack." },
  { icon: TrendingUp, title: "Built to Scale", description: "Horizontal scaling without architectural rewrites. Handle millions of jobs with confidence." },
]

const useCases = [
  { title: "Email & Notifications", description: "Queue and deliver transactional emails, push notifications, and SMS with built-in retries." },
  { title: "Data Processing", description: "Process large datasets, generate reports, and perform ETL operations reliably." },
  { title: "Payment Processing", description: "Handle webhooks, reconcile transactions, and manage payment workflows securely." },
  { title: "API Integrations", description: "Sync data with third-party services, handle rate limits, and manage API calls gracefully." },
]

const testimonials = [
  { name: "Sarah Chen", role: "CTO, TechFlow", content: "NEXUS CORE transformed our background job processing. We went from 15% failure rate to 99.9% reliability in weeks.", rating: 5 },
  { name: "Marcus Johnson", role: "Lead Engineer, DataSync", content: "The observability features are incredible. We can now debug issues in minutes instead of hours.", rating: 5 },
  { name: "Emily Rodriguez", role: "VP Engineering, CloudScale", content: "Scaling from 10K to 10M jobs per day was seamless. The architecture just works.", rating: 5 },
]

const stats = [
  { value: "10M+", label: "Jobs processed daily" },
  { value: "99.9%", label: "Uptime SLA" },
  { value: "50ms", label: "Average latency" },
  { value: "500+", label: "Happy developers" },
]

export function SiteHeader() {
  return <header className="site-header"><Link href="/" className="brand"><span className="brand-mark"><Image src="/logo.png" alt="NEXUS CORE" width={36} height={36} /></span><span><strong>NEXUS</strong><small>CORE</small></span></Link><nav className="site-nav"><Link href="/features">Features</Link><Link href="/use-cases">Use cases</Link><Link href="/docs">Docs</Link></nav><div className="header-actions"><ThemeToggle /><Link href="/login" className="header-link">Sign in</Link><Link href="/signup" className="button button-primary button-small">Get started <ArrowRight /></Link></div></header>
}

export function SiteFooter() { return <footer className="site-footer"><div className="brand"><span className="brand-mark"><Image src="/logo.png" alt="NEXUS CORE" width={36} height={36} /></span><span><strong>NEXUS</strong><small>CORE</small></span></div><p>Reliable execution infrastructure for modern applications.</p><div className="footer-links"><Link href="/features">Platform</Link><Link href="/docs">Documentation</Link><Link href="/security">Security</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/acceptable-use">Acceptable use</Link></div></footer> }

export function MarketingShell({ children }: { children: React.ReactNode }) { return <div className="marketing-shell"><SiteHeader />{children}<SiteFooter /></div> }

export function LandingPage() {
  return <MarketingShell><main>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="status-dot" /> Production-Grade Job Processing</div><h1>Build reliable background workflows without the operational burden.</h1><p className="hero-lede">NEXUS CORE provides durable job execution, intelligent scheduling, automatic retries, and complete observability. Focus on your product while we handle the reliability.</p><div className="hero-actions"><Link href="/signup" className="button button-primary">Start free trial <ArrowRight /></Link><Link href="/docs" className="button button-secondary"><Play /> See it in action</Link></div><div className="hero-note"><CheckCircle2 /> No credit card required • 14-day free trial</div></div><ProductPreview /></section>
    
    <section className="stats-section"><div className="stats-grid">{stats.map((stat, index) => <div className="stat-card" key={index}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}</div></section>
    
    <section id="features" className="section"><div className="section-heading"><div><span className="eyebrow">Why choose NEXUS CORE</span><h2>Everything you need for reliable job processing</h2></div><p>Designed for teams who prioritize reliability, scalability, and developer experience.</p></div><div className="feature-grid">{features.map(([Icon, title, copy]) => <article className="feature-card" key={title as string}><Icon className="feature-icon" /><h3>{title as string}</h3><p>{copy as string}</p></article>)}</div></section>
    
    <section className="section benefits-section"><div className="section-heading"><div><span className="eyebrow">Enterprise benefits</span><h2>Built for production workloads</h2></div><p>Security, observability, and scalability baked into every feature.</p></div><div className="benefits-grid">{benefits.map((benefit, index) => <article className="benefit-card" key={index}><benefit.icon className="benefit-icon" /><h3>{benefit.title}</h3><p>{benefit.description}</p></article>)}</div></section>
    
    <section className="section use-cases-section"><div className="section-heading"><div><span className="eyebrow">Real-world applications</span><h2>How teams use NEXUS CORE</h2></div><p>From startups to enterprises, teams trust us with their critical workflows.</p></div><div className="use-cases-grid">{useCases.map((useCase, index) => <article className="use-case-card" key={index}><h3>{useCase.title}</h3><p>{useCase.description}</p></article>)}</div></section>
    
    <section className="section lifecycle-section"><div className="section-heading"><div><span className="eyebrow">Transparent job lifecycle</span><h2>Every step is visible and controllable</h2></div><p>Keep operations simple while maintaining the visibility you need when things go wrong.</p></div><div className="lifecycle">{[["01", "Enqueue", "Accept a typed job request and persist its intent immediately."], ["02", "Execute", "Workers claim eligible work safely with row-level locking."], ["03", "Recover", "Retry with configurable policy or move to dead-letter queue."], ["04", "Deliver", "Publish lifecycle events to configured webhook endpoints."]].map(([number, title, copy]) => <div className="lifecycle-step" key={number}><span>{number}</span><div><h3>{title}</h3><p>{copy}</p></div></div>)}</div></section>
    
    <section className="section testimonials-section"><div className="section-heading"><div><span className="eyebrow">Trusted by developers</span><h2>What our users say</h2></div><p>Join hundreds of teams who've transformed their job processing.</p></div><div className="testimonials-grid">{testimonials.map((testimonial, index) => <article className="testimonial-card" key={index}><div className="testimonial-rating">{Array(testimonial.rating).fill(0).map((_, i) => <Star key={i} className="star-filled" />)}</div><p>"{testimonial.content}"</p><div className="testimonial-author"><strong>{testimonial.name}</strong><span>{testimonial.role}</span></div></article>)}</div></section>
    
    <section className="cta-band"><div><span className="eyebrow">Ready to get started?</span><h2>Make your background work dependable today.</h2><p>Start your free trial and experience reliable job processing in minutes.</p></div><div className="cta-actions"><Link href="/signup" className="button button-primary">Start free trial <ArrowRight /></Link><Link href="/docs" className="button button-secondary">Read documentation <Code2 /></Link></div></section>
  </main></MarketingShell>
}

function ProductPreview() { return <div className="product-preview"><div className="preview-top"><span className="traffic"><i /><i /><i /></span><span className="mono">NEXUS CORE / execution model</span><span className="preview-live"><span className="status-dot" /> Built for recovery</span></div><div className="preview-workflow"><div className="workflow-header"><span className="mono muted">THE WORKFLOW</span><span className="workflow-caption">From intent to outcome</span></div>{[["01", "Persist", "Capture work before the request ends."], ["02", "Execute", "Workers claim eligible jobs safely."], ["03", "Recover", "Retries preserve progress through failure."], ["04", "Deliver", "Lifecycle events keep systems in sync."]].map(([number, title, copy], index) => <div className="workflow-row" key={number}><span className="workflow-number">{number}</span><div className="workflow-node"><span className={index === 0 ? "workflow-dot active" : "workflow-dot"} /><div><strong>{title}</strong><p>{copy}</p></div></div>{index < 3 && <span className="workflow-connector" />}</div>)}</div></div> }

export function CapabilityPage({ title, intro, items }: { title: string; intro: string; items: { title: string; copy: string }[] }) { return <MarketingShell><main className="inner-page"><div className="inner-hero"><span className="eyebrow">NEXUS CORE platform</span><h1>{title}</h1><p>{intro}</p></div><div className="capability-list">{items.map((item, index) => <article key={item.title}><span className="list-number">0{index + 1}</span><div><h2>{item.title}</h2><p>{item.copy}</p></div><Check /></article>)}</div></main></MarketingShell> }
