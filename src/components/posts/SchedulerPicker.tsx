"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { schedulePost } from "@/actions/post.actions"
import { broadcastToSocials } from "@/actions/zeno.actions"
import { Calendar, Send, Clock } from "lucide-react"

interface SchedulerPickerProps {
  postId: string
  currentStatus: string
}

export function SchedulerPicker({ postId, currentStatus }: SchedulerPickerProps) {
  const [scheduledAt, setScheduledAt] = useState("")
  const [isScheduling, setIsScheduling] = useState(false)
  const [isPosting, setIsPosting] = useState(false)

  const handleSchedule = async () => {
    if (!scheduledAt) {
      toast.error("Please select a date and time")
      return
    }

    const date = new Date(scheduledAt)
    if (date <= new Date()) {
      toast.error("Scheduled time must be in the future")
      return
    }

    setIsScheduling(true)
    try {
      const result = await schedulePost(postId, date)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success("Post scheduled!")
    } catch {
      toast.error("Failed to schedule post")
    } finally {
      setIsScheduling(false)
    }
  }

  const handlePostNow = async () => {
    setIsPosting(true)
    try {
      const result = await broadcastToSocials({ postId, postNow: true })
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success("Post published to all platforms!")
    } catch {
      toast.error("Failed to publish post")
    } finally {
      setIsPosting(false)
    }
  }

  // Get minimum datetime (now + 5 minutes)
  const minDateTime = new Date(Date.now() + 5 * 60 * 1000)
    .toISOString()
    .slice(0, 16)

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="scheduled-at">Schedule for later</Label>
        <div className="flex gap-2">
          <Input
            id="scheduled-at"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            min={minDateTime}
            className="flex-1"
          />
          <Button
            variant="outline"
            onClick={handleSchedule}
            disabled={isScheduling || !scheduledAt}
          >
            <Clock className="h-4 w-4" />
            {isScheduling ? "Scheduling..." : "Schedule"}
          </Button>
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">or</span>
        </div>
      </div>

      <Button
        onClick={handlePostNow}
        disabled={isPosting || currentStatus === "posted"}
        className="w-full"
        size="lg"
      >
        <Send className="h-4 w-4" />
        {isPosting ? "Publishing..." : "Post Now"}
      </Button>

      {currentStatus === "posted" && (
        <p className="text-center text-sm text-muted-foreground">
          This post has already been published.
        </p>
      )}
    </div>
  )
}
