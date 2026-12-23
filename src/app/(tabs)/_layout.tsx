import { Tabs } from 'expo-router';
import { AppTabBar } from '@/components/navigation/AppTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <AppTabBar {...props} />}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="fridge" />
      <Tabs.Screen name="recipes" />
      <Tabs.Screen name="plan" />
      <Tabs.Screen name="shopping" />
    </Tabs>
  );
}
