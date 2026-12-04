import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { colours } from '../theme';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(mode: 'signIn' | 'signUp') {
    setBusy(true);
    setMessage(null);
    const credentials = { email: email.trim(), password };
    const { data, error } =
      mode === 'signIn'
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp(credentials);
    setBusy(false);
    if (error) setMessage(error.message);
    else if (mode === 'signUp' && !data.session) setMessage('Check your email to confirm your account, then sign in.');
  }

  const ready = email.includes('@') && password.length >= 8 && !busy;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.title} accessibilityRole="header">Unheard<Text style={styles.titleAccent}>.</Text></Text>
      <Text style={styles.subtitle}>Hear the music before you meet the artist.</Text>
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={colours.muted}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        value={email}
        onChangeText={setEmail}
        accessibilityLabel="Email"
      />
      <TextInput
        style={styles.input}
        placeholder="Password (8+ characters)"
        placeholderTextColor={colours.muted}
        secureTextEntry
        autoComplete="password"
        textContentType="password"
        value={password}
        onChangeText={setPassword}
        accessibilityLabel="Password"
      />
      <Pressable
        style={[styles.button, !ready && styles.disabled]}
        disabled={!ready}
        onPress={() => submit('signIn')}
        accessibilityRole="button"
      >
        {busy ? <ActivityIndicator color={colours.text} /> : <Text style={styles.buttonText}>Sign in</Text>}
      </Pressable>
      <Pressable disabled={!ready} onPress={() => submit('signUp')} accessibilityRole="button" style={styles.link}>
        <Text style={[styles.linkText, !ready && styles.disabled]}>Create an account</Text>
      </Pressable>
      {message && <Text style={styles.message} accessibilityLiveRegion="polite">{message}</Text>}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colours.background, justifyContent: 'center', padding: 24 },
  title: { color: colours.text, fontSize: 40, fontWeight: '700', textAlign: 'center' },
  titleAccent: { color: colours.red },
  subtitle: { color: colours.muted, fontSize: 16, textAlign: 'center', marginTop: 8, marginBottom: 32 },
  input: {
    backgroundColor: colours.surface,
    color: colours.text,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colours.purpleDeep,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  button: { backgroundColor: colours.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  buttonText: { color: colours.text, fontSize: 17, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  link: { alignItems: 'center', paddingVertical: 16 },
  linkText: { color: colours.text, fontSize: 15 },
  message: { color: colours.danger, textAlign: 'center', marginTop: 8 },
});
