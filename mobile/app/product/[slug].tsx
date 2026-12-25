import { ScrollView, View, Text, Image, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api, formatINR } from '../../src/services/api';
import { useMobileStore } from '../../src/store/useMobileStore';

export default function MobileProductDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const user = useMobileStore((s) => s.user);

  const { data: product } = useQuery({
    queryKey: ['mobile-product', slug],
    queryFn: async () => (await api.get(`/products/${slug}`)).data.data,
  });

  if (!product) return <View style={styles.center}><Text>Loading creation...</Text></View>;

  const handleAdd = async () => {
    if (!user) return router.push('/auth/login');
    await api.post('/cart/items', { productId: product.id, quantity: 1 });
    Alert.alert('Added to Bag', `${product.name} has been added to your bag.`);
  };

  return (
    <ScrollView style={styles.container}>
      <Image source={{ uri: product.mainImageUrl }} style={styles.heroImg} />
      <View style={styles.body}>
        <Text style={styles.meta}>SKU: {product.sku} • {product.purity} {product.metalType}</Text>
        <Text style={styles.title}>{product.name}</Text>
        <Text style={styles.price}>{formatINR(product.priceBreakdown.totalPrice)} (Incl. GST)</Text>
        <Text style={styles.desc}>{product.description}</Text>

        <View style={styles.breakdown}>
          <Text style={styles.bdTitle}>PRICE BREAKDOWN</Text>
          <Text style={styles.bdRow}>Metal ({product.goldWeightGrams}g): {formatINR(product.priceBreakdown.metalValue)}</Text>
          <Text style={styles.bdRow}>Making Charges: {formatINR(product.priceBreakdown.makingCharges)}</Text>
          <Text style={styles.bdRow}>GST (3%): {formatINR(product.priceBreakdown.taxAmount)}</Text>
        </View>

        <TouchableOpacity style={styles.btn} onPress={handleAdd}>
          <Text style={styles.btnText}>ADD TO SHOPPING BAG</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  heroImg: { width: '100%', height: 360, backgroundColor: '#FFFFFF' },
  body: { padding: 20 },
  meta: { fontSize: 10, color: '#B99A62', letterSpacing: 1.5 },
  title: { fontSize: 26, color: '#252D2A', marginTop: 6, fontWeight: '500' },
  price: { fontSize: 20, color: '#0D5759', fontWeight: '700', marginTop: 8 },
  desc: { fontSize: 13, lineHeight: 20, color: '#252D2A', marginTop: 14 },
  breakdown: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 14, marginTop: 18, marginBottom: 20 },
  bdTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8, color: '#0D5759' },
  bdRow: { fontSize: 12, marginBottom: 4, color: '#252D2A' },
  btn: { backgroundColor: '#0D5759', paddingVertical: 16, alignItems: 'center' },
  btnText: { color: '#FBF8F2', fontSize: 12, letterSpacing: 1.8, fontWeight: '600' },
});
