import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { useScrolledPast } from '../lib/useScrolledPast.js'
import './PhoneShortcuts.css'

// VÄLIAIKAINEN: Bolt Foodin kuvat (trial) vain omalla koneella kokeilua varten,
// kunnes käyttäjä tilaa omat suunnittelijalta (31.12.2026). Julkaistussa
// versiossa käytetään vain omaa kuvaa (image); ilman sitä pilleriä ei näytetä.
const DEV = import.meta.env.DEV
const trial = (file) =>
  DEV ? `https://images.bolt.eu/delivery_eater/shortcut_new_visuals/Global%20Shortcuts%20List/${file}.png` : null

const SHORTCUTS = [
  { label: 'Ravintolat', to: '/haku?q=Kaikki+ravintolat', image: '/ravintolat-pilleri-1.webp', trial: trial('Restaurants') },
  // Ruokalajit omilla piirroksilla, myös julkaistussa versiossa.
  ...FLAT_CATEGORY_TILES.map(({ label, href, icon }) => ({ label, to: href, image: icon })),
  // Kauppoja ei ole vielä, joten nämä pillerit eivät vie mihinkään (to puuttuu).
  { label: 'Kaupat', trial: trial('Stores') },
  { label: 'Elintarvikkeet', trial: trial('Groceries') },
  { label: 'Alkoholi', trial: trial('Alcohol') },
  { label: 'Kukat', trial: trial('Flowers') },
  { label: 'Elektroniikka', trial: trial('Electronics') },
  { label: 'Lelut ja pelit', trial: trial('Toys%20&%20games') },
].filter((item) => item.trial ?? item.image)

// Kaksi riviä vuorotellen; molemmat vierivät yhdessä.
const ROWS = [0, 1].map((row) => SHORTCUTS.filter((_, index) => index % 2 === row)).filter((row) => row.length > 0)

function Pill({ item, className, hidden = false }) {
  const Tag = item.to ? Link : 'span'
  return (
    <Tag className={className} {...(item.to ? { to: item.to, tabIndex: hidden ? -1 : undefined } : {})}>
      <img src={item.trial ?? item.image} alt="" />
      {item.label}
    </Tag>
  )
}

export default function PhoneShortcuts() {
  const ref = useRef(null)
  // Vieritettäessä pillerit kulkevat mukana yhtenä matalana rivinä logorivin
  // alla (käyttäjä 31.12.2026). Tyylit Home.css (.home-pills).
  const stuck = useScrolledPast(ref)

  return (
    <>
      <section ref={ref}>
        <h2 className="phone-shortcuts__title">Kaikkee hyvvee</h2>
        <nav className="phone-shortcuts" aria-label="Pikavalinnat">
          {ROWS.map((row) => (
            <div key={row[0].label} className="phone-shortcuts__row">
              {row.map((item) => (
                <Pill key={item.label} item={item} className="phone-shortcuts__pill" />
              ))}
            </div>
          ))}
        </nav>
      </section>
      <nav className={`home-pills${stuck ? ' is-visible' : ''}`} aria-label="Pikavalinnat vieritettäessä" aria-hidden={!stuck}>
        {SHORTCUTS.map((item) => (
          <Pill key={item.label} item={item} className="home-pills__pill phone-shortcuts__mini" hidden={!stuck} />
        ))}
      </nav>
    </>
  )
}
