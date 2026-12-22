import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import './PromoCarousel.css'

// Etusivun promobannerit vaakakarusellina (käyttäjän speksi 8.11.2026).
// items: [{ id, image, alt, title, description, sponsored, href }]
// Yksi kortti kerrallaan näkyvissä (scroll-snap), koko kortti on linkki.
// Kortit vaihtuvat itsestään AUTOPLAY_MS välein ja lopusta palataan alkuun;
// ei liikettä, kun sormi/hiiri on päällä, sivu on taustalla tai käyttäjä on
// pyytänyt vähemmän liikettä.
const AUTOPLAY_MS = 4500

function isInternal(href) {
  return typeof href === 'string' && href.startsWith('/')
}

export default function PromoCarousel({ items = [], ariaLabel = 'Nostot' }) {
  const trackRef = useRef(null)
  const pausedRef = useRef(false)

  useEffect(() => {
    if (items.length < 2) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = setInterval(() => {
      const track = trackRef.current
      if (!track || pausedRef.current || document.hidden) return
      // Yhden dian verran (työpöydällä useampi dia näkyy rinnakkain).
      const step = track.querySelector('.promo-carousel__slide')?.offsetWidth || track.clientWidth
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2
      track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + step, behavior: 'smooth' })
    }, AUTOPLAY_MS)
    return () => clearInterval(timer)
  }, [items.length])

  if (items.length === 0) return null

  const pause = () => (pausedRef.current = true)
  const resume = () => (pausedRef.current = false)

  return (
    <section className="promo-carousel" aria-label={ariaLabel}>
      <div
        className="promo-carousel__track"
        ref={trackRef}
        onMouseEnter={pause}
        onMouseLeave={resume}
        onTouchStart={pause}
        onTouchEnd={resume}
        onFocus={pause}
        onBlur={resume}
      >
        {items.map((item) => {
          // Mainosbanneri (video tai valmis mainoskuva adImage): media kokonaan
          // näkyvissä, teksti vasemmalla tummana ilman varjostusta.
          // Valmis bannerikuva reunasta reunaan (käyttäjä 22.12.2026): ei
          // tummennusta eikä sivuston tekstejä, kaikki teksti on kuvassa.
          const content = item.banner ? (
            <img className="promo-carousel__img promo-carousel__img--banner" src={item.banner} alt={item.alt ?? ''} loading="lazy" />
          ) : item.video || item.adImage ? (
            <>
              {item.adImage ? (
                <img
                  className="promo-carousel__img promo-carousel__img--ad"
                  src={item.adImage}
                  alt={item.alt}
                />
              ) : (
              <video
                className="promo-carousel__img promo-carousel__img--ad"
                src={item.video}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                aria-label={item.alt}
              />
              )}
              <div className="promo-carousel__text promo-carousel__text--video">
                {item.label && <span className="promo-carousel__vlabel">{item.label}</span>}
                <h3 className="promo-carousel__vtitle">{item.title}</h3>
                {item.description && <p className="promo-carousel__vdesc">{item.description}</p>}
                {item.cta && (
                  <span className="promo-carousel__vcta">
                    {item.cta}
                    <span aria-hidden="true">→</span>
                  </span>
                )}
              </div>
              {item.sponsored && <span className="promo-carousel__vsponsored">Sponsoroitu</span>}
            </>
          ) : (
            <>
              <img className="promo-carousel__img" src={item.image} alt={item.alt ?? ''} loading="lazy" />
              <div className="promo-carousel__shade" aria-hidden="true" />
              <div className="promo-carousel__text">
                <span className="promo-carousel__label">Ravintola</span>
                <h3 className="promo-carousel__title">{item.title}</h3>
                {item.description && <p className="promo-carousel__desc">{item.description}</p>}
                {item.sponsored && <span className="promo-carousel__sponsored">Sponsoroitu</span>}
              </div>
            </>
          )
          return (
            <div className={`promo-carousel__slide${item.light ? ' promo-carousel__slide--light' : ''}${item.banner ? ' promo-carousel__slide--banner' : ''}`} key={item.id}>
              {/* Ilman hrefiä kortti ei ole linkki (mainostetut ravintolat eivät
                  vielä ole palvelussa, käyttäjän pyyntö 10.11.2026). */}
              {!item.href ? (
                <div className="promo-carousel__card">{content}</div>
              ) : isInternal(item.href) ? (
                <Link to={item.href} className="promo-carousel__card">
                  {content}
                </Link>
              ) : (
                <a href={item.href} className="promo-carousel__card">
                  {content}
                </a>
              )}
              {item.banner && item.sponsored && <span className="promo-carousel__below">Sponsoroitu</span>}
            </div>
          )
        })}
      </div>
    </section>
  )
}
