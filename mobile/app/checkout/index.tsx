import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/services/api';

export default function MobileCheckoutScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [pincode, setPincode] = useState('400001');

  const placeOrder = async () => {
    try {
      const { data } = await api.post('/checkout/orders', {
        paymentMethod: 'razorpay',
        shippingAddress: { recipientName: name, phone, addressLine1: address, city, state: 'Maharashtra', postalCode: pincode },
      });
      await api.post('/payments/verify', { orderId: data.data.id, gatewayTransactionId: `mob_${Date.now()}` });
      Alert.alert('Order Confirmed', `Order ${data.data.orderNumber} placed!`);
      router.replace('/orders');
    } catch {
      Alert.alert('Checkout Failed', 'Please verify your shipping details.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Insured Delivery Details</Text>
      <TextInput placeholder="Recipient Name" value={name} onChangeText={setName} style={styles.input} />
      <TextInput placeholder="Mobile Number" value={phone} onChangeText={setPhone} style={styles.input} />
      <TextInput placeholder="Address Line 1" value={address} onChangeText={setAddress} style={styles.input} />
      <TextInput placeholder="City" value={city} onChangeText={setCity} style={styles.input} />
      <TextInput placeholder="PIN Code" value={pincode} onChangeText={setPincode} style={styles.input} />
      <TouchableOpacity style={styles.btn} onPress={placeOrder}>
        <Text style={styles.btnText}>PLACE INSURED ORDER</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2', padding: 20 },
  title: { fontSize: 22, color: '#252D2A', marginBottom: 16 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 12, marginBottom: 12 },
  btn: { backgroundColor: '#0D5759', paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#FBF8F2', fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
});
