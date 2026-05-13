// Google Gemini Imagen 4 Client
// Docs: https://ai.google.dev/gemini-api/docs/imagen
// Model: imagen-4.0-generate-001 (standard) | imagen-4.0-fast-generate-001 (faster/cheaper)
// Response: base64-encoded imageBytes — no external URL, images are returned inline.

import { GoogleGenAI, PersonGeneration } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! })

export type ImagenAspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9'
export type ImagenModel =
  | 'imagen-4.0-generate-001'       // Best quality
  | 'imagen-4.0-fast-generate-001'  // Faster, cheaper — good for testing
  | 'imagen-4.0-ultra-generate-001' // Highest quality, slowest

export interface ImagenGenerateRequest {
  prompt: string
  numberOfImages?: number       // 1–4
  aspectRatio?: ImagenAspectRatio
  model?: ImagenModel
}

export interface ImagenGeneratedImage {
  /** Raw base64-encoded JPEG/PNG bytes */
  imageBytes: string
  mimeType: string
}

export interface ImagenGenerateResponse {
  images: ImagenGeneratedImage[]
}

/**
 * Generate images using Google Imagen 4 via the Gemini API.
 * Returns base64 image bytes — upload to Supabase Storage immediately,
 * do not store the raw bytes in the database.
 */
export async function generateImages(
  req: ImagenGenerateRequest
): Promise<ImagenGenerateResponse> {
  const model = req.model ?? 'imagen-4.0-generate-001'

  const response = await ai.models.generateImages({
    model,
    prompt: req.prompt,
    config: {
      numberOfImages: req.numberOfImages ?? 1,
      aspectRatio: req.aspectRatio ?? '1:1',
      personGeneration: PersonGeneration.ALLOW_ADULT,
    },
  })

  if (!response.generatedImages?.length) {
    throw new Error('Gemini Imagen returned no images. Check your prompt for policy violations.')
  }

  const images: ImagenGeneratedImage[] = response.generatedImages.map((img) => {
    const bytes = img.image?.imageBytes
    if (!bytes) throw new Error('Gemini Imagen: missing imageBytes in response')
    return {
      imageBytes: bytes,
      mimeType: img.image?.mimeType ?? 'image/png',
    }
  })

  return { images }
}

/**
 * Convert base64 imageBytes to an ArrayBuffer for Supabase Storage upload.
 */
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryStr = Buffer.from(base64, 'base64')
  return binaryStr.buffer.slice(
    binaryStr.byteOffset,
    binaryStr.byteOffset + binaryStr.byteLength
  ) as ArrayBuffer
}
