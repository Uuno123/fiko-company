import { useEffect, useImperativeHandle, useRef } from 'react'
import { Linking, StyleSheet, Text, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { CENTER_SCRIPT, MAP_HTML, coverScript, hasMapToken, syncScript } from '../lib/mapHtml'
import { colors, fonts } from '../theme'

// baseUrl antaa kartalle oikean alkuperän: ilman sitä Androidin verkkonäkymä
// estää Mapboxin taustasäikeet ja tallennuksen.
const MAP_SOURCE = { html: MAP_HTML, baseUrl: 'https://bidrop.local/' }

// Kartta puhelimessa. Selaimen versio on CourierMap.web.jsx.
// ref.center() siirtää kartan omaan sijaintiin. onMessage: { id, meters } on ajomatkaa
// jäljellä seuraavaan pysähdykseen, { id, legs } tarjouksen reitin osuudet, { drawn } kartta näkyy. ref.cover(korkeus, loppu): paneelia vedetään.
export default function CourierMap({ ref, position, online, dim = false, restaurants, route = null, bottom = 0, top = 0, onMessage }) {
  const web = useRef(null)
  const script = syncScript({ position, online, dim, restaurants, route, bottom, top })

  useImperativeHandle(ref, () => ({
    center: () => web.current?.injectJavaScript(CENTER_SCRIPT),
    cover: (height, end) => web.current?.injectJavaScript(coverScript(height, end)),
  }), [])
  useEffect(() => {
    web.current?.injectJavaScript(script)
  }, [script])

  if (!hasMapToken) return <Text style={styles.missing}>Kartta tulee tähän, kun Mapbox-avain on lisätty.</Text>

  return (
    <View style={styles.fill}>
      <WebView
        ref={web}
        source={MAP_SOURCE}
        originWhitelist={['*']}
        style={styles.fill}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        onMessage={({ nativeEvent }) => onMessage?.(JSON.parse(nativeEvent.data))}
        // Tila on voinut muuttua ennen kuin kartta ehti latautua.
        onLoadEnd={() => web.current?.injectJavaScript(script)}
        // Tekijätietojen linkit selaimeen, ettei kartta vaihdu verkkosivuksi.
        onShouldStartLoadWithRequest={({ url }) => {
          if (!url.startsWith('http') || url.startsWith(MAP_SOURCE.baseUrl)) return true
          Linking.openURL(url).catch(() => {})
          return false
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#f2f3f5' },
  missing: {
    flex: 1,
    paddingTop: 170,
    paddingHorizontal: 48,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: colors.gray,
    backgroundColor: '#f2f3f5',
  },
})
