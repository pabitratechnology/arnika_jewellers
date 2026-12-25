import { ScrollView, View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api, formatINR } from '../../src/services/api';

export default function MobileHomeScreen() {
  const router = useRouter();
  const { data: products = [] } = useQuery({
    queryKey: ['mobile-products'],
    queryFn: async () => (await api.get('/products?limit=12')).data.data,
  });

  const { data: rates = [] } = useQuery({
    queryKey: ['mobile-rates'],
    queryFn: async () => (await api.get('/gold-rates')).data.data,
  });

  return (
    <ScrollView style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.heroKicker}>ATELIER COUTURE 2026</Text>
        <Text style={styles.heroTitle}>Timeless Gold, Sculpted for Today</Text>
        <TouchableOpacity style={styles.heroBtn} onPress={() => router.push('/(tabs)/search')}>
          <Text style={styles.heroBtnText}>SHOP COLLECTIONS</Text>
        </TouchableOpacity>
      </View>

      {rates.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.ticker}>
          {rates.slice(0, 4).map((r: { purity: string; metalType: string; ratePerGram: number }) => (
            <Text key={`${r.metalType}-${r.purity}`} style={styles.tickerText}>
              {r.purity} {r.metalType}: {formatINR(r.ratePerGram)}/g   •   
            </Text>
          ))}
        </ScrollView>
      )}

      <Text style={styles.sectionTitle}>Signature Creations</Text>
      <View style={styles.grid}>
        {products.map((p: { id: string; slug: string; name: string; mainImageUrl: string; sellingPrice: number; purity: string }) => (
          <TouchableOpacity key={p.id} style={styles.card} onPress={() => router.push(`/product/${p.slug}`)}>
            <Image source={{ uri: p.mainImageUrl }} style={styles.cardImg} />
            <Text style={styles.cardMeta}>{p.purity} GOLD</Text>
            <Text numberOfLines={1} style={styles.cardTitle}>{p.name}</Text>
            <Text style={styles.cardPrice}>{formatINR(p.sellingPrice)}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2' },
  hero: { backgroundColor: '#092522', padding: 28, paddingVertical: 40 },
  heroKicker: { color: '#B99A62', fontSize: 10, letterSpacing: 3, marginBottom: 8 },
  heroTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '500', marginBottom: 20 },
  heroBtn: { backgroundColor: '#0D5759', paddingVertical: 12, paddingHorizontal: 24, alignSelf: 'flex-start' },
  heroBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  ticker: { backgroundColor: '#FFFFFF', paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: '#E8E7DF' },
  tickerText: { fontSize: 11, color: '#0D5759', fontWeight: '600' },
  sectionTitle: { fontSize: 22, color: '#252D2A', padding: 16, fontWeight: '500' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, justifyContent: 'space-between' },
  card: { width: '48%', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', marginBottom: 14, padding: 10 },
  cardImg: { width: '100%', height: 160, backgroundColor: '#FBF8F2', marginBottom: 8 },
  cardMeta: { fontSize: 9, color: '#B99A62', letterSpacing: 1.2 },
  cardTitle: { fontSize: 14, color: '#0D5759', marginTop: 2, fontWeight: '500' },
  cardPrice: { fontSize: 13, color: '#252D2A', marginTop: 4, fontWeight: '700' },
});
