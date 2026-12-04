// Discover feed: anonymous previews of public tracks.
// Only signed-in users can call it. The response holds no artist, title, track id or file name.
import { withSupabase } from 'npm:@supabase/server@1'
import { AUDIO_BUCKET, PREVIEW_LINK_SECONDS, jsonError, neutralColour } from '../_shared/audio.ts'

export type FeedItem = {
  preview_id: string
  genre: string
  mood: string
  colour: string
  preview_url: string
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'GET' && req.method !== 'POST') return jsonError(405, 'Method not allowed')

    const limitParam = Number(new URL(req.url).searchParams.get('limit') ?? '20')
    const limit = Number.isFinite(limitParam) ? Math.trunc(limitParam) : 20

    const { data: rows, error } = await ctx.supabaseAdmin.rpc('discover_feed_rows', { p_limit: limit })
    if (error) {
      console.error('discover_feed_rows failed', error.message)
      return jsonError(500, 'Could not load the feed')
    }
    if (!rows || rows.length === 0) return Response.json({ items: [] })

    const paths = rows.map((row: { preview_object_path: string }) => row.preview_object_path)
    const { data: signed, error: signError } = await ctx.supabaseAdmin.storage
      .from(AUDIO_BUCKET)
      .createSignedUrls(paths, PREVIEW_LINK_SECONDS)
    if (signError || !signed) {
      console.error('createSignedUrls failed', signError?.message)
      return jsonError(500, 'Could not load the feed')
    }

    const items: FeedItem[] = []
    rows.forEach((row: { preview_id: string; genre: string; mood: string }, index: number) => {
      const url = signed[index]?.signedUrl
      if (!url) return // Skip a preview whose file is missing rather than failing the whole feed.
      items.push({
        preview_id: row.preview_id,
        genre: row.genre,
        mood: row.mood,
        colour: neutralColour(row.preview_id),
        preview_url: url,
      })
    })

    return Response.json({ items, link_expires_in_seconds: PREVIEW_LINK_SECONDS })
  }),
}
