'use server'

import { createClient }         from '@/lib/supabase/server'
import { createZenoPost, getZenoOAuthUrl } from '@/lib/zeno/client'
import { transformForPlatform } from '@/lib/sharp/transform'
import type { PlatformFormat }  from '@/lib/sharp/transform'
import { handleActionError }    from '@/lib/errors'
import type { ActionResult }    from '@/lib/errors'
import { revalidatePath }       from 'next/cache'
import type { Database }        from '@/types/database.types'

type SocialAccount = Database['public']['Tables']['social_accounts']['Row']

export async function broadcastToSocials({
  postId,
  postNow = false,
}: {
  postId: string
  postNow?: boolean
}): Promise<ActionResult<{ zeno_post_id?: string; scheduled?: boolean }>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    // Fetch post + influencer data
    const { data: post, error: postError } = await supabase
      .from('posts')
      .select('*, influencers(*)')
      .eq('id', postId)
      .eq('user_id', user.id)
      .single()

    if (postError || !post) return { success: false, error: 'Post not found' }
    if (!post.caption)       return { success: false, error: 'Caption required before publishing' }
    if (!post.platform_targets?.length) return { success: false, error: 'Select at least one platform' }

    // Fetch connected social accounts
    const { data: accounts } = await supabase
      .from('social_accounts')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .in('platform', post.platform_targets)

    if (!accounts?.length) {
      return { success: false, error: 'No active social accounts for selected platforms' }
    }

    // Download original image
    const imageArrayBuffer = await fetch(post.media_url).then(r => r.arrayBuffer())
    const imageBuffer = Buffer.from(new Uint8Array(imageArrayBuffer))

    // Process and upload platform-specific crops
    for (const account of accounts) {
      const platformKey = account.platform as PlatformFormat
      const processedBuffer = await transformForPlatform(imageBuffer, platformKey)

      const fileName = `${user.id}/social-ready/${postId}/${platformKey}.jpg`
      await supabase.storage
        .from('social-ready')
        .upload(fileName, processedBuffer, { contentType: 'image/jpeg', upsert: true })
    }

    // Post to Zeno immediately
    if (postNow) {
      try {
        const zenoResult = await createZenoPost({
          media_url: post.media_url,
          caption: post.caption,
          platforms: accounts.map(acc => ({
            platform: acc.platform,
            account_id: acc.platform_account_id!,
          })),
        })

        await supabase
          .from('posts')
          .update({
            status: 'posted',
            zeno_post_id: zenoResult.id,
          })
          .eq('id', postId)

        revalidatePath('/posts')
        return { success: true, data: { zeno_post_id: zenoResult.id } }
      } catch (err) {
        // Mark as failed with reason
        await supabase
          .from('posts')
          .update({
            status: 'failed',
            error_message: err instanceof Error ? err.message : 'Unknown error',
          })
          .eq('id', postId)

        throw err
      }
    }

    // Schedule: just ensure status = 'scheduled'
    await supabase
      .from('posts')
      .update({ status: 'scheduled' })
      .eq('id', postId)

    revalidatePath('/posts')
    return { success: true, data: { scheduled: true } }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function connectSocialAccount(
  platform: string
): Promise<ActionResult<{ auth_url: string }>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const authUrl = await getZenoOAuthUrl(user.id, platform)
    return { success: true, data: { auth_url: authUrl } }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function disconnectSocialAccount(
  accountId: string
): Promise<ActionResult<void>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { error } = await supabase
      .from('social_accounts')
      .update({ is_active: false })
      .eq('id', accountId)
      .eq('user_id', user.id)

    if (error) return { success: false, error: error.message }

    revalidatePath('/settings/social-accounts')
    return { success: true, data: undefined }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function getSocialAccounts(): Promise<ActionResult<SocialAccount[]>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { data, error } = await supabase
      .from('social_accounts')
      .select('*')
      .eq('user_id', user.id)
      .order('connected_at', { ascending: false })

    if (error) return { success: false, error: error.message }

    return { success: true, data: data ?? [] }
  } catch (err) {
    return handleActionError(err)
  }
}
