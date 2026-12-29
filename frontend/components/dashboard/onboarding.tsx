"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { Building2, Sparkles, CheckCircle2, Loader2 } from "lucide-react"

export function OnboardingAnimation({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0)
  const [visible, setVisible] = useState(true)

  const steps = [
    { icon: Building2, title: "Welcome to NEXUS CORE", description: "Your reliable job processing platform" },
    { icon: Sparkles, title: "Create Your Workspace", description: "Set up your first workspace to get started" },
    { icon: CheckCircle2, title: "Ready to Go", description: "Your workspace is configured" },
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setStep(current => {
        if (current < steps.length - 1) {
          return current + 1
        }
        clearInterval(interval)
        setTimeout(() => {
          setVisible(false)
          onComplete()
        }, 500)
        return current
      })
    }, 2000)

    return () => clearInterval(interval)
  }, [onComplete])

  if (!visible) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--background)]">
      <div className="text-center">
        <div className="mb-8 flex justify-center gap-4">
          {steps.map((s, index) => (
            <div
              key={index}
              className={`flex size-20 items-center justify-center rounded-2xl border-2 transition-all duration-500 ${
                index === step
                  ? "border-[var(--primary)] bg-[var(--primary)]/10 scale-110"
                  : index < step
                  ? "border-[var(--success)] bg-[var(--success)]/10 opacity-50"
                  : "border-[var(--border)] opacity-30"
              }`}
            >
              <s.icon className={`size-8 ${index === step ? "text-[var(--primary)]" : index < step ? "text-[var(--success)]" : "text-[var(--muted-foreground)]"}`} />
            </div>
          ))}
        </div>
        <div className="min-h-[80px]">
          {steps.map((s, index) => (
            <div
              key={index}
              className={`transition-all duration-500 ${
                index === step ? "opacity-100 translate-y-0" : "absolute opacity-0 translate-y-4"
              }`}
            >
              <h2 className="font-display text-2xl font-semibold text-[var(--foreground)]">{s.title}</h2>
              <p className="mt-2 text-[var(--muted-foreground)]">{s.description}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-center gap-2">
          {steps.map((_, index) => (
            <div
              key={index}
              className={`h-1 w-8 rounded-full transition-all duration-500 ${
                index === step ? "bg-[var(--primary)]" : index < step ? "bg-[var(--success)]" : "bg-[var(--border)]"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export function AppLoader() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--background)]">
      <div className="text-center">
        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="size-24 rounded-full border-4 border-[var(--primary)]/20 animate-spin" />
          </div>
          <div className="relative size-24 overflow-hidden rounded-full">
            <Image 
              src="/logo.png" 
              alt="NEXUS CORE" 
              width={96} 
              height={96}
              className="size-full object-contain"
            />
          </div>
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
            <Loader2 className="size-6 text-[var(--primary)] animate-spin" />
          </div>
        </div>
        <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">NEXUS CORE</h2>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Loading your workspace...</p>
      </div>
    </div>
  )
}
