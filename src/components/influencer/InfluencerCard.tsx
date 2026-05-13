"use client"

import Image from "next/image"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sparkles, ImageIcon } from "lucide-react"
import type { Database } from "@/types/database.types"

type Influencer = Database["public"]["Tables"]["influencers"]["Row"]

interface InfluencerCardProps {
  influencer: Influencer
  postCount?: number
}

export function InfluencerCard({ influencer, postCount = 0 }: InfluencerCardProps) {
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <div className="relative aspect-square bg-muted">
        {influencer.anchor_portrait_url ? (
          <Image
            src={influencer.anchor_portrait_url}
            alt={`${influencer.name} anchor portrait`}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ImageIcon className="h-12 w-12 text-muted-foreground/40" />
          </div>
        )}
        {!influencer.anchor_portrait_url && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/80">
            <span className="text-xs text-muted-foreground">No portrait set</span>
          </div>
        )}
      </div>

      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold truncate">{influencer.name}</h3>
            <p className="text-sm text-muted-foreground">{influencer.niche}</p>
          </div>
          <Badge variant={influencer.anchor_portrait_url ? "success" : "secondary"} className="shrink-0">
            {influencer.anchor_portrait_url ? "Ready" : "Setup"}
          </Badge>
        </div>

        {influencer.personality_traits?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {influencer.personality_traits.slice(0, 3).map((trait) => (
              <Badge key={trait} variant="outline" className="text-xs">
                {trait}
              </Badge>
            ))}
            {influencer.personality_traits.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{influencer.personality_traits.length - 3}
              </Badge>
            )}
          </div>
        )}

        <p className="mt-2 text-xs text-muted-foreground">
          {postCount} post{postCount !== 1 ? "s" : ""}
        </p>
      </CardContent>

      <CardFooter className="p-4 pt-0 gap-2">
        <Button asChild variant="outline" size="sm" className="flex-1">
          <Link href={`/influencers/${influencer.id}`}>View</Link>
        </Button>
        <Button asChild size="sm" className="flex-1" disabled={!influencer.anchor_portrait_url}>
          <Link href={`/influencers/${influencer.id}/generate`}>
            <Sparkles className="h-3.5 w-3.5" />
            Generate
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
