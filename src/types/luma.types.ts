export interface LumaGenerationRequest {
  prompt: string
  image_ref?: { url: string; weight: number }[]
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

export interface LumaVideoRequest {
  prompt: string
  keyframes?: {
    frame0?: {
      type: 'image'
      url: string
    }
  }
  loop?: boolean
  aspect_ratio?: '1:1' | '9:16' | '16:9' | '4:3'
}

export interface LumaVideoResponse {
  id: string
  state: 'queued' | 'dreaming' | 'completed' | 'failed'
  created_at: string
  assets?: { video: string }
  failure_reason?: string
}
