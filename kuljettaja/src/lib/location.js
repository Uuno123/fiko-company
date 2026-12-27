import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import * as Location from 'expo-location'

// Kuljettajan sijainti, kun sovellus on auki.
// status: 'loading' | 'ok' | 'denied' | 'error', position: { lat, lng, course } tai null.
// course = ajosuunta asteina, null paikallaan ollessa.
export function useLocation() {
  const [state, setState] = useState({ status: 'loading', position: null })
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    let cancelled = false
    let watcher = null

    async function start() {
      try {
        const permission = await Location.requestForegroundPermissionsAsync()
        if (cancelled) return
        if (!permission.granted) {
          setState({ status: 'denied', position: null })
          return
        }
        watcher = await Location.watchPositionAsync(
          // Tiheästi, jotta kartta seuraa ajoa sulavasti. Paikallaan ei tule päivityksiä.
          { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 1000 },
          ({ coords }) => {
            const course = coords.speed > 1 && coords.heading >= 0 ? Math.round(coords.heading) : null
            if (!cancelled) setState({ status: 'ok', position: { lat: coords.latitude, lng: coords.longitude, course } })
          },
        )
        if (cancelled) watcher.remove()
      } catch {
        if (!cancelled) setState((current) => ({ ...current, status: 'error' }))
      }
    }

    start()
    return () => {
      cancelled = true
      watcher?.remove()
    }
  }, [attempt])

  // Lupa on voitu antaa puhelimen asetuksissa: kokeillaan uudelleen paluussa.
  const failed = state.status === 'denied' || state.status === 'error'
  useEffect(() => {
    if (!failed) return undefined
    const subscription = AppState.addEventListener('change', (next) => next === 'active' && retry())
    return () => subscription.remove()
  }, [failed, retry])

  return { ...state, retry }
}
