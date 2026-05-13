'use server'

import { createClient }  from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { handleActionError } from '@/lib/errors'
import type { ActionResult } from '@/lib/errors'
import type { Database } from '@/types/database.types'

type Post = Database['public']['Tables']['posts']['Row']

export async function generateCaption({
  postId,
  customInstruction,
}: {
  postId: string
  customInstruction?: string
}): Promise<ActionResult<{ caption: string }>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { data: post } = await supabase
      .from('posts')
      .select('*, influencers(*)')
      .eq('id', postId)
      .eq('user_id', user.id)
      .single()

    if (!post) return { success: false, error: 'Post not found' }

    const influencer = post.influencers as any

    // ─── CAPTION SYSTEM PROMPT ───────────────────────────────────────────────
    // This prompt is the "voice architecture" of the influencer.
    // Critical: personality_traits must drive tone, not just keywords.
    // ─────────────────────────────────────────────────────────────────────────
    const systemPrompt = `You are the social media manager for ${influencer.name}, an AI influencer in the ${influencer.niche} niche.

INFLUENCER VOICE PROFILE:
- Core personality: ${influencer.personality_traits?.join(', ')}
- Niche: ${influencer.niche}
- Tone: Authentic, first-person, never sounds automated
- Style: Mix of vulnerability and aspiration. Short punchy sentences. Strategic use of line breaks.

CAPTION RULES:
1. Write in FIRST PERSON always ("I just..." not "${influencer.name} just...")
2. Open with a HOOK — a curiosity gap, a bold statement, or a relatable emotion. NEVER start with "I"
3. Include 1-2 relevant emojis. Never overuse them.
4. End with a clear CALL TO ACTION (question, save prompt, or share nudge)
5. Hashtag block: 5-8 hyper-targeted hashtags. No generic ones like #instagood
6. Length: 100-180 words for feed, 50-80 for stories
7. NEVER use the word "authentic" — show it, don't say it`

    const userMessage = `Generate a caption for this post.
Scene context: ${post.generation_prompt ?? 'Lifestyle content'}
Platform: ${post.platform_targets?.[0] ?? 'instagram_feed'}
${customInstruction ? `Special instruction: ${customInstruction}` : ''}`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 500,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
      }),
    })

    if (!response.ok) {
      const err = await response.json()
      return { success: false, error: `Caption generation failed: ${err.error?.message}` }
    }

    const data = await response.json()
    const caption = data.content[0].text

    // Save generated caption to post
    await supabase
      .from('posts')
      .update({ caption })
      .eq('id', postId)

    revalidatePath(`/posts/${postId}`)
    return { success: true, data: { caption } }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function updateCaption(
  postId: string,
  caption: string
): Promise<ActionResult<void>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { error } = await supabase
      .from('posts')
      .update({ caption })
      .eq('id', postId)
      .eq('user_id', user.id)

    if (error) return { success: false, error: error.message }

    revalidatePath(`/posts/${postId}`)
    return { success: true, data: undefined }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function schedulePost(
  postId: string,
  scheduledAt: Date
): Promise<ActionResult<void>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { error } = await supabase
      .from('posts')
      .update({
        status: 'scheduled',
        scheduled_at: scheduledAt.toISOString(),
      })
      .eq('id', postId)
      .eq('user_id', user.id)

    if (error) return { success: false, error: error.message }

    revalidatePath('/posts')
    return { success: true, data: undefined }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function getPosts(
  filters?: { status?: string; influencer_id?: string; limit?: number; offset?: number }
): Promise<ActionResult<Post[]>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    let query = supabase
      .from('posts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (filters?.status) query = query.eq('status', filters.status)
    if (filters?.influencer_id) query = query.eq('influencer_id', filters.influencer_id)
    if (filters?.limit) query = query.limit(filters.limit)
    if (filters?.offset) query = query.range(filters.offset, (filters.offset + (filters.limit ?? 20)) - 1)

    const { data, error } = await query

    if (error) return { success: false, error: error.message }

    return { success: true, data: data ?? [] }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function getPost(id: string): Promise<ActionResult<Post & { influencers: any }>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { data, error } = await supabase
      .from('posts')
      .select('*, influencers(*)')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error) return { success: false, error: error.message }

    return { success: true, data }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function deletePost(id: string): Promise<ActionResult<void>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) return { success: false, error: error.message }

    revalidatePath('/posts')
    return { success: true, data: undefined }
  } catch (err) {
    return handleActionError(err)
  }
}
