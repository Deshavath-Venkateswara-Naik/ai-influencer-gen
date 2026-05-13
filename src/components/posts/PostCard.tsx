"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { toast } from "sonner"
import { deletePost } from "@/actions/post.actions"
import { broadcastToSocials } from "@/actions/zeno.actions"
import { MoreHorizontal, Trash2, Edit, RefreshCw, Send } from "lucide-react"
import type { Database } from "@/types/database.types"

type Post = Database["public"]["Tables"]["posts"]["Row"]

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "success" | "destructive" | "warning" | "outline"> = {
  draft:      "secondary",
  scheduled:  "warning",
  posted:     "success",
  failed:     "destructive",
}

const PLATFORM_ICONS: Record<string, string> = {
  instagram_feed: "📸",
  reels_tiktok:   "🎬",
  twitter:        "🐦",
}

interface PostCardProps {
  post: Post
  onDeleted?: () => void
}

export function PostCard({ post, onDeleted }: PostCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isRetrying, setIsRetrying] = useState(false)

  const handleDelete = async () => {
    if (!confirm("Delete this post?")) return
    setIsDeleting(true)
    try {
      const result = await deletePost(post.id)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success("Post deleted")
      onDeleted?.()
    } catch {
      toast.error("Failed to delete post")
    } finally {
      setIsDeleting(false)
      setMenuOpen(false)
    }
  }

  const handleRetry = async () => {
    setIsRetrying(true)
    try {
      const result = await broadcastToSocials({ postId: post.id, postNow: true })
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success("Post published!")
    } catch {
      toast.error("Retry failed")
    } finally {
      setIsRetrying(false)
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="relative aspect-square bg-muted">
        {post.media_url && (
          <Image
            src={post.media_url}
            alt={post.caption?.slice(0, 50) ?? "Post image"}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        )}
        <div className="absolute top-2 right-2 flex gap-1">
          <Badge variant={STATUS_VARIANTS[post.status] ?? "secondary"}>
            {post.status}
          </Badge>
        </div>
      </div>

      <CardContent className="p-3 space-y-2">
        {post.caption && (
          <p className="text-xs text-muted-foreground line-clamp-2">{post.caption}</p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {post.platform_targets?.map((p) => (
              <span key={p} title={p} className="text-sm">
                {PLATFORM_ICONS[p] ?? "🌐"}
              </span>
            ))}
          </div>
          {post.scheduled_at && (
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(post.scheduled_at), { addSuffix: true })}
            </span>
          )}
        </div>

        {post.status === "failed" && post.error_message && (
          <div className="rounded bg-destructive/10 border border-destructive/20 p-2">
            <p className="text-xs text-destructive">{post.error_message}</p>
            <Button
              variant="destructive"
              size="sm"
              className="mt-2 h-7 text-xs"
              onClick={handleRetry}
              disabled={isRetrying}
            >
              <RefreshCw className="h-3 w-3" />
              {isRetrying ? "Retrying..." : "Retry"}
            </Button>
          </div>
        )}

        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm" className="flex-1 h-7 text-xs">
            <Link href={`/posts/${post.id}`}>
              <Edit className="h-3 w-3" />
              Edit
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0 text-destructive hover:text-destructive"
            onClick={handleDelete}
            disabled={isDeleting}
            aria-label="Delete post"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
