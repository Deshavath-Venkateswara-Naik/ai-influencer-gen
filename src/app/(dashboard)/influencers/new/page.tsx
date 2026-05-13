"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { PersonalityTraitsInput } from "@/components/influencer/PersonalityTraitsInput"
import { IdentityAnchorPicker } from "@/components/influencer/IdentityAnchorPicker"
import { createInfluencer } from "@/actions/influencer.actions"
import { generateAnchorPortraits, setAnchorPortrait } from "@/actions/generation.actions"
import { influencerSchema, NICHE_OPTIONS } from "@/lib/validations/influencer.schema"
import type { InfluencerFormData } from "@/lib/validations/influencer.schema"
import { ChevronRight, ChevronLeft, Sparkles } from "lucide-react"

// Physical description builder fields
const GENDER_OPTIONS = ["Woman", "Man", "Non-binary person"]
const AGE_RANGE_OPTIONS = ["25-30", "30-35", "35-40", "40-45"]
const SKIN_TONE_OPTIONS = [
  "fair porcelain skin",
  "light warm ivory skin",
  "medium olive skin",
  "warm medium brown skin",
  "deep rich brown skin",
  "deep ebony skin",
]
const HAIR_COLOR_OPTIONS = ["black", "dark brown", "medium brown", "auburn", "blonde", "platinum blonde", "red", "silver"]
const HAIR_LENGTH_OPTIONS = ["short", "shoulder-length", "long", "very long"]
const HAIR_TEXTURE_OPTIONS = ["straight", "wavy", "curly", "coily", "kinky"]
const EYE_COLOR_OPTIONS = ["dark brown", "medium brown", "hazel", "green", "blue", "grey"]
const EYE_SHAPE_OPTIONS = ["almond-shaped", "round", "hooded", "monolid", "upturned"]
const BUILD_OPTIONS = ["slim", "athletic", "curvy", "petite", "tall and lean", "plus-size"]

function assembleBasePrompt(fields: {
  gender: string
  ageRange: string
  skinTone: string
  hairColor: string
  hairLength: string
  hairTexture: string
  eyeColor: string
  eyeShape: string
  build: string
  distinguishingFeatures: string
  defaultOutfit: string
}): string {
  const parts = [
    `${fields.gender}`,
    `${fields.ageRange} years old`,
    `${fields.skinTone}`,
    `${fields.hairLength} ${fields.hairTexture} ${fields.hairColor} hair`,
    `${fields.eyeColor} ${fields.eyeShape} eyes`,
    `${fields.build} build`,
  ]
  if (fields.distinguishingFeatures) parts.push(fields.distinguishingFeatures)
  if (fields.defaultOutfit) parts.push(fields.defaultOutfit)
  return parts.join(", ")
}

const STEPS = ["Basic Info", "Physical Description", "Anchor Portrait"]

