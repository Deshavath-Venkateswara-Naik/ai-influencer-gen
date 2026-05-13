"use client"

import { useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface IdentityAnchorPickerProps {
  portraits: string[]
  selectedUrl: string | null
  onSelect: (url: string) => void
  isLoading?: boolean
}

export function IdentityAnchorPicker({
  portraits,
  selectedUrl,
  onSelect,
  isLoading = false,
}: IdentityAnchorPickerProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="aspect-square rounded-xl" />
        ))}
      </div>
    )
  }

  if (portraits.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        Generate portraits to see them here
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Select the portrait that best represents your influencer. This becomes the identity anchor — all future scenes will match this face.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {portraits.map((url, index) => {
          const isSelected = url === selectedUrl
          return (
            <button
              key={url}
              type="button"
              onClick={() => onSelect(url)}
              className={cn(
                "relative aspect-square rounded-xl overflow-hidden border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary ring-2 ring-primary ring-offset-2"
                  : "border-transparent hover:border-muted-foreground/50"
              )}
              aria-label={`Portrait option ${index + 1}${isSelected ? " (selected)" : ""}`}
              aria-pressed={isSelected}
            >
              <Image
                src={url}
                alt={`Portrait option ${index + 1}`}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 50vw, 25vw"
              />
              {isSelected && (
                <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                  <div className="bg-primary rounded-full p-1">
                    <Check className="h-4 w-4 text-primary-foreground" />
                  </div>
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
