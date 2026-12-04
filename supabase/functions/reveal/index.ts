// Reveal: the listener chose to hear the full track, so show who made it.
// Works only for public tracks. Private and unknown tracks give the same "not found" answer.
import { withSupabase } from 'npm:@supabase/server@1'
import { AUDIO_BUCKET, FULL_TRACK_LINK_SECONDS, isUuid, jsonError } from '../_shared/audio.ts'

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return jsonError(405, 'Method not allowed')

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return jsonError(400, 'Send JSON like {"preview_id": "..."}')
    }
    const previewId = (body as { preview_id?: unknown } | null)?.preview_id
    if (!isUuid(previewId)) return jsonError(400, 'preview_id must be a UUID')

    const { data: rows, error } = await ctx.supabaseAdmin.rpc('reveal_track', { p_preview_id: previewId })
    if (error) {
      console.error('reveal_track failed', error.message)
      return jsonError(500, 'Could not reveal this track')
    }
    const track = rows?.[0]
    if (!track) return jsonError(404, 'Track not found')

    const { data: signed, error: signError } = await ctx.supabaseAdmin.storage
      .from(AUDIO_BUCKET)
      .createSignedUrl(track.full_object_path, FULL_TRACK_LINK_SECONDS)
    if (signError || !signed) {
      console.error('createSignedUrl failed', signError?.message)
      return jsonError(500, 'Could not reveal this track')
    }

    return Response.json({
      title: track.title,
      artist_name: track.artist_name,
      genre: track.genre,
      mood: track.mood,
      full_track_url: signed.signedUrl,
      link_expires_in_seconds: FULL_TRACK_LINK_SECONDS,
    })
  }),
}
