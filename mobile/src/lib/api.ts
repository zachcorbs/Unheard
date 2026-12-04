// Calls to the two server functions. Both require the listener to be signed in.
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './supabase';

// Mirrors the response of supabase/functions/discover-feed. No artist, title or file name by design.
export type FeedItem = {
  preview_id: string;
  genre: string;
  mood: string;
  colour: string;
  preview_url: string;
};

export type RevealedTrack = {
  title: string;
  artist_name: string;
  genre: string;
  mood: string;
  full_track_url: string;
  link_expires_in_seconds: number;
};

export type Feed = { items: FeedItem[]; fetchedAt: number; linkSeconds: number };

async function describe(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.json();
      if (body?.error) return String(body.error);
    } catch {
      // fall through
    }
    return `Server error (${error.context.status})`;
  }
  return 'Could not reach the server. Check your connection.';
}

export async function fetchFeed(limit = 20): Promise<Feed> {
  const { data, error } = await supabase.functions.invoke(`discover-feed?limit=${limit}`, { method: 'GET' });
  if (error) throw new Error(await describe(error));
  return {
    items: (data?.items ?? []) as FeedItem[],
    fetchedAt: Date.now(),
    linkSeconds: Number(data?.link_expires_in_seconds ?? 300),
  };
}

export async function revealTrack(previewId: string): Promise<RevealedTrack> {
  const { data, error } = await supabase.functions.invoke('reveal', { body: { preview_id: previewId } });
  if (error) throw new Error(await describe(error));
  return data as RevealedTrack;
}
