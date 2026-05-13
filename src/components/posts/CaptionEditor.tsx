"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { generateCaption, updateCaption } from "@/actions/post.actions"
import { LoadingDots } from "@/components/shared/LoadingDots"
import { Wand2, Save } from "lucide-react"

interface CaptionEditorProps {
  postId: string
  initialCaption?: string | null
}

export function CaptionEditor({ postId, initialCaption }: CaptionEditorProps) {
  const [caption, setCaption] = useState(initialCaption ?? "")
  const [customInstruction, setCustomInstruction] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const result = await generateCaption({
        postId,
        customInstruction: customInstruction || undefined,
      })
      if (!result.success) {
        toast.error(result.error)
        return
      }
      setCaption(result.data.caption)
      toast.success("Caption generated!")
    } catch {
      toast.error("Failed to generate caption")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const result = await updateCaption(postId, caption)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success("Caption saved!")
    } catch {
      toast.error("Failed to save caption")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="custom-instruction">Custom instruction (optional)</Label>
        <Input
          id="custom-instruction"
          placeholder="e.g. Make it more playful, add a travel vibe..."
          value={customInstruction}
          onChange={(e) => setCustomInstruction(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="caption">Caption</Label>
          <span className={`text-xs ${caption.length > 2000 ? "text-destructive" : "text-muted-foreground"}`}>
            {caption.length}/2200
          </span>
        </div>
        <Textarea
          id="caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Write or generate a caption..."
          className="min-h-[160px] resize-none"
          maxLength={2200}
        />
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={handleGenerate}
          disabled={isGenerating}
          className="flex-1"
        >
          <Wand2 className="h-4 w-4" />
          {isGenerating ? (
            <>AI Writing <LoadingDots /></>
          ) : (
            "Generate with AI"
          )}
        </Button>
        <Button
          onClick={handleSave}
          disabled={isSaving || !caption}
          className="flex-1"
        >
          <Save className="h-4 w-4" />
          {isSaving ? "Saving..." : "Save Caption"}
        </Button>
      </div>
    </div>
  )
}
