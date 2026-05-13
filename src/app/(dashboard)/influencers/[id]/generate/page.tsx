import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScenarioBuilder } from "@/components/generation/ScenarioBuilder"
import { ArrowLeft } from "lucide-react"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function GeneratePage({ params }: PageProps) {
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

  if (!influencer.anchor_portrait_url) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <h1 className="text-2xl font-bold">Anchor Portrait Required</h1>
        <p className="text-muted-foreground">
          You need to set an anchor portrait before generating scenes. This ensures face consistency across all content.
        </p>
        <Button asChild>
          <Link href={`/influencers/${id}`}>Go back and set portrait</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href={`/influencers/${id}`}>
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Generate Scene</h1>
          <p className="text-muted-foreground">for {influencer.name}</p>
        </div>
      </div>

      {/* Anchor portrait reference */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Identity Anchor
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <div className="relative h-16 w-16 rounded-lg overflow-hidden shrink-0">
            <Image
              src={influencer.anchor_portrait_url}
              alt={`${influencer.name} anchor`}
              fill
              className="object-cover"
              sizes="64px"
            />
          </div>
          <div>
            <p className="font-medium">{influencer.name}</p>
            <p className="text-sm text-muted-foreground">{influencer.niche}</p>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{influencer.base_prompt}</p>
          </div>
        </CardContent>
      </Card>

      {/* Scene builder */}
      <Card>
        <CardHeader>
          <CardTitle>Scene Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <ScenarioBuilder influencerId={id} />
        </CardContent>
      </Card>
    </div>
  )
}
