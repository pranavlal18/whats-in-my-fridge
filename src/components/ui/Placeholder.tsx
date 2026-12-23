import { View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';

export default function PlaceholderScreen({ label }: { label: string }) {
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <AppText variant="h2">{label}</AppText>
        <AppText variant="caption" color="#858B86">
          Being built in the next stage
        </AppText>
      </View>
    </Screen>
  );
}
