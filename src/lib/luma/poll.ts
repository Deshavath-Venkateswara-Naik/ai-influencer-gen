import { getLumaGenerationStatus } from './client'

const POLL_INTERVAL_MS = 3000  // 3 seconds
const MAX_ATTEMPTS     = 100   // 5 minutes max

export async function pollUntilComplete(
  generationId: string,
  onProgress?: (attempt: number) => void
): Promise<string> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS))

    const status = await getLumaGenerationStatus(generationId)
    onProgress?.(attempt)

    if (status.state === 'completed' && status.assets?.image) {
      return status.assets.image
    }

    if (status.state === 'failed') {
      throw new Error(`Luma generation failed: ${status.failure_reason}`)
    }
  }

  throw new Error('Luma generation timed out after 5 minutes')
}
