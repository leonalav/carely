import { DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Intro } from '@/components/intro';
import { ElderProvider } from '@/data/elder-context';
import { useAiConfig } from '@/lib/ai';
import { connect } from '@/lib/store';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMMono_500Medium,
    ...MaterialIcons.font,
    ...MaterialCommunityIcons.font,
  });

  const ready = loaded || !!error;
  const { config } = useAiConfig();

  // Sync with the Carely server whenever the AI connection points at one.
  useEffect(() => {
    connect();
  }, [config.baseUrl]);
  const [intro, setIntro] = useState(true);

  // The intro draws the same cream background and mark as the native splash,
  // so hide the splash as soon as the intro is on screen.
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      {ready ? (
        <ElderProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />
        </ElderProvider>
      ) : null}
      {intro ? <Intro ready={ready} onDone={() => setIntro(false)} /> : null}
    </View>
  );
}
