import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Sparkles, Users, Calendar, Settings, LogOut, LayoutDashboard } from "lucide-react"

async function signOut() {
  "use server"
  const { createClient } = await import("@/lib/supabase/server")
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 flex-col border-r bg-card">
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <Sparkles className="h-5 w-5 text-primary" />
          <span className="font-semibold">AI Influencer</span>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
          {[
            { href: "/dashboard",   label: "Dashboard",   icon: LayoutDashboard },
            { href: "/influencers", label: "Influencers", icon: Users },
            { href: "/posts",       label: "Content",     icon: Calendar },
            { href: "/settings/social-accounts", label: "Social Accounts", icon: Settings },
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="border-t p-3">
          <div className="mb-2 px-3 py-1">
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
          <form action={signOut}>
            <Button variant="ghost" size="sm" className="w-full justify-start gap-3 text-muted-foreground" type="submit">
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </form>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="flex md:hidden h-14 items-center gap-2 border-b px-4">
          <Sparkles className="h-5 w-5 text-primary" />
          <span className="font-semibold">AI Influencer</span>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
