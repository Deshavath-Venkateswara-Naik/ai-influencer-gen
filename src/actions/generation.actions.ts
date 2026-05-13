'use server'

import { createClient } from '@/lib/supabase/server'
import { generateFluxImages, generateFluxImage } from '@/lib/huggingface/client'
import { generateVideo } from '@/lib/fal/client'
import { revalidatePath } from 'next/cache'
import { handleActionError } from '@/lib/errors'
import type { ActionResult } from '@/lib/errors'
import type { Database } from '@/types/database.types'

type Influencer = Database['public']['Tables']['influencers']['Row']

// ─── PROMPT HELPERS ───────────────────────────────────────────────────────────
// FLUX.1-schnell does not support negative prompts.
// Avoidance instructions are appended inline to the prompt.
// Face consistency relies on repeating the exact base_prompt every generation.
// ─────────────────────────────────────────────────────────────────────────────

const ANCHOR_AVOID =
  'Avoid distorted features, asymmetrical eyes, blurry, low resolution, ' +
  'watermark, text overlay, multiple faces, plastic skin, harsh shadows.'

const SCENE_AVOID =
  'Avoid different person, changed facial features, different eye color, ' +
  'distorted face, blurry, watermark, text overlay, multiple faces.'

// ─── ANCHOR PORTRAIT GENERATION ──────────────────────────────────────────────

export async function generateAnchorPortraits(
  influencerId: string
): Promise<ActionResult<{ portraits: string[] }>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { data: influencerData, error } = await supabase
      .from('influencers')
      .select('*')
      .eq('id', influencerId)
      .eq('user_id', user.id)
      .single()

    if (error || !influencerData) return { success: false, error: 'Influencer not found' }

    const influencer = influencerData as Influencer

    // 4 portrait variants — different lighting and angle
    const PORTRAIT_PROMPTS = [
      `${influencer.base_prompt}, direct gaze, neutral soft smile, studio lighting, white seamless background, ultra-detailed skin texture, photorealistic, 85mm portrait lens. ${ANCHOR_AVOID}`,
      `${influencer.base_prompt}, slight 3/4 angle, candid smile, golden hour warm light, outdoor soft bokeh background, photorealistic, natural makeup. ${ANCHOR_AVOID}`,
      `${influencer.base_prompt}, looking slightly upward, confident expression, soft window light, clean modern interior background, photorealistic. ${ANCHOR_AVOID}`,
      `${influencer.base_prompt}, three-quarter view, serene expression, overcast diffused daylight, minimalist background, fashion editorial style, photorealistic. ${ANCHOR_AVOID}`,
    ]

    // Generate all 4 in parallel
    const results = await generateFluxImages(PORTRAIT_PROMPTS, {
      aspectRatio: '1:1',
      numInferenceSteps: 4,
    })

    // Upload each to Supabase Storage
    const portraitUrls: string[] = []

    for (let i = 0; i < results.length; i++) {
      const { imageBuffer, mimeType } = results[i]
      const ext = mimeType === 'image/png' ? 'png' : 'jpg'
      const fileName = `${user.id}/portraits/${influencerId}/variant_${i + 1}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('anchor-portraits')
        .upload(fileName, imageBuffer, { contentType: mimeType, upsert: true })

      if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`)

      // anchor-portraits is private — use a 7-day signed URL
      const { data: signedData, error: signedError } = await supabase.storage
        .from('anchor-portraits')
        .createSignedUrl(fileName, 60 * 60 * 24 * 7)

      if (signedError || !signedData?.signedUrl) {
        throw new Error(`Failed to create signed URL: ${signedError?.message}`)
      }

      portraitUrls.push(signedData.signedUrl)

      // Track in generation_jobs
      await (supabase.from('generation_jobs') as any).insert({
        influencer_id: influencerId,
        user_id: user.id,
        luma_job_id: `flux_${influencerId}_variant_${i + 1}`,
        job_type: 'image',
        status: 'complete',
        result_url: signedData.signedUrl,
        prompt_used: PORTRAIT_PROMPTS[i],
        completed_at: new Date().toISOString(),
      })
    }

    revalidatePath(`/influencers/${influencerId}`)
    return { success: true, data: { portraits: portraitUrls } }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function setAnchorPortrait(
  influencerId: string,
  portraitUrl: string
): Promise<ActionResult<void>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    await supabase
      .from('influencers')
      .update({ anchor_portrait_url: portraitUrl })
      .eq('id', influencerId)
      .eq('user_id', user.id)

    revalidatePath(`/influencers/${influencerId}`)
    return { success: true, data: undefined }
  } catch (err) {
    return handleActionError(err)
  }
}

// ─── SCENE GENERATION ────────────────────────────────────────────────────────

