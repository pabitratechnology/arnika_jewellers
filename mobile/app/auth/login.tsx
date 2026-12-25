import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/services/api';
import { useMobileStore } from '../../src/store/useMobileStore';

export default function MobileLoginScreen() {
  const router = useRouter();
  const setSession = useMobileStore((s) => s.setSession);
  const [identifier, setIdentifier] = useState('customer@arnika-demo.com');
  const [password, setPassword] = useState('Customer@2026');

  const handleLogin = async () => {
    try {
      const { data } = await api.post('/auth/login', { identifier, password });
      await setSession(data.data.user, data.data.accessToken, data.data.refreshToken);
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Sign In Failed', 'Please verify your credentials and API connection.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome Back</Text>
      <TextInput value={identifier} onChangeText={setIdentifier} placeholder="Email or Mobile" style={styles.input} autoCapitalize="none" />
      <TextInput value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry style={styles.input} />
      <TouchableOpacity style={styles.btn} onPress={handleLogin}>
        <Text style={styles.btnText}>SIGN IN</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.push('/auth/register')} style={{ marginTop: 16 }}>
        <Text style={styles.link}>New to Arnika? Create Account</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2', padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, color: '#252D2A', marginBottom: 24, textAlign: 'center' },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 14, marginBottom: 14 },
  btn: { backgroundColor: '#0D5759', paddingVertical: 15, alignItems: 'center' },
  btnText: { color: '#FBF8F2', fontSize: 12, letterSpacing: 1.8, fontWeight: '600' },
  link: { textAlign: 'center', color: '#0D5759', textDecorationLine: 'underline', fontSize: 13 },
});
