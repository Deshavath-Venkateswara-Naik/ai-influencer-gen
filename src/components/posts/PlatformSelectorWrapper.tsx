"use client"

import { useState } from "react"
import { toast } from "sonner"
import { PlatformSelector } from "./PlatformSelector"
import { createClient } from "@/lib/supabase/client"

interface PlatformSelectorWrapperProps {
  postId: string
  initialPlatforms: string[]
}

export function PlatformSelectorWrapper({ postId, initialPlatforms }: PlatformSelectorWrapperProps) {
  const [platforms, setPlatforms] = useState(initialPlatforms)
  const [isSaving, setIsSaving] = useState(false)

  const handleChange = async (newPlatforms: string[]) => {
    setPlatforms(newPlatforms)
    setIsSaving(true)
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from("posts")
        .update({ platform_targets: newPlatforms })
        .eq("id", postId)

      if (error) {
        toast.error("Failed to save platforms")
        setPlatforms(platforms) // revert
      }
    } catch {
      toast.error("Failed to save platforms")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-2">
      <PlatformSelector value={platforms} onChange={handleChange} />
      {isSaving && <p className="text-xs text-muted-foreground">Saving...</p>}
    </div>
  )
}
