import { View } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular'
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium'
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold'
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold'
import { Button, Message } from '../components/ui'
import { SessionProvider, useSession } from '../lib/session'
import { colors } from '../theme'

SplashScreen.preventAutoHideAsync().catch(() => {})
SystemUI.setBackgroundColorAsync(colors.white).catch(() => {})

export default function RootLayout() {
  const [loaded, error] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold })
  return (
    <SessionProvider>
      <Screens ready={loaded || Boolean(error)} />
    </SessionProvider>
  )
}

function Screens({ ready }) {
  const { status, retry, signOut } = useSession()
  if (!ready || status === 'loading') return null

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }} onLayout={() => SplashScreen.hide()}>
      <StatusBar style="dark" />
      {status === 'error' ? (
        <Message title="Ei yhteyttä" text="Tietojasi ei saatu haettua. Tarkista netti ja yritä uudelleen.">
          <Button title="Yritä uudelleen" onPress={retry} />
        </Message>
      ) : status === 'not-courier' ? (
        <Message title="Et ole vielä kuljettaja" text="Tällä tilillä ei ole hyväksyttyä kuljettajaa.">
          <Button title="Tarkista uudelleen" onPress={retry} />
          <Button title="Kirjaudu ulos" light onPress={signOut} />
        </Message>
      ) : (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.white } }}>
          <Stack.Protected guard={status === 'ready'}>
            <Stack.Screen name="index" />
            <Stack.Screen name="keikat" />
            <Stack.Screen name="keikka/[id]" />
            <Stack.Screen name="ansiot" />
            <Stack.Screen name="ansiot/[alku]" />
            <Stack.Screen name="arvostelut" />
            <Stack.Screen name="arvostelut/[arvostelu]" />
            <Stack.Screen name="profiili" />
            <Stack.Screen name="profiili/[osa]" />
            <Stack.Screen name="profiili/muuta/[kentta]" />
            <Stack.Screen name="tilastot" />
            <Stack.Screen name="julkinen" />
            <Stack.Screen name="tuki" />
            <Stack.Screen name="tuki/[aihe]" />
          </Stack.Protected>
          <Stack.Protected guard={status === 'signed-out'}>
            <Stack.Screen name="kirjaudu" />
          </Stack.Protected>
        </Stack>
      )}
    </View>
  )
}
