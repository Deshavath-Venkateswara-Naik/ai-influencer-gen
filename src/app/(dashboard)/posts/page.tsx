import { createClient } from "@/lib/supabase/server"
import { PostCard } from "@/components/posts/PostCard"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar } from "lucide-react"

const STATUS_TABS = [
  { value: "all",       label: "All" },
  { value: "draft",     label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "posted",    label: "Posted" },
  { value: "failed",    label: "Failed" },
]

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const fetchPosts = async (filterStatus?: string) => {
    let query = supabase
      .from("posts")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })
      .limit(50)

    if (filterStatus && filterStatus !== "all") {
      query = query.eq("status", filterStatus)
    }

    const { data } = await query
    return data ?? []
  }

  const allPosts = await fetchPosts()

  const postsByStatus = {
    all:       allPosts,
    draft:     allPosts.filter((p) => p.status === "draft"),
    scheduled: allPosts.filter((p) => p.status === "scheduled"),
    posted:    allPosts.filter((p) => p.status === "posted"),
    failed:    allPosts.filter((p) => p.status === "failed"),
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Content Calendar</h1>
        <p className="text-muted-foreground">{allPosts.length} total posts</p>
      </div>

      <Tabs defaultValue={status ?? "all"}>
        <TabsList>
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
              {postsByStatus[tab.value as keyof typeof postsByStatus].length > 0 && (
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-xs">
                  {postsByStatus[tab.value as keyof typeof postsByStatus].length}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {STATUS_TABS.map((tab) => {
          const posts = postsByStatus[tab.value as keyof typeof postsByStatus]
          return (
            <TabsContent key={tab.value} value={tab.value} className="mt-4">
              {posts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                  {posts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed rounded-xl">
                  <Calendar className="h-10 w-10 text-muted-foreground/40 mb-3" />
                  <p className="font-medium">No {tab.value === "all" ? "" : tab.value} posts</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {tab.value === "all"
                      ? "Generate content from an influencer to see posts here"
                      : `No posts with status "${tab.value}"`}
                  </p>
                </div>
              )}
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}
