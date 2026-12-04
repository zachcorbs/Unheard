// Discover: a vertical swipe feed of anonymous 30-second previews.
// Exactly one preview plays at a time; swiping switches the single shared player to the new card.
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feed, FeedItem, fetchFeed } from '../lib/api';
import { colours } from '../theme';

type Props = { paused: boolean; onReveal: (item: FeedItem) => void; onSignOut: () => void };

// Refresh links a minute before the server says they expire.
const LINK_SAFETY_MS = 60_000;

export default function DiscoverScreen({ paused, onReveal, onSignOut }: Props) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pageHeight, setPageHeight] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const listRef = useRef<FlatList<FeedItem>>(null);

  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  const load = useCallback(async () => {
    setError(null);
    try {
      const next = await fetchFeed();
      setFeed(next);
      setActiveIndex(0);
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const linksExpired = feed ? Date.now() - feed.fetchedAt > feed.linkSeconds * 1000 - LINK_SAFETY_MS : false;
  const active = feed?.items[activeIndex];

  // Point the one shared player at the card on screen. This also stops the previous preview.
  useEffect(() => {
    if (!active) return;
    if (linksExpired) {
      player.pause();
      load();
      return;
    }
    setUserPaused(false);
    player.replace({ uri: active.preview_url });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.preview_id]);

  // Play unless the listener paused, Reveal is open, or nothing is loaded.
  useEffect(() => {
    if (!active) return;
    if (paused || userPaused) player.pause();
    else player.play();
  }, [active?.preview_id, paused, userPaused, player]);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: { isViewable: boolean; index?: number | null }[] }) => {
    const first = viewableItems.find((token) => token.isViewable);
    if (first?.index != null) setActiveIndex(first.index);
  }).current;

  const onLayout = (event: LayoutChangeEvent) => setPageHeight(event.nativeEvent.layout.height);

  if (error) {
    return (
      <Centered>
        <Text style={styles.errorText}>{error}</Text>
        <Button label="Try again" onPress={load} />
        <Button label="Sign out" onPress={onSignOut} subtle />
      </Centered>
    );
  }
  if (!feed) {
    return (
      <Centered>
        <ActivityIndicator color={colours.text} />
      </Centered>
    );
  }
  if (feed.items.length === 0) {
    return (
      <Centered>
        <Text style={styles.emptyText}>No public tracks yet. Seed some with tools/seed_tracks.py.</Text>
        <Button label="Refresh" onPress={load} />
      </Centered>
    );
  }

  const finished = status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.2);
  const isPlaying = status.playing;

  return (
    <View style={styles.container} onLayout={onLayout}>
      {pageHeight > 0 && (
        <FlatList
          ref={listRef}
          data={feed.items}
          keyExtractor={(item) => item.preview_id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 80 }}
          getItemLayout={(_, index) => ({ length: pageHeight, offset: pageHeight * index, index })}
          onEndReached={load}
          onEndReachedThreshold={0.2}
          renderItem={({ item, index }) => {
            const isActive = index === activeIndex;
            return (
              <Pressable
                style={[styles.card, { height: pageHeight, backgroundColor: item.colour }]}
                onPress={() => {
                  if (!isActive) return;
                  if (finished) {
                    player.seekTo(0);
                    setUserPaused(false);
                    player.play();
                  } else setUserPaused((value) => !value);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Preview ${index + 1}: ${item.genre}, ${item.mood}. ${
                  isActive && isPlaying ? 'Playing. Tap to pause.' : 'Paused. Tap to play.'
                }`}
              >
                <Text style={styles.tag}>{item.genre}</Text>
                <Text style={styles.mood}>{item.mood}</Text>
                {isActive && (
                  <Text style={styles.state}>
                    {status.isBuffering && !isPlaying ? 'Loading…' : finished ? 'Tap to replay' : isPlaying ? '' : 'Paused'}
                  </Text>
                )}
                {isActive && status.duration > 0 && (
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${Math.min(100, (status.currentTime / status.duration) * 100)}%` }]} />
                  </View>
                )}
                <Pressable
                  style={styles.revealButton}
                  onPress={() => onReveal(item)}
                  accessibilityRole="button"
                  accessibilityLabel="Reveal and listen to the full track"
                >
                  <Text style={styles.revealText}>Reveal & listen</Text>
                </Pressable>
              </Pressable>
            );
          }}
        />
      )}
      <Pressable style={styles.signOut} onPress={onSignOut} accessibilityRole="button">
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

function Button({ label, onPress, subtle }: { label: string; onPress: () => void; subtle?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.button, subtle && styles.subtleButton]}>
      <Text style={[styles.buttonText, subtle && styles.subtleButtonText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colours.background },
  centered: { flex: 1, backgroundColor: colours.background, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { justifyContent: 'center', alignItems: 'center', padding: 32 },
  tag: { color: colours.text, fontSize: 34, fontWeight: '700', textTransform: 'capitalize' },
  mood: { color: colours.muted, fontSize: 20, marginTop: 8, textTransform: 'capitalize' },
  state: { color: colours.text, fontSize: 16, marginTop: 32, minHeight: 22 },
  progressTrack: { width: '70%', height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2, marginTop: 16 },
  progressFill: { height: 4, backgroundColor: colours.text, borderRadius: 2 },
  revealButton: {
    position: 'absolute',
    bottom: 64,
    backgroundColor: colours.accent,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 28,
  },
  revealText: { color: colours.background, fontSize: 17, fontWeight: '700' },
  signOut: { position: 'absolute', top: 56, right: 20, padding: 8 },
  signOutText: { color: colours.muted, fontSize: 14 },
  errorText: { color: colours.danger, textAlign: 'center', marginBottom: 16 },
  emptyText: { color: colours.muted, textAlign: 'center', marginBottom: 16 },
  button: { backgroundColor: colours.accent, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  buttonText: { color: colours.background, fontWeight: '700' },
  subtleButton: { backgroundColor: 'transparent' },
  subtleButtonText: { color: colours.muted },
});
