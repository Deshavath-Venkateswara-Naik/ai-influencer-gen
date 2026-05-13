import { z } from 'zod'

export const influencerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  niche: z.string().min(2, 'Niche is required').max(100),
  personality_traits: z.array(z.string()).min(1, 'Add at least one personality trait').max(10),
  base_prompt: z.string().min(20, 'Physical description is too short').max(800, 'Physical description is too long (max 800 chars)'),
})

export type InfluencerFormData = z.infer<typeof influencerSchema>

export const NICHE_OPTIONS = [
  'Fitness & Wellness',
  'Fashion & Style',
  'Beauty & Skincare',
  'Travel & Lifestyle',
  'Food & Nutrition',
  'Tech & Gaming',
  'Business & Finance',
  'Art & Creativity',
  'Mindfulness & Spirituality',
  'Parenting & Family',
] as const

export const PERSONALITY_TRAIT_OPTIONS = [
  'Confident',
  'Playful',
  'Inspirational',
  'Authentic',
  'Edgy',
  'Minimalist',
  'Luxurious',
  'Adventurous',
  'Intellectual',
  'Empathetic',
  'Humorous',
  'Sophisticated',
  'Relatable',
  'Bold',
  'Serene',
] as const
