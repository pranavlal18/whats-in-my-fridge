import { Redirect } from 'expo-router';
import { useAppStore } from '@/store/appStore';

/** Entry gate: onboarding for new users, the tab experience afterwards. */
export default function Index() {
  const onboarded = useAppStore((s) => s.onboarded);
  return <Redirect href={onboarded ? '/home' : '/onboarding'} />;
}
