import { z } from 'zod'

export const postSchema = z.object({
  caption: z.string().max(2200, 'Caption too long (max 2200 chars)').optional(),
  platform_targets: z.array(z.string()).min(1, 'Select at least one platform'),
  scheduled_at: z.string().optional(),
})

export const sceneGenerationSchema = z.object({
  scenario: z.string()
    .min(10, 'Scenario is too short')
    .max(200, 'Scenario is too long (max 200 chars)'),
  platformTarget: z.enum(['instagram_feed', 'reels_tiktok', 'twitter']),
})

export type PostFormData = z.infer<typeof postSchema>
export type SceneGenerationData = z.infer<typeof sceneGenerationSchema>

export const SCENARIO_TEMPLATES = [
  'Morning coffee ritual at a cozy café',
  'Airport departure lounge, travel ready',
  'Rooftop golden hour with city skyline',
  'Gym post-workout, glowing and energized',
  'Beach sunset walk, barefoot in the sand',
  'Luxury hotel room, morning light',
  'Farmers market, fresh produce in hand',
  'Home office setup, focused and productive',
] as const
