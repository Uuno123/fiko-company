import { useEffect } from 'react'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'

const TAG = 'ajo'

// Näyttö ei sammu, kun tämä on käytössä. Jos puhelin ei salli sitä, ajo jatkuu
// normaalisti.
export function useScreenAwake() {
  useEffect(() => {
    activateKeepAwakeAsync(TAG).catch(() => {})
    return () => {
      Promise.resolve()
        .then(() => deactivateKeepAwake(TAG))
        .catch(() => {})
    }
  }, [])
}
