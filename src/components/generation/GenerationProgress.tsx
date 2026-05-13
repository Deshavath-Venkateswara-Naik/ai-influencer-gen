"use client"

import { useEffect, useState } from "react"
import { LoadingDots } from "@/components/shared/LoadingDots"

const STATUS_MESSAGES = [
  "Analyzing scene description...",
  "Generating with Imagen 4...",
  "Rendering scene environment...",
  "Applying lighting and shadows...",
  "Finalizing details...",
]

interface GenerationProgressProps {
  isGenerating: boolean
}

export function GenerationProgress({ isGenerating }: GenerationProgressProps) {
  const [messageIndex, setMessageIndex] = useState(0)

  useEffect(() => {
    if (!isGenerating) {
      setMessageIndex(0)
      return
    }

    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % STATUS_MESSAGES.length)
    }, 3000)

    return () => clearInterval(interval)
  }, [isGenerating])

  if (!isGenerating) return null

  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4" role="status" aria-live="polite">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
        <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
      <div className="text-center">
        <p className="font-medium">{STATUS_MESSAGES[messageIndex]}</p>
        <p className="text-sm text-muted-foreground mt-1">
          This usually takes 15–45 seconds <LoadingDots />
        </p>
      </div>
    </div>
  )
}
