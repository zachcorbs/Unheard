// Reveal: the listener chose this track, so show who made it and play the full version.
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Equalizer, { equalizerStyle } from '../components/Equalizer';
import { FeedItem, RevealedTrack, revealTrack } from '../lib/api';
import { useEqualizerLevels } from '../lib/useEqualizerLevels';
import { colours } from '../theme';

type Props = { item: FeedItem; onClose: () => void };

function formatTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export default function RevealScreen({ item, onClose }: Props) {
  const [track, setTrack] = useState<RevealedTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const levels = useEqualizerLevels(player, equalizerStyle(item.genre).bars, item.genre, status.playing, 7);

  useEffect(() => {
    let cancelled = false;
    revealTrack(item.preview_id)
      .then((result) => {
        if (cancelled) return;
        setTrack(result);
        player.replace({ uri: result.full_track_url });
        player.play();
      })
      .catch((problem) => !cancelled && setError(problem instanceof Error ? problem.message : String(problem)));
    return () => {
      cancelled = true;
      player.pause();
    };
  }, [item.preview_id, player]);

  return (
    <View style={styles.container}>
      <View style={styles.glow} />
      <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close and go back to Discover">
        <Text style={styles.closeText}>Close</Text>
      </Pressable>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : !track ? (
        <ActivityIndicator color={colours.text} />
      ) : (
        <>
          <Equalizer genre={item.genre} levels={levels} height={120} />
          <Text style={styles.title} accessibilityRole="header">{track.title}</Text>
          <Text style={styles.artist}>{track.artist_name}</Text>
          <Text style={styles.meta}>{track.genre} · {track.mood}</Text>
          <Pressable
            style={styles.playButton}
            onPress={() => (status.playing ? player.pause() : player.play())}
            accessibilityRole="button"
            accessibilityLabel={status.playing ? 'Pause' : 'Play'}
          >
            <Text style={styles.playText}>{status.playing ? 'Pause' : 'Play'}</Text>
          </Pressable>
          <Text style={styles.time}>
            {status.isBuffering && !status.playing ? 'Loading…' : `${formatTime(status.currentTime)} / ${formatTime(status.duration)}`}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colours.background, overflow: 'hidden' },
  glow: { position: 'absolute', width: 460, height: 460, borderRadius: 230, backgroundColor: colours.purpleDeep, opacity: 0.4 },
  close: { position: 'absolute', top: 56, left: 20, padding: 8 },
  closeText: { color: colours.text, fontSize: 16 },
  title: { color: colours.text, marginTop: 32, fontSize: 32, fontWeight: '700', textAlign: 'center' },
  artist: { color: colours.purpleSoft, fontSize: 22, marginTop: 8, textAlign: 'center' },
  meta: { color: colours.muted, fontSize: 16, marginTop: 8, textTransform: 'capitalize' },
  playButton: { backgroundColor: colours.purple, borderRadius: 40, paddingHorizontal: 40, paddingVertical: 16, marginTop: 40 },
  playText: { color: colours.text, fontSize: 18, fontWeight: '700' },
  time: { color: colours.text, marginTop: 16, fontVariant: ['tabular-nums'] },
  error: { color: colours.danger, textAlign: 'center' },
});
