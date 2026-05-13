"use client"

import { cn } from "@/lib/utils"

const PLATFORMS = [
  { value: "instagram_feed", label: "Instagram Feed", icon: "📸" },
  { value: "reels_tiktok",   label: "Reels / TikTok", icon: "🎬" },
  { value: "twitter",        label: "Twitter / X",    icon: "🐦" },
]

interface PlatformSelectorProps {
  value: string[]
  onChange: (platforms: string[]) => void
  error?: string
}

export function PlatformSelector({ value, onChange, error }: PlatformSelectorProps) {
  const toggle = (platform: string) => {
    if (value.includes(platform)) {
      onChange(value.filter((p) => p !== platform))
    } else {
      onChange([...value, platform])
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map((p) => {
          const isSelected = value.includes(p.value)
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => toggle(p.value)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                isSelected
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background border-input hover:bg-accent"
              )}
              aria-pressed={isSelected}
            >
              <span>{p.icon}</span>
              {p.label}
            </button>
          )
        })}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
