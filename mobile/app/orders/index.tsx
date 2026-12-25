import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { api, formatINR } from '../../src/services/api';

export default function MobileOrdersScreen() {
  const { data: orders = [] } = useQuery({
    queryKey: ['mobile-orders'],
    queryFn: async () => (await api.get('/my-orders')).data.data,
  });

  return (
    <ScrollView style={styles.container}>
      {orders.map((o: { id: string; orderNumber: string; status: string; totalAmount: number; createdAt: string }) => (
        <View key={o.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.num}>{o.orderNumber}</Text>
            <Text style={styles.status}>{o.status.replace(/_/g, ' ').toUpperCase()}</Text>
          </View>
          <Text style={styles.amt}>{formatINR(o.totalAmount)}</Text>
          <Text style={styles.date}>{o.createdAt.slice(0, 10)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2', padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 16, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  num: { fontWeight: '700', fontSize: 14 },
  status: { fontSize: 10, color: '#0D5759', fontWeight: '700' },
  amt: { fontSize: 16, marginTop: 8, fontWeight: '600' },
  date: { fontSize: 11, color: '#252D2A', marginTop: 4 },
});
