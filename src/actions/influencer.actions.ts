'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { InfluencerFormData } from '@/lib/validations/influencer.schema'
import type { ActionResult } from '@/lib/errors'
import { handleActionError } from '@/lib/errors'
import type { Database } from '@/types/database.types'

type Influencer = Database['public']['Tables']['influencers']['Row']

export async function createInfluencer(
  data: InfluencerFormData
): Promise<ActionResult<Influencer>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    const { data: influencer, error } = await supabase
      .from('influencers')
      .insert({
        user_id: user.id,
        name: data.name,
        niche: data.niche,
        personality_traits: data.personality_traits,
        base_prompt: data.base_prompt,
      })
      .select()
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    revalidatePath('/influencers')
    return { success: true, data: influencer }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function getInfluencers(): Promise<ActionResult<Influencer[]>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    const { data, error } = await supabase
      .from('influencers')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, data: data ?? [] }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function getInfluencer(id: string): Promise<ActionResult<Influencer>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    const { data, error } = await supabase
      .from('influencers')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function updateInfluencer(
  id: string,
  data: Partial<InfluencerFormData>
): Promise<ActionResult<Influencer>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    const { data: influencer, error } = await supabase
      .from('influencers')
      .update(data)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    revalidatePath(`/influencers/${id}`)
    revalidatePath('/influencers')
    return { success: true, data: influencer }
  } catch (err) {
    return handleActionError(err)
  }
}

export async function deleteInfluencer(id: string): Promise<ActionResult<void>> {
  try {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    const { error } = await supabase
      .from('influencers')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      return { success: false, error: error.message }
    }

    revalidatePath('/influencers')
    return { success: true, data: undefined }
  } catch (err) {
    return handleActionError(err)
  }
}
