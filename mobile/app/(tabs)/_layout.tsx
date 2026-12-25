import { Tabs } from 'expo-router';
import { Home, Grid, Search, ShoppingBag, User } from 'lucide-react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#0D5759',
        tabBarInactiveTintColor: '#75817C',
        tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: '#E8E7DF' },
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: '#0D5759',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Arnika', tabBarIcon: ({ color }) => <Home size={20} color={color} /> }} />
      <Tabs.Screen name="categories" options={{ title: 'Categories', tabBarIcon: ({ color }) => <Grid size={20} color={color} /> }} />
      <Tabs.Screen name="search" options={{ title: 'Search', tabBarIcon: ({ color }) => <Search size={20} color={color} /> }} />
      <Tabs.Screen name="cart" options={{ title: 'Bag', tabBarIcon: ({ color }) => <ShoppingBag size={20} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Account', tabBarIcon: ({ color }) => <User size={20} color={color} /> }} />
    </Tabs>
  );
}