export async function generateInfluencerScene({
  influencerId,
  scenario,
  platformTarget,
}: {
  influencerId: string
  scenario: string
  platformTarget: 'instagram_feed' | 'reels_tiktok' | 'twitter'
}): Promise<ActionResult<{ id: string; media_url: string }>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { success: false, error: 'Not authenticated' }

    const { data: influencerData } = await supabase
      .from('influencers')
      .select('*')
      .eq('id', influencerId)
      .eq('user_id', user.id)
      .single()

    const influencer = influencerData as Influencer | null

    if (!influencer?.anchor_portrait_url) {
      return { success: false, error: 'No anchor portrait set. Complete Phase 1 first.' }
    }

    const PLATFORM_ASPECT_MAP = {
      instagram_feed: '1:1',
      reels_tiktok: '9:16',
      twitter: '16:9',
    } as const

    // Repeat base_prompt verbatim for face consistency (FLUX has no image_ref)
    const constructedPrompt = [
      influencer.base_prompt,
      `SCENE: ${scenario}`,
      'photorealistic, ultra-high resolution',
      `${influencer.niche} lifestyle photography`,
      'professional photography, natural lighting',
      SCENE_AVOID,
    ].join('. ')

    const { imageBuffer, mimeType } = await generateFluxImage({
      prompt: constructedPrompt,
      aspectRatio: PLATFORM_ASPECT_MAP[platformTarget],
      numInferenceSteps: 4,
    })

    const jobRef = `flux_scene_${Date.now()}`
    const ext = mimeType === 'image/png' ? 'png' : 'jpg'
    const fileName = `${user.id}/scenes/${influencerId}/${jobRef}.${ext}`

    await supabase.storage
      .from('generated-assets')
      .upload(fileName, imageBuffer, { contentType: mimeType, upsert: true })

    const { data: { publicUrl } } = supabase.storage
      .from('generated-assets')
      .getPublicUrl(fileName)

    // Track in generation_jobs
    await (supabase.from('generation_jobs') as any).insert({
      influencer_id: influencerId,
      user_id: user.id,
      luma_job_id: jobRef,
      job_type: 'image',
      status: 'complete',
      result_url: publicUrl,
      prompt_used: constructedPrompt,
      completed_at: new Date().toISOString(),
    })

    // Create a draft post
    const { data: post } = await supabase
      .from('posts')
      .insert({
        influencer_id: influencerId,
        user_id: user.id,
        media_url: publicUrl,
        platform_targets: [platformTarget],
        generation_prompt: constructedPrompt,
        status: 'draft',
      })
      .select()
      .single()

    revalidatePath(`/influencers/${influencerId}`)
    return { success: true, data: { id: post!.id, media_url: post!.media_url } }
  } catch (err) {
    return handleActionError(err)
  }
}

// ─── ANIMATE POST (image → video via text prompt) ────────────────────────────
// Uses fal.ai LTX-Video. Takes the generation_prompt from the post and
// generates a matching video. Downloads and stores in Supabase Storage.
// ─────────────────────────────────────────────────────────────────────────────

export async function animatePost(
  postId: string
): Promise<ActionResult<{ id: string; media_url: string }>> {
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

    // Build a cinematic video prompt from the generation prompt
    const basePrompt = post.generation_prompt ?? influencer?.base_prompt ?? ''
    const videoPrompt =
      `${basePrompt}. Subtle natural movement, cinematic camera motion, ` +
      `smooth 5-second loop, ${influencer?.niche ?? 'lifestyle'} content, ` +
      `professional cinematography, natural lighting, photorealistic.`

    // Generate video via fal.ai LTX-Video
    const { videoUrl } = await generateVideo({
      prompt: videoPrompt,
      image_url: post.media_url,
      num_inference_steps: 30,
      guidance_scale: 3,
    })

    // Download video from fal CDN and upload to Supabase Storage
    const videoBuffer = await fetch(videoUrl).then(r => r.arrayBuffer())
    const fileName = `${user.id}/videos/${postId}_${Date.now()}.mp4`

    const { error: uploadError } = await supabase.storage
      .from('generated-assets')
      .upload(fileName, videoBuffer, { contentType: 'video/mp4', upsert: true })

    if (uploadError) throw new Error(`Video upload failed: ${uploadError.message}`)

    const { data: { publicUrl } } = supabase.storage
      .from('generated-assets')
      .getPublicUrl(fileName)

    // Create a new draft post for the video
    const { data: videoPost } = await supabase
      .from('posts')
      .insert({
        influencer_id: post.influencer_id,
        user_id: user.id,
        media_url: publicUrl,
        media_type: 'video',
        caption: post.caption,
        platform_targets: post.platform_targets,
        generation_prompt: videoPrompt,
        status: 'draft',
      })
      .select()
      .single()

    revalidatePath(`/influencers/${post.influencer_id}`)
    revalidatePath('/posts')
    return { success: true, data: { id: videoPost!.id, media_url: videoPost!.media_url } }
  } catch (err) {
    return handleActionError(err)
  }
}
