// Hugging Face Inference API — FLUX.1-schnell (FREE, no paid plan needed)
// Model: black-forest-labs/FLUX.1-schnell
// Docs: https://huggingface.co/docs/api-inference/tasks/text-to-image
// Free tier: ~1000 requests/day with a free HF token
// Response: raw image blob (JPEG/PNG)

const HF_API_BASE = 'https://router.huggingface.co/hf-inference/models'
const HF_TOKEN    = process.env.HUGGINGFACE_API_KEY!

// FLUX.1-schnell: fast, free, high quality photorealistic images
const DEFAULT_MODEL = 'black-forest-labs/FLUX.1-schnell'

export type FluxAspectRatio = '1:1' | '9:16' | '16:9' | '4:3' | '3:4'

// Map aspect ratios to pixel dimensions (FLUX uses width/height, not ratio strings)
const ASPECT_TO_DIMENSIONS: Record<FluxAspectRatio, { width: number; height: number }> = {
  '1:1':  { width: 1024, height: 1024 },
  '9:16': { width: 768,  height: 1360 },
  '16:9': { width: 1360, height: 768  },
  '4:3':  { width: 1024, height: 768  },
  '3:4':  { width: 768,  height: 1024 },
}

export interface FluxGenerateRequest {
  prompt: string
  aspectRatio?: FluxAspectRatio
  model?: string
  numInferenceSteps?: number   // 1–4 for schnell (fast), default 4
  guidanceScale?: number       // 0 for schnell (distilled model)
  seed?: number
}

export interface FluxGenerateResult {
  /** Raw image bytes as ArrayBuffer — upload to storage immediately */
  imageBuffer: ArrayBuffer
  mimeType: 'image/jpeg' | 'image/png'
}

/**
 * Generate a single image using FLUX.1-schnell via Hugging Face Inference API.
 * Returns raw image bytes as ArrayBuffer — upload to Supabase Storage immediately.
 *
 * Free tier limits: ~1000 requests/day
 * Speed: ~3-8 seconds per image
 */
export async function generateFluxImage(
  req: FluxGenerateRequest
): Promise<FluxGenerateResult> {
  const model = req.model ?? DEFAULT_MODEL
  const dims   = ASPECT_TO_DIMENSIONS[req.aspectRatio ?? '1:1']

  const payload = {
    inputs: req.prompt,
    parameters: {
      width:               dims.width,
      height:              dims.height,
      num_inference_steps: req.numInferenceSteps ?? 4,
      guidance_scale:      req.guidanceScale ?? 0,
      ...(req.seed !== undefined && { seed: req.seed }),
    },
  }

  const response = await fetch(`${HF_API_BASE}/${model}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${HF_TOKEN}`,
      'Content-Type':  'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText)
    throw new Error(`Hugging Face API error (${response.status}): ${errorText}`)
  }

  const contentType = response.headers.get('content-type') ?? 'image/jpeg'
  const imageBuffer = await response.arrayBuffer()

  if (imageBuffer.byteLength === 0) {
    throw new Error('Hugging Face returned an empty image. Try again.')
  }

  return {
    imageBuffer,
    mimeType: contentType.includes('png') ? 'image/png' : 'image/jpeg',
  }
}

/**
 * Generate multiple images in parallel.
 * HF free tier allows concurrent requests.
 */
export async function generateFluxImages(
  prompts: string[],
  options: Omit<FluxGenerateRequest, 'prompt'>
): Promise<FluxGenerateResult[]> {
  return Promise.all(
    prompts.map(prompt => generateFluxImage({ prompt, ...options }))
  )
}