export default function NewInfluencerPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [createdInfluencerId, setCreatedInfluencerId] = useState<string | null>(null)
  const [portraits, setPortraits] = useState<string[]>([])
  const [selectedPortrait, setSelectedPortrait] = useState<string | null>(null)
  const [isGeneratingPortraits, setIsGeneratingPortraits] = useState(false)

  // Physical description state
  const [physFields, setPhysFields] = useState({
    gender: "",
    ageRange: "",
    skinTone: "",
    hairColor: "",
    hairLength: "",
    hairTexture: "",
    eyeColor: "",
    eyeShape: "",
    build: "",
    distinguishingFeatures: "",
    defaultOutfit: "",
  })

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<InfluencerFormData>({
    resolver: zodResolver(influencerSchema),
    defaultValues: {
      name: "",
      niche: "",
      personality_traits: [],
      base_prompt: "",
    },
  })

  const personalityTraits = watch("personality_traits")
  const basePrompt = watch("base_prompt")

  // Update base_prompt whenever physical fields change
  const updateBasePrompt = (updated: typeof physFields) => {
    if (updated.gender && updated.ageRange && updated.skinTone) {
      const prompt = assembleBasePrompt(updated)
      setValue("base_prompt", prompt)
    }
  }

  const setPhysField = (key: keyof typeof physFields, value: string) => {
    const updated = { ...physFields, [key]: value }
    setPhysFields(updated)
    updateBasePrompt(updated)
  }

  const handleStep1Submit = handleSubmit(async (data) => {
    setIsLoading(true)
    try {
      const result = await createInfluencer(data)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      setCreatedInfluencerId(result.data.id)
      setStep(2)
    } catch {
      toast.error("Failed to create influencer")
    } finally {
      setIsLoading(false)
    }
  })

  const handleGeneratePortraits = async () => {
    if (!createdInfluencerId) return
    setIsGeneratingPortraits(true)
    try {
      toast.info("Generating portraits... this takes 30-60 seconds")
      
      const result = await generateAnchorPortraits(createdInfluencerId)
      if (!result.success) {
        toast.error(result.error)
        return
      }

      setPortraits(result.data.portraits)
      toast.success("Portraits ready! Pick your favorite.")
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Portrait generation failed'
      toast.error(message)
      console.error('Portrait generation error:', err)
    } finally {
      setIsGeneratingPortraits(false)
    }
  }

  const handleSelectPortrait = async (url: string) => {
    if (!createdInfluencerId) return
    setSelectedPortrait(url)
    const result = await setAnchorPortrait(createdInfluencerId, url)
    if (!result.success) {
      toast.error(result.error)
    }
  }

  const handleFinish = () => {
    if (!selectedPortrait) {
      toast.error("Please select an anchor portrait first")
      return
    }
    toast.success("Influencer created!")
    router.push(`/influencers/${createdInfluencerId}`)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Create Influencer</h1>
        <p className="text-muted-foreground">Build your AI persona in 3 steps</p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium ${
              i < step ? "bg-primary text-primary-foreground" :
              i === step ? "bg-primary text-primary-foreground" :
              "bg-muted text-muted-foreground"
            }`}>
              {i < step ? "✓" : i + 1}
            </div>
            <span className={`text-sm ${i === step ? "font-medium" : "text-muted-foreground"}`}>
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <div className={`h-px w-8 ${i < step ? "bg-primary" : "bg-muted"}`} />
            )}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Basic Info */}
        {step === 0 && (
          <motion.div
            key="step-0"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>Name your influencer and define their niche and personality</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="name">Influencer name</Label>
                  <Input id="name" placeholder="e.g. Aria Chen" {...register("name")} />
                  {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="niche">Niche</Label>
                  <Select onValueChange={(v) => setValue("niche", v)}>
                    <SelectTrigger id="niche">
                      <SelectValue placeholder="Select a niche" />
                    </SelectTrigger>
                    <SelectContent>
                      {NICHE_OPTIONS.map((n) => (
                        <SelectItem key={n} value={n}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.niche && <p className="text-xs text-destructive">{errors.niche.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label>Personality traits</Label>
                  <PersonalityTraitsInput
                    value={personalityTraits}
                    onChange={(traits) => setValue("personality_traits", traits)}
                    error={errors.personality_traits?.message}
                  />
                </div>

                <Button onClick={() => setStep(1)} className="w-full">
                  Next: Physical Description
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 2: Physical Description */}
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Physical Description</CardTitle>
                <CardDescription>
                  Be hyper-specific — this locks the face across all generated content
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Gender</Label>
                    <Select onValueChange={(v) => setPhysField("gender", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {GENDER_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Age range</Label>
                    <Select onValueChange={(v) => setPhysField("ageRange", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {AGE_RANGE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label>Skin tone</Label>
                    <Select onValueChange={(v) => setPhysField("skinTone", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {SKIN_TONE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Hair color</Label>
                    <Select onValueChange={(v) => setPhysField("hairColor", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {HAIR_COLOR_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Hair length</Label>
                    <Select onValueChange={(v) => setPhysField("hairLength", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {HAIR_LENGTH_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Hair texture</Label>
                    <Select onValueChange={(v) => setPhysField("hairTexture", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {HAIR_TEXTURE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Eye color</Label>
                    <Select onValueChange={(v) => setPhysField("eyeColor", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {EYE_COLOR_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Eye shape</Label>
                    <Select onValueChange={(v) => setPhysField("eyeShape", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {EYE_SHAPE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Build</Label>
                    <Select onValueChange={(v) => setPhysField("build", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {BUILD_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="distinguishing">Distinguishing features</Label>
                  <Input
                    id="distinguishing"
                    placeholder="e.g. subtle freckles on nose, defined jawline"
                    value={physFields.distinguishingFeatures}
                    onChange={(e) => setPhysField("distinguishingFeatures", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="outfit">Default outfit style</Label>
                  <Input
                    id="outfit"
                    placeholder="e.g. usually wears minimalist streetwear"
                    value={physFields.defaultOutfit}
                    onChange={(e) => setPhysField("defaultOutfit", e.target.value)}
                  />
                </div>

                {basePrompt && (
                  <div className="space-y-2">
                    <Label>Generated base prompt</Label>
                    <Textarea
                      value={basePrompt}
                      readOnly
                      className="bg-muted text-sm resize-none"
                      rows={3}
                    />
                  </div>
                )}

                {errors.base_prompt && (
                  <p className="text-xs text-destructive">{errors.base_prompt.message}</p>
                )}

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(0)} className="flex-1">
                    <ChevronLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    onClick={handleStep1Submit}
                    disabled={isLoading || !basePrompt}
                    className="flex-1"
                  >
                    {isLoading ? "Creating..." : "Create & Continue"}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 3: Anchor Portrait */}
        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Anchor Portrait</CardTitle>
                <CardDescription>
                  Generate 4 portrait variants and pick the one that best represents your influencer
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {portraits.length === 0 && !isGeneratingPortraits && (
                  <Button
                    onClick={handleGeneratePortraits}
                    className="w-full"
                    size="lg"
                  >
                    <Sparkles className="h-4 w-4" />
                    Generate 4 Portrait Variants
                  </Button>
                )}

                <IdentityAnchorPicker
                  portraits={portraits}
                  selectedUrl={selectedPortrait}
                  onSelect={handleSelectPortrait}
                  isLoading={isGeneratingPortraits}
                />

                {portraits.length > 0 && (
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={handleGeneratePortraits}
                      disabled={isGeneratingPortraits}
                      className="flex-1"
                    >
                      Regenerate
                    </Button>
                    <Button
                      onClick={handleFinish}
                      disabled={!selectedPortrait}
                      className="flex-1"
                    >
                      Finish Setup
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
