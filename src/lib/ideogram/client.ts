// Ideogram AI API Client — v3 (synchronous, multipart/form-data)
// Docs: https://developer.ideogram.ai/api-reference
const IDEOGRAM_API_BASE = 'https://api.ideogram.ai'
const IDEOGRAM_API_KEY  = process.env.IDEOGRAM_API_KEY!

// Aspect ratio enum values for Ideogram v3
export type IdeogramAspectRatio =
  | 'ASPECT_1_1'
  | 'ASPECT_9_16'
  | 'ASPECT_16_9'
  | 'ASPECT_4_3'
  | 'ASPECT_3_4'

// Map our internal shorthand to Ideogram enum values
export const ASPECT_RATIO_MAP: Record<string, IdeogramAspectRatio> = {
  '1:1':  'ASPECT_1_1',
  '9:16': 'ASPECT_9_16',
  '16:9': 'ASPECT_16_9',
  '4:3':  'ASPECT_4_3',
  '3:4':  'ASPECT_3_4',
}

export type IdeogramRenderingSpeed = 'TURBO' | 'DEFAULT' | 'QUALITY'
export type IdeogramStyleType = 'AUTO' | 'GENERAL' | 'REALISTIC' | 'DESIGN' | 'FICTION'

export interface IdeogramGenerateRequest {
  prompt: string
  aspect_ratio?: IdeogramAspectRatio
  negative_prompt?: string
  num_images?: number                        // 1–8
  rendering_speed?: IdeogramRenderingSpeed
  style_type?: IdeogramStyleType
  magic_prompt?: 'AUTO' | 'ON' | 'OFF'
  seed?: number
  // For face/character consistency — pass the anchor portrait as a File/Blob
  character_reference_image?: Blob | null
}

export interface IdeogramImageObject {
  url: string
  prompt: string
  resolution: string
  is_image_safe: boolean
  seed: number
  style_type: string
}

export interface IdeogramGenerateResponse {
  created: string
  data: IdeogramImageObject[]
}

/**
 * Generate images with Ideogram v3.
 * Synchronous — returns image URLs directly, no polling needed.
 * Uses multipart/form-data as required by the API.
 */
export async function createIdeogramGeneration(
  req: IdeogramGenerateRequest
): Promise<IdeogramGenerateResponse> {
  const form = new FormData()

  form.append('prompt', req.prompt)
  form.append('rendering_speed', req.rendering_speed ?? 'DEFAULT')
  form.append('style_type', req.style_type ?? 'REALISTIC')
  form.append('magic_prompt', req.magic_prompt ?? 'OFF')
  form.append('num_images', String(req.num_images ?? 1))

  if (req.aspect_ratio) {
    form.append('aspect_ratio', req.aspect_ratio)
  }
  if (req.negative_prompt) {
    form.append('negative_prompt', req.negative_prompt)
  }
  if (req.seed !== undefined) {
    form.append('seed', String(req.seed))
  }

  // Character reference image for face consistency (anchor portrait)
  if (req.character_reference_image) {
    form.append('character_reference_images', req.character_reference_image, 'anchor.jpg')
  }

  const response = await fetch(`${IDEOGRAM_API_BASE}/v1/ideogram-v3/generate`, {
    method: 'POST',
    headers: {
      'Api-Key': IDEOGRAM_API_KEY,
      // Do NOT set Content-Type — fetch sets it automatically with boundary for FormData
    },
    body: form,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }))
    throw new Error(`Ideogram API error (${response.status}): ${error.message || JSON.stringify(error)}`)
  }

  return response.json()
}

/**
 * Fetch an image from a URL and return it as a Blob.
 * Used to pass the anchor portrait as a character reference.
 */
export async function fetchImageAsBlob(url: string): Promise<Blob> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to fetch image from ${url}: ${response.statusText}`)
  }
  return response.blob()
}
