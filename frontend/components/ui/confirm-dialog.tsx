"use client"

import { useState } from "react"
import { AlertTriangle } from "lucide-react"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: "danger" | "warning" | "default"
}

export function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", cancelText = "Cancel", variant = "default" }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try { await onConfirm(); onClose() } finally { setBusy(false) }
  }
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm"
      footer={<>
        <Button variant="ghost" onClick={onClose} disabled={busy}>{cancelText}</Button>
        <Button variant={variant === "danger" ? "danger" : "primary"} onClick={run} disabled={busy}>{busy ? "Working…" : confirmText}</Button>
      </>}>
      <div className="flex gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--warning)]/10 text-[var(--warning)]"><AlertTriangle className="size-5" /></div>
        <p className="text-sm leading-6 text-[var(--muted-foreground)]">{message}</p>
      </div>
    </Modal>
  )
}
