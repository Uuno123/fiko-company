import { useEffect, useImperativeHandle, useRef } from 'react'
import { MAP_HTML } from '../lib/mapHtml'

// Selaimen esikatselu: WebView ei toimi selaimessa, joten sama kartta iframessa.
export default function CourierMap({ ref, position, online, dim = false, restaurants, route = null, bottom = 0, top = 0, onMessage }) {
  const frame = useRef(null)
  const map = () => frame.current?.contentWindow?.bidropMap
  const sync = () => map()?.sync({ position, online, dim, restaurants, route, bottom, top })

  const load = () => {
    frame.current.contentWindow.onBidropMessage = (message) => onMessage?.(JSON.parse(message))
    sync()
  }

  useImperativeHandle(ref, () => ({ center: () => map()?.center(), cover: (height, end) => map()?.cover(height, end) }), [])
  useEffect(() => {
    sync()
  })

  return (
    <iframe ref={frame} title="Kartta" srcDoc={MAP_HTML} onLoad={load} style={{ border: 0, width: '100%', height: '100%' }} />
  )
}
