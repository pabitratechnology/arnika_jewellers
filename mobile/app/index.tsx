import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function OnboardingScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.kicker}>ATELIER COUTURE</Text>
      <Text style={styles.logo}>ARNIKA</Text>
      <Text style={styles.subtitle}>
        Contemporary 22K & 18K BIS-hallmarked gold and natural diamond creations crafted for modern elegance.
      </Text>
      <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(tabs)')}>
        <Text style={styles.primaryText}>EXPLORE BOUTIQUE</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.push('/auth/login')}>
        <Text style={styles.secondaryText}>SIGN IN / REGISTER</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#092522', justifyContent: 'center', alignItems: 'center', padding: 32 },
  kicker: { color: '#B99A62', fontSize: 11, letterSpacing: 4, marginBottom: 12 },
  logo: { color: '#FFFFFF', fontSize: 44, letterSpacing: 10, fontWeight: '600', marginBottom: 16 },
  subtitle: { color: '#D8E6DF', textAlign: 'center', fontSize: 14, lineHeight: 22, marginBottom: 40 },
  primaryBtn: { backgroundColor: '#0D5759', borderWidth: 1, borderColor: '#135E60', paddingVertical: 16, paddingHorizontal: 36, width: '100%', alignItems: 'center', marginBottom: 14 },
  primaryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  secondaryBtn: { borderWidth: 1, borderColor: '#B99A62', paddingVertical: 15, width: '100%', alignItems: 'center' },
  secondaryText: { color: '#FBF8F2', fontSize: 12, letterSpacing: 2 },
});
