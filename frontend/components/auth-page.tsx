"use client"

import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Shield, Zap, CheckCircle2, Mail, User, Sparkles, ArrowRight } from "lucide-react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { loginUser, registerUser, requestPasswordReset } from "@/app/actions/auth"
import toast from "react-hot-toast"
import { ThemeToggle } from "@/components/theme-toggle"

export function AuthPage({ mode }: { mode: "login" | "signup" | "forgot" }) {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  
  const copy = mode === "login" 
    ? { 
        title: "Welcome back", 
        subtitle: "Sign in to access your NEXUS CORE workspace and manage your background jobs.", 
        action: "Sign in to your account", 
        footer: "Don't have an account?", 
        link: "Create a free account", 
        href: "/signup",
        features: [
          { icon: Zap, title: "Job Processing", desc: "Manage and monitor all your background jobs" },
          { icon: Shield, title: "Secure Access", desc: "Enterprise-grade authentication" },
          { icon: CheckCircle2, title: "Real-time Monitoring", desc: "Track job execution in real-time" }
        ]
      } 
    : mode === "signup" 
    ? { 
        title: "Create your account", 
        subtitle: "Start building reliable background workflows with NEXUS CORE. Get started in seconds.", 
        action: "Create your free account", 
        footer: "Already have an account?", 
        link: "Sign in instead", 
        href: "/login",
        features: [
          { icon: Zap, title: "Free to Start", desc: "No credit card required" },
          { icon: Shield, title: "Secure by Default", desc: "End-to-end encryption" },
          { icon: CheckCircle2, title: "Scale with Ease", desc: "Handle millions of jobs" }
        ]
      } 
    : { 
        title: "Reset your password", 
        subtitle: "Enter your email address and we'll send you a link to reset your password.", 
        action: "Send reset link", 
        footer: "Remembered your password?", 
        link: "Back to sign in", 
        href: "/login",
        features: [
          { icon: Mail, title: "Quick Recovery", desc: "Password reset in your inbox" },
          { icon: Shield, title: "Secure Process", desc: "Secure reset link" },
          { icon: CheckCircle2, title: "24/7 Support", desc: "Help when you need it" }
        ]
      }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    
    try {
      if (mode === "signup") {
        const result = await registerUser({
          email: formData.get("email") as string,
          password: formData.get("password") as string,
          fullName: formData.get("fullName") as string,
        })
        if (!result.success) {
          toast.error(result.error || "Registration failed")
        } else {
          toast.success("Account created successfully! Please sign in.")
          setTimeout(() => router.push("/login"), 2000)
        }
      } else if (mode === "login") {
        const result = await loginUser({
          email: formData.get("email") as string,
          password: formData.get("password") as string,
        })
        if (!result.success) {
          toast.error(result.error || "Login failed")
        } else {
          toast.success("Welcome back!")
          router.push("/dashboard")
        }
      } else if (mode === "forgot") {
        const result = await requestPasswordReset({
          email: formData.get("email") as string,
        })
        if (!result.success) {
          toast.error(result.error || "Failed to request password reset")
        } else {
          toast.success("If an account exists with this email, you'll receive a password reset link shortly.")
        }
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-aside">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <Image src="/logo.png" alt="NEXUS CORE" width={36} height={36} />
          </span>
          <span><strong>NEXUS</strong><small>CORE</small></span>
        </Link>
        <div>
          <span className="eyebrow">Enterprise-grade job processing</span>
          <h1>Build reliable background workflows.</h1>
          <p>Process millions of jobs with confidence. Secure, scalable, and observable.</p>
        </div>
        <div className="auth-features">
          {copy.features.map((feature, index) => (
            <div key={index} className="auth-feature">
              <feature.icon className="auth-feature-icon" />
              <div>
                <strong>{feature.title}</strong>
                <span>{feature.desc}</span>
              </div>
            </div>
          ))}
        </div>
        <Link href="/" className="back-link"><ArrowLeft /> Back to website</Link>
      </div>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="flex justify-end mb-4">
            <ThemeToggle />
          </div>
          <div className="auth-card-heading">
            <div className="auth-icon">
              {mode === "signup" ? <Sparkles /> : mode === "forgot" ? <Mail /> : <LockKeyhole />}
            </div>
            <h2>{copy.title}</h2>
            <p>{copy.subtitle}</p>
          </div>
          <form onSubmit={handleSubmit}>
            {mode === "signup" && (
              <label>
                <span>Full name</span>
                <div className="input-wrapper">
                  <User className="input-icon" />
                  <input type="text" name="fullName" placeholder="John Doe" required autoFocus />
                </div>
              </label>
            )}
            <label>
              <span>Email address</span>
              <div className="input-wrapper">
                <Mail className="input-icon" />
                <input 
                  type="email" 
                  name="email" 
                  placeholder="you@company.com" 
                  required 
                  autoFocus={mode !== "signup"}
                />
              </div>
            </label>
            {mode !== "forgot" && (
              <label>
                <span>Password</span>
                <div className="password-field">
                  <LockKeyhole className="input-icon" />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    name="password" 
                    placeholder="••••••••" 
                    minLength={8} 
                    required 
                  />
                  <button 
                    type="button" 
                    aria-label={showPassword ? "Hide password" : "Show password"} 
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
            )}
            {mode === "signup" && (
              <label className="checkbox-row">
                <input type="checkbox" required /> 
                <span>I agree to the <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>. I understand that workspace access is governed by backend authorization.</span>
              </label>
            )}
            <button className="button button-primary auth-submit" type="submit" disabled={loading}>
              {loading ? "Processing..." : copy.action} <ArrowRight className="button-icon" />
            </button>
          </form>
          <p className="auth-footer">{copy.footer} <Link href={copy.href}>{copy.link}</Link></p>
          {mode === "login" && (
            <p className="auth-legal"><Link href="/forgot-password">Forgot password?</Link></p>
          )}
        </div>
      </section>
    </main>
  )
}
