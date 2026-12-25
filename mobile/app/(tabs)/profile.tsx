import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useMobileStore } from '../../src/store/useMobileStore';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useMobileStore();

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Arnika Patron Account</Text>
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/auth/login')}>
          <Text style={styles.btnText}>SIGN IN</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{user.fullName}</Text>
        <Text style={styles.email}>{user.email}</Text>
      </View>
      <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/orders')}>
        <Text style={styles.menuText}>My Orders, Tracking & Returns</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.logoutBtn} onPress={async () => { await logout(); router.replace('/'); }}>
        <Text style={styles.logoutText}>SIGN OUT</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FBF8F2', padding: 24 },
  title: { fontSize: 22, marginBottom: 16 },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 20, marginBottom: 16 },
  name: { fontSize: 20, fontWeight: '600', color: '#252D2A' },
  email: { fontSize: 13, color: '#0D5759', marginTop: 4 },
  menuItem: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 16, marginBottom: 10 },
  menuText: { fontSize: 14, color: '#252D2A', fontWeight: '500' },
  btn: { backgroundColor: '#0D5759', paddingVertical: 14, paddingHorizontal: 36 },
  btnText: { color: '#FBF8F2', fontSize: 12, letterSpacing: 1.5 },
  logoutBtn: { borderWidth: 1, borderColor: '#0D5759', paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  logoutText: { color: '#0D5759', fontSize: 12, fontWeight: '600', letterSpacing: 1.5 },
});
