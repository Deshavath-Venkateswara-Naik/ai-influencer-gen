import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { InfluencerCard } from "@/components/influencer/InfluencerCard"
import { Plus, Users } from "lucide-react"

export default async function InfluencersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: influencers } = await supabase
    .from("influencers")
    .select("*")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })

  // Get post counts per influencer
  const { data: postCounts } = await supabase
    .from("posts")
    .select("influencer_id")
    .eq("user_id", user!.id)

  const countMap = (postCounts ?? []).reduce<Record<string, number>>((acc, p) => {
    acc[p.influencer_id] = (acc[p.influencer_id] ?? 0) + 1
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Influencers</h1>
          <p className="text-muted-foreground">
            {influencers?.length ?? 0} influencer{influencers?.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button asChild>
          <Link href="/influencers/new">
            <Plus className="h-4 w-4" />
            New Influencer
          </Link>
        </Button>
      </div>

      {influencers && influencers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {influencers.map((influencer) => (
            <InfluencerCard
              key={influencer.id}
              influencer={influencer}
              postCount={countMap[influencer.id] ?? 0}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed rounded-xl">
          <Users className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <h3 className="font-semibold mb-1">No influencers yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Create your first AI influencer to get started.
          </p>
          <Button asChild>
            <Link href="/influencers/new">
              <Plus className="h-4 w-4" />
              Create influencer
            </Link>
          </Button>
        </div>
      )}
    </div>
  )
}
