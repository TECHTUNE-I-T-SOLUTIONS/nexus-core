"use client"

import { Moon, Sun, Monitor, ChevronDown } from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"

export function ThemeToggle({ collapsed = false }: { collapsed?: boolean }) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] p-1">
        <div className="size-7" />
        <div className="size-7" />
        <div className="size-7" />
      </div>
    )
  }

  if (collapsed) {
    return (
      <div className="relative">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className="size-7"
          title="Theme"
        >
          {theme === "dark" && <Moon className="size-4" />}
          {theme === "light" && <Sun className="size-4" />}
          {theme === "system" && <Monitor className="size-4" />}
        </Button>
        {isOpen && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 flex flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] p-1 shadow-lg">
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation()
                setTheme("light")
                setIsOpen(false)
              }}
              className={`size-7 ${theme === "light" ? "bg-[var(--muted)]" : ""}`}
              title="Light mode"
            >
              <Sun className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation()
                setTheme("dark")
                setIsOpen(false)
              }}
              className={`size-7 ${theme === "dark" ? "bg-[var(--muted)]" : ""}`}
              title="Dark mode"
            >
              <Moon className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation()
                setTheme("system")
                setIsOpen(false)
              }}
              className={`size-7 ${theme === "system" ? "bg-[var(--muted)]" : ""}`}
              title="System theme"
            >
              <Monitor className="size-4" />
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] p-1">
      <Button
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.stopPropagation()
          setTheme("light")
        }}
        className={`size-7 ${theme === "light" ? "bg-[var(--muted)]" : ""}`}
        title="Light mode"
      >
        <Sun className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.stopPropagation()
          setTheme("dark")
        }}
        className={`size-7 ${theme === "dark" ? "bg-[var(--muted)]" : ""}`}
        title="Dark mode"
      >
        <Moon className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.stopPropagation()
          setTheme("system")
        }}
        className={`size-7 ${theme === "system" ? "bg-[var(--muted)]" : ""}`}
        title="System theme"
      >
        <Monitor className="size-4" />
      </Button>
    </div>
  )
}
