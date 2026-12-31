// Neljän ravintolan aiemmat kuvat: käytössä, kun TRIAL_LOOK (lib/trialLook.js) on pois,
// ja etusivun versiossa /kokeilu2 (lib/homeTrial.js).
export const EARLIER_PICTURES = {
  mcdonalds:
    'https://tb-static.uber.com/prod/image-proc/processed_images/80b8b1fc8fc45837929d905c5fd2666c/5e48b5818af0117f322d7c4ae77977a8.jpeg',
  maido: 'https://imageproxy.wolt.com/assets/6968c27738b41bac5ad3f942',
  marmara: 'https://imageproxy.wolt.com/assets/6735db0c9a62d71e30a74cfa',
  kalakukko: 'https://images.pexels.com/photos/12118979/pexels-photo-12118979.jpeg?auto=compress&w=1260&h=750&dpr=1',
}

const BY_NAME = [
  [/^mcdonald/i, EARLIER_PICTURES.mcdonalds],
  [/^maido/i, EARLIER_PICTURES.maido],
  [/^marmara/i, EARLIER_PICTURES.marmara],
  // Kuvakaappauksen kuva; TRIAL_LOOKin varakuva on yllä oleva Pexelsin ilmainen.
  [/kalakukko/i, 'https://imageproxy.wolt.com/assets/686cc6ce6155cf1e51168479'],
]

export function withEarlierPicture(restaurant) {
  const found = BY_NAME.find(([name]) => name.test(restaurant.name ?? ''))
  return found ? { ...restaurant, image_url: found[1], image_position: undefined } : restaurant
}
