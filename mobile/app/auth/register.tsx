import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/services/api';
import { useMobileStore } from '../../src/store/useMobileStore';

export default function MobileRegisterScreen() {
  const router = useRouter();
  const setSession = useMobileStore((s) => s.setSession);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleRegister = async () => {
    try {
      const { data } = await api.post('/auth/register', { fullName, email, password, confirmPassword: password, acceptTerms: true });
      await setSession(data.data.user, data.data.accessToken, data.data.refreshToken);
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Registration Failed', 'Please check your details.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>
      <TextInput value={fullName} onChangeText={setFullName} placeholder="Full Name" style={styles.input} />
      <TextInput value={email} onChangeText={setEmail} placeholder="Email Address" style={styles.input} autoCapitalize="none" />
      <TextInput value={password} onChangeText={setPassword} placeholder="Password (min 8 chars)" secureTextEntry style={styles.input} />
      <TouchableOpacity style={styles.btn} onPress={handleRegister}>
        <Text style={styles.btnText}>REGISTER</Text>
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
});
