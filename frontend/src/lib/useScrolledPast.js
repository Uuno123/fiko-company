import { useEffect, useState } from 'react'

// true, kun elementti on vierinyt puhelimen logorivin (56 px) alle.
export function useScrolledPast(ref) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.bottom <= 56),
      { rootMargin: '-56px 0px 0px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return past
}
