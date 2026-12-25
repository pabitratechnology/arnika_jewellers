import { useState } from 'react';
import { View, TextInput, ScrollView, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, formatINR } from '../../src/services/api';

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [q, setQ] = useState('');

  const { data: products = [] } = useQuery({
    queryKey: ['mobile-search', q, params.category],
    queryFn: async () => (await api.get(`/products?q=${encodeURIComponent(q)}&category=${params.category || ''}`)).data.data,
  });

  return (
    <View style={styles.container}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search jewellery, SKU, or collection..."
        style={styles.input}
      />
      <ScrollView>
        {products.map((p: { id: string; slug: string; name: string; mainImageUrl: string; sellingPrice: number; purity: string }) => (
          <TouchableOpacity key={p.id} style={styles.item} onPress={() => router.push(`/product/${p.slug}`)}>
            <Image source={{ uri: p.mainImageUrl }} style={styles.img} />
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{p.name}</Text>
              <Text style={styles.sub}>{p.purity} • {formatINR(p.sellingPrice)}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2', padding: 16 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 12, marginBottom: 14, fontSize: 13 },
  item: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', padding: 12, marginBottom: 10, alignItems: 'center' },
  img: { width: 56, height: 56, marginRight: 12 },
  title: { fontSize: 14, fontWeight: '600', color: '#252D2A' },
  sub: { fontSize: 12, color: '#0D5759', marginTop: 4 },
});
