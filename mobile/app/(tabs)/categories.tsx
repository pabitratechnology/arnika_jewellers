import { ScrollView, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api } from '../../src/services/api';

export default function CategoriesScreen() {
  const router = useRouter();
  const { data: categories = [] } = useQuery({
    queryKey: ['mobile-categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  return (
    <ScrollView style={styles.container}>
      {categories.map((c: { id: string; name: string; slug: string; imageUrl?: string }) => (
        <TouchableOpacity key={c.id} style={styles.row} onPress={() => router.push({ pathname: '/(tabs)/search', params: { category: c.slug } })}>
          <Image source={{ uri: c.imageUrl || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=300&q=80' }} style={styles.img} />
          <Text style={styles.name}>{c.name}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBF8F2', padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E7DF', marginBottom: 12, padding: 12 },
  img: { width: 60, height: 60, marginRight: 16 },
  name: { fontSize: 16, color: '#0D5759', fontWeight: '500' },
});
