import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

// Step 1 placeholder screen. The Discover feed replaces this in a later step.
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Unheard</Text>
      <Text style={styles.subtitle}>Hear the music before you meet the artist.</Text>
      <Text style={styles.note}>Prototype build. Discover is coming next.</Text>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111114',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: '#ffffff',
    fontSize: 40,
    fontWeight: '700',
    marginBottom: 12,
  },
  subtitle: {
    color: '#d0d0d8',
    fontSize: 17,
    textAlign: 'center',
    marginBottom: 24,
  },
  note: {
    color: '#8a8a96',
    fontSize: 14,
    textAlign: 'center',
  },
});
