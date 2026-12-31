import { TRIAL_LOOK } from './trialLook.js'

// McDonald'sin kortin kuva (käyttäjä 31.12.2026). McDonald'sin oma mainoskuva on
// kokeilussa (lib/trialLook.js): ennen avausta tarvitaan lupa.
export const MCDONALDS_ID = 'b42ac227-e8eb-4086-8de4-f2d7043465fd'
export const MCDONALDS_IMAGE = TRIAL_LOOK
  ? 'https://s7d1.scene7.com/is/image/mcdonalds/fc-half-irish-beef-best:1-2-full-bleed-tile-desktop?wid=1200&hei=521&resmode=sharp2'
  : 'https://tb-static.uber.com/prod/image-proc/processed_images/80b8b1fc8fc45837929d905c5fd2666c/5e48b5818af0117f322d7c4ae77977a8.jpeg'

// Tietokannasta tulevalle ravintolalle sama kuva kuin esittelytiedoissa.
export const withMcdonaldsImage = (r) => (r.id === MCDONALDS_ID ? { ...r, image_url: MCDONALDS_IMAGE } : r)

// Leveä kuva täyttää ravintolasivun yläosan korkeuden mukaan.
export const MCDONALDS_BANNER = TRIAL_LOOK ? { '--rp-banner-size': 'auto 108%', '--rp-banner-pos': '50% 40%' } : {}
