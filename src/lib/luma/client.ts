// Luma AI API Client — Photon-1 + Dream Machine
const LUMA_API_BASE = 'https://api.lumalabs.ai'
const LUMA_API_KEY  = process.env.LUMA_API_KEY!

export interface LumaGenerationRequest {
  prompt: string
  image_ref?: { url: string; weight: number }[]  // Weight 0.85-0.95 for face consistency
  aspect_ratio?: '1:1' | '9:16' | '16:9' | '4:3'
  num_images?: number
  negative_prompt?: string
  model?: 'photon-1' | 'photon-flash-1'
}

export interface LumaGenerationResponse {
  id: string
  state: 'queued' | 'dreaming' | 'completed' | 'failed'
  created_at: string
  assets?: { image: string }
  failure_reason?: string
}

export async function createLumaGeneration(
  req: LumaGenerationRequest
): Promise<LumaGenerationResponse> {
  const response = await fetch(`${LUMA_API_BASE}/dream-machine/v1/generations/image`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${LUMA_API_KEY}`,
    },
    body: JSON.stringify(req),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Luma API error: ${error.message || response.statusText}`)
  }

  return response.json()
}

export async function getLumaGenerationStatus(
  generationId: string
): Promise<LumaGenerationResponse> {
  const response = await fetch(
    `${LUMA_API_BASE}/dream-machine/v1/generations/${generationId}`,
    {
      headers: { 'Authorization': `Bearer ${LUMA_API_KEY}` },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Luma status check failed: ${error.message || response.statusText}`)
  }

  return response.json()
}
