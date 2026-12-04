import type { Session } from '@supabase/supabase-js';
import { setAudioModeAsync } from 'expo-audio';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { FeedItem } from './src/lib/api';
import { configProblem, supabase } from './src/lib/supabase';
import DiscoverScreen from './src/screens/DiscoverScreen';
import RevealScreen from './src/screens/RevealScreen';
import SignInScreen from './src/screens/SignInScreen';
import { colours } from './src/theme';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [revealing, setRevealing] = useState<FeedItem | null>(null);

  useEffect(() => {
    // Play through the iPhone's silent switch, and pause other apps' audio while a preview plays.
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix' }).catch(() => {});
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  let screen;
  if (configProblem) {
    screen = <Text style={styles.problem}>{configProblem}</Text>;
  } else if (session === undefined) {
    screen = <ActivityIndicator color={colours.text} />;
  } else if (!session) {
    screen = <SignInScreen />;
  } else {
    screen = (
      <>
        <DiscoverScreen paused={revealing !== null} onReveal={setRevealing} onSignOut={() => supabase.auth.signOut()} />
        <Modal visible={revealing !== null} animationType="slide" onRequestClose={() => setRevealing(null)}>
          {revealing && <RevealScreen item={revealing} onClose={() => setRevealing(null)} />}
        </Modal>
      </>
    );
  }

  return (
    <View style={styles.root}>
      {screen}
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colours.background, justifyContent: 'center' },
  problem: { color: colours.danger, textAlign: 'center', padding: 24 },
});
