"use client"

import { Badge } from "@/components/ui/badge"
import { PERSONALITY_TRAIT_OPTIONS } from "@/lib/validations/influencer.schema"
import { cn } from "@/lib/utils"

interface PersonalityTraitsInputProps {
  value: string[]
  onChange: (traits: string[]) => void
  error?: string
}

export function PersonalityTraitsInput({ value, onChange, error }: PersonalityTraitsInputProps) {
  const toggleTrait = (trait: string) => {
    if (value.includes(trait)) {
      onChange(value.filter((t) => t !== trait))
    } else if (value.length < 10) {
      onChange([...value, trait])
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {PERSONALITY_TRAIT_OPTIONS.map((trait) => {
          const isSelected = value.includes(trait)
          return (
            <button
              key={trait}
              type="button"
              onClick={() => toggleTrait(trait)}
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition-colors cursor-pointer",
                isSelected
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-foreground border-input hover:bg-accent"
              )}
              aria-pressed={isSelected}
            >
              {trait}
            </button>
          )
        })}
      </div>
      {value.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {value.length}/10 traits selected
        </p>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
