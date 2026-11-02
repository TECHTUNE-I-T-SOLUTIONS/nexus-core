"use client"

import { X } from "lucide-react"
import { cn } from "@/lib/utils"

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: "danger" | "warning" | "default"
}

export function ConfirmDialog({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "default"
}: ConfirmDialogProps) {
  if (!isOpen) return null

  const variantClasses = {
    danger: "bg-[var(--danger)] hover:bg-red-600 text-white",
    warning: "bg-[var(--warning)] hover:bg-yellow-600 text-white",
    default: "bg-[var(--primary)] hover:bg-blue-600 text-white"
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-[#0e151d] border border-[var(--border)] rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex items-start justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="p-1 text-[var(--muted-foreground)] hover:text-white">
            <X className="size-5" />
          </button>
        </div>
        <p className="text-sm text-[var(--muted-foreground)] mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-[var(--muted-foreground)] hover:text-white">
            {cancelText}
          </button>
          <button 
            onClick={() => { onConfirm(); onClose() }}
            className={cn("px-4 py-2 text-sm rounded-lg", variantClasses[variant])}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
