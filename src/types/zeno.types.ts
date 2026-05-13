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

export interface ZenoOAuthResponse {
  auth_url: string
}

export interface ZenoAccount {
  id: string
  platform: string
  account_name: string
  platform_account_id: string
  token: string
}
