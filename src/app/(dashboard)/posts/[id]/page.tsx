import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CaptionEditor } from "@/components/posts/CaptionEditor"
import { PlatformSelectorWrapper } from "@/components/posts/PlatformSelectorWrapper"
import { SchedulerPicker } from "@/components/posts/SchedulerPicker"
import { ArrowLeft } from "lucide-react"

interface PageProps {
  params: Promise<{ id: string }>
}

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "success" | "destructive" | "warning" | "outline"> = {
  draft:      "secondary",
  scheduled:  "warning",
  posted:     "success",
  failed:     "destructive",
}

export default async function PostEditorPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: post } = await supabase
    .from("posts")
    .select("*, influencers(*)")
    .eq("id", id)
    .eq("user_id", user!.id)
    .single()

  if (!post) notFound()

  const influencer = post.influencers as any

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/posts">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold truncate">Edit Post</h1>
            <Badge variant={STATUS_VARIANTS[post.status] ?? "secondary"}>
              {post.status}
            </Badge>
          </div>
          {influencer && (
            <p className="text-sm text-muted-foreground">
              by{" "}
              <Link href={`/influencers/${influencer.id}`} className="hover:underline">
                {influencer.name}
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* Media preview */}
      <div className="relative aspect-square rounded-xl overflow-hidden bg-muted max-w-sm mx-auto">
        <Image
          src={post.media_url}
          alt={post.caption?.slice(0, 50) ?? "Post image"}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 384px"
          priority
        />
      </div>

      {/* Caption editor */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Caption</CardTitle>
        </CardHeader>
        <CardContent>
          <CaptionEditor postId={post.id} initialCaption={post.caption} />
        </CardContent>
      </Card>

      {/* Platform selector — managed via CaptionEditor / SchedulerPicker client components */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Platforms</CardTitle>
        </CardHeader>
        <CardContent>
          <PlatformSelectorWrapper postId={post.id} initialPlatforms={post.platform_targets ?? []} />
        </CardContent>
      </Card>

      {/* Scheduler */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Publish</CardTitle>
        </CardHeader>
        <CardContent>
          <SchedulerPicker postId={post.id} currentStatus={post.status} />
        </CardContent>
      </Card>

      {/* Error display */}
      {post.status === "failed" && post.error_message && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4">
          <p className="text-sm font-medium text-destructive mb-1">Publishing failed</p>
          <p className="text-sm text-destructive/80">{post.error_message}</p>
        </div>
      )}
    </div>
  )
}
