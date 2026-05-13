"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { getSocialAccounts, connectSocialAccount, disconnectSocialAccount } from "@/actions/zeno.actions"
import { Plus, Unlink, ExternalLink } from "lucide-react"
import type { Database } from "@/types/database.types"

type SocialAccount = Database["public"]["Tables"]["social_accounts"]["Row"]

const PLATFORM_CONFIG = [
  { value: "instagram_feed", label: "Instagram",  icon: "📸", description: "Feed posts and Reels" },
  { value: "reels_tiktok",   label: "TikTok",     icon: "🎬", description: "Short-form video" },
  { value: "twitter",        label: "Twitter / X", icon: "🐦", description: "Posts and threads" },
]

export default function SocialAccountsPage() {
  const [accounts, setAccounts] = useState<SocialAccount[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null)
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null)

  const loadAccounts = async () => {
    const result = await getSocialAccounts()
    if (result.success) {
      setAccounts(result.data)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    loadAccounts()
  }, [])

  const handleConnect = async (platform: string) => {
    setConnectingPlatform(platform)
    try {
      const result = await connectSocialAccount(platform)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      // Redirect to Zeno OAuth
      window.location.href = result.data.auth_url
    } catch {
      toast.error("Failed to initiate connection")
    } finally {
      setConnectingPlatform(null)
    }
  }

  const handleDisconnect = async (accountId: string) => {
    if (!confirm("Disconnect this account? Scheduled posts to this platform will fail.")) return
    setDisconnectingId(accountId)
    try {
      const result = await disconnectSocialAccount(accountId)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success("Account disconnected")
      await loadAccounts()
    } catch {
      toast.error("Failed to disconnect account")
    } finally {
      setDisconnectingId(null)
    }
  }

  const getConnectedAccount = (platform: string) =>
    accounts.find((a) => a.platform === platform && a.is_active)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Social Accounts</h1>
        <p className="text-muted-foreground">
          Connect your social media accounts via Zeno to enable publishing
        </p>
      </div>

      <div className="space-y-4">
        {PLATFORM_CONFIG.map((platform) => {
          const connected = getConnectedAccount(platform.value)
          const isConnecting = connectingPlatform === platform.value

          return (
            <Card key={platform.value}>
              <CardContent className="flex items-center gap-4 p-4">
                <span className="text-2xl" aria-hidden="true">{platform.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{platform.label}</p>
                    {connected ? (
                      <Badge variant="success">Connected</Badge>
                    ) : (
                      <Badge variant="secondary">Not connected</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{platform.description}</p>
                  {connected?.account_name && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      @{connected.account_name}
                    </p>
                  )}
                </div>

                {connected ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDisconnect(connected.id)}
                    disabled={disconnectingId === connected.id}
                    className="text-destructive hover:text-destructive shrink-0"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    {disconnectingId === connected.id ? "Disconnecting..." : "Disconnect"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleConnect(platform.value)}
                    disabled={isConnecting}
                    className="shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {isConnecting ? "Connecting..." : "Connect"}
                  </Button>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {isLoading && (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      )}

      <Card className="border-dashed">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <ExternalLink className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium">Powered by Zeno</p>
              <p className="text-xs text-muted-foreground">
                Social account connections are managed through Zeno&apos;s OAuth flow. Your credentials are never stored directly — only encrypted tokens.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
