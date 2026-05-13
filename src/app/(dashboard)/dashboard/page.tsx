import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, ImageIcon, Calendar, TrendingUp, Plus, Sparkles } from "lucide-react"

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch stats in parallel
  const [influencersResult, postsResult, scheduledResult] = await Promise.all([
    supabase.from("influencers").select("id", { count: "exact" }).eq("user_id", user!.id),
    supabase.from("posts").select("id", { count: "exact" }).eq("user_id", user!.id),
    supabase.from("posts").select("id", { count: "exact" }).eq("user_id", user!.id).eq("status", "scheduled"),
  ])

  const stats = [
    {
      label: "Influencers",
      value: influencersResult.count ?? 0,
      icon: Users,
      href: "/influencers",
    },
    {
      label: "Total Posts",
      value: postsResult.count ?? 0,
      icon: ImageIcon,
      href: "/posts",
    },
    {
      label: "Scheduled",
      value: scheduledResult.count ?? 0,
      icon: Calendar,
      href: "/posts?status=scheduled",
    },
  ]

  // Recent posts
  const { data: recentPosts } = await supabase
    .from("posts")
    .select("*, influencers(name)")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(5)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user?.email?.split("@")[0]}</p>
        </div>
        <Button asChild>
          <Link href="/influencers/new">
            <Plus className="h-4 w-4" />
            New Influencer
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/influencers/new">
              <Users className="h-4 w-4" />
              Create influencer
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/influencers">
              <Sparkles className="h-4 w-4" />
              Generate content
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/posts">
              <Calendar className="h-4 w-4" />
              View calendar
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Recent Posts */}
      {recentPosts && recentPosts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent posts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/posts/${post.id}`}
                  className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent transition-colors"
                >
                  <div className="h-10 w-10 rounded-md bg-muted overflow-hidden shrink-0">
                    {post.media_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.media_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {(post.influencers as any)?.name ?? "Unknown"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {post.caption ?? "No caption"}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    post.status === "posted"    ? "bg-green-100 text-green-700" :
                    post.status === "scheduled" ? "bg-yellow-100 text-yellow-700" :
                    post.status === "failed"    ? "bg-red-100 text-red-700" :
                    "bg-gray-100 text-gray-700"
                  }`}>
                    {post.status}
                  </span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {(!recentPosts || recentPosts.length === 0) && (influencersResult.count ?? 0) === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Sparkles className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-semibold mb-1">Start creating your AI influencer</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Build a digital persona, generate scenes, and publish to social media — all in one place.
            </p>
            <Button asChild>
              <Link href="/influencers/new">
                <Plus className="h-4 w-4" />
                Create your first influencer
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
