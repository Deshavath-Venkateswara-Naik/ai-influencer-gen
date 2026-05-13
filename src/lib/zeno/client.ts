const ZENO_API_BASE = 'https://api.zeno.com/v1'
const ZENO_API_KEY  = process.env.ZENO_API_KEY!

export interface ZenoPostPayload {
  media_url: string
  caption?: string
  platforms: Array<{
    platform: string
    account_id: string
  }>
  scheduled_at?: string
}

export interface ZenoPostResponse {
  id: string
  status: string
  platform_results: Array<{
    platform: string
    success: boolean
    error?: string
  }>
}

export async function createZenoPost(
  payload: ZenoPostPayload
): Promise<ZenoPostResponse> {
  const response = await fetch(`${ZENO_API_BASE}/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ZENO_API_KEY}`,
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Zeno API error (${response.status}): ${JSON.stringify(error)}`)
  }

  return response.json()
}

export async function getZenoOAuthUrl(userId: string, platform: string): Promise<string> {
  const response = await fetch(`${ZENO_API_BASE}/oauth/authorize`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ZENO_API_KEY}`,
    },
    body: JSON.stringify({
      platform,
      redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/zeno/callback`,
      state: userId,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Zeno OAuth error: ${JSON.stringify(error)}`)
  }

  const { auth_url } = await response.json()
  return auth_url
}
