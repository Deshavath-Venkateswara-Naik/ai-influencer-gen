"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { toast } from "sonner"
import { generateCaption } from "@/actions/post.actions"
import { animatePost } from "@/actions/generation.actions"
import { LoadingDots } from "@/components/shared/LoadingDots"
import { Wand2, Video, ExternalLink } from "lucide-react"

interface ResultGalleryProps {
  post: { id: string; media_url: string }
  influencerId: string
}

export function ResultGallery({ post, influencerId }: ResultGalleryProps) {
  const [caption, setCaption] = useState<string | null>(null)
  const [isGeneratingCaption, setIsGeneratingCaption] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)

  const handleGenerateCaption = async () => {
    setIsGeneratingCaption(true)
    try {
      const result = await generateCaption({ postId: post.id })
      if (!result.success) {
        toast.error(result.error)
        return
      }
      setCaption(result.data.caption)
      toast.success("Caption generated!")
    } catch {
      toast.error("Failed to generate caption")
    } finally {
      setIsGeneratingCaption(false)
    }
  }

  const handleAnimate = async () => {
    setIsAnimating(true)
    try {
      const result = await animatePost(post.id)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success("Video created! Check your posts.")
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to animate post'
      toast.error(message)
    } finally {
      setIsAnimating(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
          <Image
            src={post.media_url}
            alt="Generated scene"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
          />
        </div>

        {caption && (
          <div className="rounded-lg bg-muted p-3">
            <p className="text-sm whitespace-pre-wrap">{caption}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleGenerateCaption}
            disabled={isGeneratingCaption}
          >
            <Wand2 className="h-3.5 w-3.5" />
            {isGeneratingCaption ? (
              <>Generating <LoadingDots /></>
            ) : (
              caption ? "Regenerate Caption" : "Generate Caption"
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleAnimate}
            disabled={isAnimating}
          >
            <Video className="h-3.5 w-3.5" />
            {isAnimating ? (
              <>Generating video (30-90s) <LoadingDots /></>
            ) : (
              "Animate to Video"
            )}
          </Button>

          <Button asChild size="sm">
            <Link href={`/posts/${post.id}`}>
              <ExternalLink className="h-3.5 w-3.5" />
              Edit & Publish
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
