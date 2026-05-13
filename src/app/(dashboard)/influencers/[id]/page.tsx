import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { PostCard } from "@/components/posts/PostCard"
import { Sparkles, Settings, ArrowLeft, ImageIcon } from "lucide-react"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function InfluencerDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: influencer } = await supabase
    .from("influencers")
    .select("*")
    .eq("id", id)
    .eq("user_id", user!.id)
    .single()

  if (!influencer) notFound()

  const { data: posts } = await supabase
    .from("posts")
    .select("*")
    .eq("influencer_id", id)
    .order("created_at", { ascending: false })
    .limit(20)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link href="/influencers">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>

        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div className="relative h-16 w-16 rounded-xl overflow-hidden bg-muted shrink-0">
            {influencer.anchor_portrait_url ? (
              <Image
                src={influencer.anchor_portrait_url}
                alt={influencer.name}
                fill
                className="object-cover"
                sizes="64px"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <ImageIcon className="h-6 w-6 text-muted-foreground/40" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">{influencer.name}</h1>
              <Badge variant={influencer.anchor_portrait_url ? "success" : "secondary"}>
                {influencer.anchor_portrait_url ? "Ready" : "Needs Setup"}
              </Badge>
            </div>
            <p className="text-muted-foreground">{influencer.niche}</p>
            {influencer.personality_traits?.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {influencer.personality_traits.map((t) => (
                  <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                ))}
              </div>
            )}
          </div>

          <Button asChild disabled={!influencer.anchor_portrait_url}>
            <Link href={`/influencers/${id}/generate`}>
              <Sparkles className="h-4 w-4" />
              Generate
            </Link>
          </Button>
        </div>
      </div>

      {/* Base prompt */}
      {influencer.base_prompt && (
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wide">Base Prompt</p>
            <p className="text-sm">{influencer.base_prompt}</p>
          </CardContent>
        </Card>
      )}

      {/* Posts grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Posts ({posts?.length ?? 0})</h2>
          {influencer.anchor_portrait_url && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/influencers/${id}/generate`}>
                <Sparkles className="h-3.5 w-3.5" />
                New post
              </Link>
            </Button>
          )}
        </div>

        {posts && posts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed rounded-xl">
            <ImageIcon className="h-10 w-10 text-muted-foreground/40 mb-3" />
            <p className="font-medium mb-1">No posts yet</p>
            <p className="text-sm text-muted-foreground mb-4">
              {influencer.anchor_portrait_url
                ? "Generate your first scene to get started"
                : "Complete the anchor portrait setup first"}
            </p>
            {influencer.anchor_portrait_url && (
              <Button asChild size="sm">
                <Link href={`/influencers/${id}/generate`}>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate scene
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
