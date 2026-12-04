// Shared settings for the Swipe and Reveal functions.

export const AUDIO_BUCKET = 'audio'

// Signed links stop working after these many seconds.
export const PREVIEW_LINK_SECONDS = 300 // 5 minutes
export const FULL_TRACK_LINK_SECONDS = 3600 // 1 hour, so a long track can finish streaming

// Neutral card colours. Picked from the random preview id, so they carry no artist information.
const NEUTRAL_COLOURS = ['#2b2d42', '#3d405b', '#264653', '#2a3d45', '#3c2f4d', '#40394a', '#1f3a3d', '#33302e']

export function neutralColour(previewId: string): string {
  let total = 0
  for (const char of previewId) total = (total + char.charCodeAt(0)) % 9973
  return NEUTRAL_COLOURS[total % NEUTRAL_COLOURS.length]
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value)
}

export function jsonError(status: number, message: string): Response {
  return Response.json({ error: message }, { status })
}
