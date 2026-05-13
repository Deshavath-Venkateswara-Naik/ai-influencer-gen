"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { GenerationProgress } from "./GenerationProgress"
import { ResultGallery } from "./ResultGallery"
import { generateInfluencerScene } from "@/actions/generation.actions"
import { sceneGenerationSchema, SCENARIO_TEMPLATES } from "@/lib/validations/post.schema"
import type { SceneGenerationData } from "@/lib/validations/post.schema"
import { cn } from "@/lib/utils"
import { Sparkles } from "lucide-react"

type PlatformTarget = "instagram_feed" | "reels_tiktok" | "twitter"

const PLATFORM_OPTIONS: { value: PlatformTarget; label: string; icon: string }[] = [
  { value: "instagram_feed", label: "Instagram Feed", icon: "📸" },
  { value: "reels_tiktok",   label: "Reels / TikTok", icon: "🎬" },
  { value: "twitter",        label: "Twitter / X",    icon: "🐦" },
]

interface ScenarioBuilderProps {
  influencerId: string
}

export function ScenarioBuilder({ influencerId }: ScenarioBuilderProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedPost, setGeneratedPost] = useState<{ id: string; media_url: string } | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SceneGenerationData>({
    resolver: zodResolver(sceneGenerationSchema),
    defaultValues: {
      scenario: "",
      platformTarget: "instagram_feed",
    },
  })

  const scenario = watch("scenario")
  const platformTarget = watch("platformTarget")

  const onSubmit = async (data: SceneGenerationData) => {
    setIsGenerating(true)
    setGeneratedPost(null)

    try {
      const result = await generateInfluencerScene({
        influencerId,
        scenario: data.scenario,
        platformTarget: data.platformTarget,
      })

      if (!result.success) {
        toast.error(result.error)
        return
      }

      setGeneratedPost(result.data)
      toast.success("Scene generated successfully!")
    } catch {
      toast.error("Generation failed. Please try again.")
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Platform Selector */}
        <div className="space-y-2">
          <Label>Platform</Label>
          <div className="flex gap-2 flex-wrap">
            {PLATFORM_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setValue("platformTarget", opt.value)}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                  platformTarget === opt.value
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background border-input hover:bg-accent"
                )}
                aria-pressed={platformTarget === opt.value}
              >
                <span>{opt.icon}</span>
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Templates */}
        <div className="space-y-2">
          <Label>Quick templates</Label>
          <div className="flex flex-wrap gap-2">
            {SCENARIO_TEMPLATES.map((template) => (
              <button
                key={template}
                type="button"
                onClick={() => setValue("scenario", template)}
                className="rounded-full border border-input bg-background px-3 py-1 text-xs hover:bg-accent transition-colors"
              >
                {template}
              </button>
            ))}
          </div>
        </div>

        {/* Scenario Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="scenario">Scene description</Label>
            <span className={cn(
              "text-xs",
              scenario.length > 180 ? "text-destructive" : "text-muted-foreground"
            )}>
              {scenario.length}/200
            </span>
          </div>
          <Textarea
            id="scenario"
            placeholder="Describe the scene, outfit, location, and mood..."
            className="resize-none"
            rows={3}
            {...register("scenario")}
          />
          {errors.scenario && (
            <p className="text-xs text-destructive">{errors.scenario.message}</p>
          )}
        </div>

        <Button type="submit" disabled={isGenerating} className="w-full" size="lg">
          <Sparkles className="h-4 w-4" />
          {isGenerating ? "Generating..." : "Generate Scene"}
        </Button>
      </form>

      <GenerationProgress isGenerating={isGenerating} />

      {generatedPost && !isGenerating && (
        <ResultGallery post={generatedPost} influencerId={influencerId} />
      )}
    </div>
  )
}
