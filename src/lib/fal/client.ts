// fal.ai Video Generation Client — LTX-Video (free tier available)
// Docs: https://fal.ai/models/fal-ai/ltx-video/api
// Model: fal-ai/ltx-video — fast, high-quality text-to-video
// Free tier: $5 free credits on signup, ~$0.05/video after
// Response: returns a video URL directly (hosted by fal.ai CDN)

import { fal } from '@fal-ai/client'

// Configure fal with the API key
fal.config({ credentials: process.env.FAL_API_KEY! })

export interface FalVideoRequest {
  prompt: string
  image_url?: string
  negative_prompt?: string
  num_inference_steps?: number  // 20-40, default 30
  guidance_scale?: number       // 3-7, default 3
  seed?: number
}

export interface FalVideoResult {
  /** Public CDN URL of the generated video */
  videoUrl: string
  seed: number
}

/**
 * Generate a video using LTX-Video via fal.ai.
 * Uses fal.subscribe() which handles polling automatically.
 * Typical generation time: 30-90 seconds.
 */
export async function generateVideo(req: FalVideoRequest): Promise<FalVideoResult> {
  const result = await fal.subscribe('fal-ai/ltx-video', {
    input: {
      prompt: req.prompt,
      ...(req.image_url && { image_url: req.image_url }),
      negative_prompt: req.negative_prompt ??
        'low quality, worst quality, deformed, distorted, disfigured, ' +
        'motion smear, motion artifacts, fused fingers, bad anatomy, ugly',
      num_inference_steps: req.num_inference_steps ?? 30,
      guidance_scale: req.guidance_scale ?? 3,
      ...(req.seed !== undefined && { seed: req.seed }),
    },
  }) as { data: { video: { url: string }; seed: number } }

  const videoUrl = result.data?.video?.url
  if (!videoUrl) {
    throw new Error('fal.ai returned no video URL. Check your API key and credits.')
  }

  return {
    videoUrl,
    seed: result.data.seed,
  }
}
