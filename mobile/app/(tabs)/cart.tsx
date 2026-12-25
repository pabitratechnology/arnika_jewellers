import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api, formatINR } from '../../src/services/api';
import { useMobileStore } from '../../src/store/useMobileStore';

export default function CartScreen() {
  const router = useRouter();
  const user = useMobileStore((s) => s.user);
  const { data: cart, refetch } = useQuery({
    queryKey: ['mobile-cart', user?.id],
    enabled: !!user,
    queryFn: async () => (await api.get('/cart')).data.data,
  });

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Sign in to view your shopping bag</Text>
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/auth/login')}>
          <Text style={styles.btnText}>SIGN IN</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={{ flex: 1 }}>
        {(cart?.items || []).map((i: { id: string; name: string; quantity: number; lineTotal: number }) => (
          <View key={i.id} style={styles.item}>
            <View>
              <Text style={styles.name}>{i.name}</Text>
              <Text style={styles.qty}>Qty: {i.quantity}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.price}>{formatINR(i.lineTotal)}</Text>
              <TouchableOpacity onPress={async () => { await api.delete(`/cart/items/${i.id}`); refetch(); }}>
                <Text style={{ color: '#0D5759', fontSize: 11, marginTop: 4 }}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
      {(cart?.items || []).length > 0 && (
        <View style={styles.footer}>
          <Text style={styles.total}>Total: {formatINR(cart.totalAmount)}</Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.push('/checkout')}>
            <Text style={styles.btnText}>PROCEED TO CHECKOUT</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FBF8F2', padding: 24 },
  emptyText: { fontSize: 15, marginBottom: 16, color: '#252D2A' },
  item: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 14, marginBottom: 10 },
  name: { fontSize: 14, fontWeight: '600' },
  qty: { fontSize: 12, color: '#252D2A', marginTop: 4 },
  price: { fontSize: 14, fontWeight: '700' },
  footer: { backgroundColor: '#FFFFFF', padding: 16, borderTopWidth: 1, borderColor: '#E8E7DF' },
  total: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  btn: { backgroundColor: '#0D5759', paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#FBF8F2', fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
});
