export class LumaGenerationError extends Error {
  constructor(message: string, public jobId?: string) {
    super(message)
    this.name = 'LumaGenerationError'
  }
}

export class ZenoPublishError extends Error {
  constructor(
    message: string,
    public platform?: string,
    public postId?: string
  ) {
    super(message)
    this.name = 'ZenoPublishError'
  }
}

export class InfluencerNotReadyError extends Error {
  constructor(public influencerId: string) {
    super('Influencer has no anchor portrait. Complete setup first.')
    this.name = 'InfluencerNotReadyError'
  }
}

// Generic action result wrapper — use in all Server Actions
export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string }

export function handleActionError(err: unknown): ActionResult<never> {
  if (err instanceof LumaGenerationError) {
    return { success: false, error: `Image generation failed: ${err.message}` }
  }
  if (err instanceof ZenoPublishError) {
    return { success: false, error: `Publishing to ${err.platform} failed: ${err.message}` }
  }
  if (err instanceof InfluencerNotReadyError) {
    return { success: false, error: err.message }
  }
  // Always surface the real error message — never swallow it silently
  if (err instanceof Error) {
    return { success: false, error: err.message }
  }
  return { success: false, error: `Unexpected error: ${String(err)}` }
}

// Wrap Luma calls with exponential backoff
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 1000
): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      if (attempt === maxRetries) throw err
      const delay = baseDelayMs * Math.pow(2, attempt)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  throw new Error('Max retries exceeded')
}
