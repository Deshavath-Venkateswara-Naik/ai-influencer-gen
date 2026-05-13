import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createZenoPost } from '@/lib/zeno/client'
import type { Database } from '@/types/database.types'

// IMPORTANT: Use service role key for cron — bypasses RLS
const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function GET(req: NextRequest) {
  // Verify the cron secret to prevent unauthorized triggers
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date().toISOString()

  // Find all posts due for publishing
  const { data: duePosts, error } = await supabase
    .from('posts')
    .select('*')
    .eq('status', 'scheduled')
    .lte('scheduled_at', now)
    .limit(50)  // Process max 50 per cron run to stay within timeout

  if (error) {
    console.error('[CRON] DB query failed:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const results = []

  for (const post of duePosts ?? []) {
    try {
      // Fetch active social accounts for this user
      const { data: accounts } = await supabase
        .from('social_accounts')
        .select('*')
        .eq('user_id', post.user_id)
        .eq('is_active', true)
        .in('platform', post.platform_targets ?? [])

      if (!accounts?.length) {
        await supabase
          .from('posts')
          .update({ status: 'failed', error_message: 'No active accounts' })
          .eq('id', post.id)
        results.push({ id: post.id, success: false, error: 'No active accounts' })
        continue
      }

      const zenoResult = await createZenoPost({
        media_url: post.media_url,
        caption: post.caption ?? '',
        platforms: accounts.map(acc => ({
          platform: acc.platform,
          account_id: acc.platform_account_id!,
        })),
      })

      await supabase
        .from('posts')
        .update({ status: 'posted', zeno_post_id: zenoResult.id })
        .eq('id', post.id)

      results.push({ id: post.id, success: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      await supabase
        .from('posts')
        .update({ status: 'failed', error_message: msg })
        .eq('id', post.id)

      results.push({ id: post.id, success: false, error: msg })
    }
  }

  return NextResponse.json({
    processed: results.length,
    results,
    timestamp: now,
  })
}
