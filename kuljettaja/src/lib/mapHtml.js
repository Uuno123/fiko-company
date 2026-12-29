import { ICON_PATHS } from '../components/SolidIcon'

// Mapbox-kartta verkkonäkymän sisällä (käyttäjän valinta 27.12.2026): toimii
// myös Expo Gossa. HTML ladataan kerran, koska jokainen lataus kuluttaa Mapboxin
// ilmaista kiintiötä; muutokset viedään window.bidropMap-funktioilla.
const TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? ''
const MAPBOX = 'https://api.mapbox.com/mapbox-gl-js/v3.37.1'
const KUOPIO = [27.677, 62.8924]
const ZOOM = 15.6
const PITCH = 50

// Vain julkinen avain (pk.) saa mennä sovellukseen.
export const hasMapToken = TOKEN.startsWith('pk.')

// "<" pois, ettei mikään merkkijono voi sulkea script-tagia.
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c')

// Mapboxin omat värit (käyttäjä 27.12.2026: "laita värit karttaan"): vesi, puistot
// ja isot tiet erottuvat. Talot ja puut 3D:nä ("laita 3d kartta").
// Kaikki oikeat paikat ikoneineen kuten Google Mapsissa (käyttäjä 28.12.2026):
// Mapboxin omat, joten ne kuuluvat karttalataukseen. Pysäkit eivät näy.
const STYLE_CONFIG = {
  basemap: {
    theme: 'default',
    lightPreset: 'day',
    show3dObjects: true,
    showPointOfInterestLabels: true,
    densityPointOfInterestLabels: 5,
    backgroundPointOfInterestLabels: 'circle',
    showTransitLabels: false,
  },
}

export const MAP_HTML = `<!doctype html>
<html lang="fi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${MAPBOX}/mapbox-gl.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@600&display=swap">
<script src="${MAPBOX}/mapbox-gl.js"></script>
<style>
  html, body, #map { margin: 0; width: 100%; height: 100%; background: #f2f3f5; overflow: hidden; }
  /* Logo ja tekijätiedot ovat Mapboxin ehto: ne jäävät paneelin yläpuolelle, vierekkäin. */
  .mapboxgl-ctrl-bottom-left { display: flex; flex-direction: row-reverse; align-items: center; left: 14px; bottom: calc(4px + var(--covered, 0px)); transition: bottom .38s ease-in-out; }
  .dragging .mapboxgl-ctrl-bottom-left { transition: none; }
  .mapboxgl-ctrl-bottom-left .mapboxgl-ctrl { margin: 0 6px 0 0; }
  /* Himmennys talojen päälle, merkkien alle. */
  .shade { position: absolute; inset: 0; background: #14150f; opacity: 0; pointer-events: none; }
  .wave { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .dim .shade { opacity: .12; }
  .shop { width: 12px; height: 12px; box-sizing: border-box; border: 2px solid #fff; border-radius: 50%; background: #111; }
  .me { width: 24px; height: 24px; }
  .me i { position: absolute; inset: 0; box-sizing: border-box; border-radius: 50%; background: #111; }
  .me i + i { border: 4px solid #fff; box-shadow: 0 2px 8px rgba(0, 0, 0, .3); }
  .me i:first-child { opacity: 0; }
  /* Rengas vain keikkaa odottaessa: reitin päällä se veisi huomion. */
  .online:not(.has-route) .me i:first-child { animation: pulse 2.2s ease-out infinite; }
  .pin { display: grid; width: 36px; height: 36px; box-sizing: border-box; border: 3px solid #fff; border-radius: 50%; background: #111; box-shadow: 0 2px 8px rgba(0, 0, 0, .3); color: #fff; place-items: center; }
  .pin svg { width: 17px; height: 17px; }
  .spot { width: 36px; height: 36px; }
  /* Uusi tarjous kuten Woltilla (käyttäjän kuva 28.12.2026): rengas ravintolalle ja
     asiakkaalle musta talo. Kuplat (ruoan valmistuminen, asiakkaan alue) asettuvat
     siihen kohtaan, jossa ne eivät peitä reittiä (placeLabels). */
  .stop { width: 26px; height: 26px; box-sizing: border-box; border: 5px solid #111; border-radius: 50%; background: #fff; box-shadow: 0 1px 5px rgba(0, 0, 0, .25); }
  .bubble { position: absolute; display: flex; box-sizing: border-box; height: 36px; padding-right: 14px; border-radius: 18px; background: #fff; box-shadow: 0 2px 8px rgba(0, 0, 0, .22); color: #111; font: 600 14px/36px Manrope, system-ui, sans-serif; white-space: nowrap; opacity: 0; transition: opacity .15s; }
  .bubble.placed { opacity: 1; }
  .bubble::after { position: absolute; width: 10px; height: 10px; margin: -5px; background: #fff; content: ''; transform: rotate(45deg); }
  .bubble.above::after { top: calc(100% - 1px); left: var(--tail); }
  .bubble.below::after { top: 1px; left: var(--tail); }
  .bubble.right::after { top: 50%; left: 1px; }
  .bubble.left::after { top: 50%; left: calc(100% - 1px); }
  .bubble.area, .bubble.plain { padding-left: 14px; }
  .home svg { width: 19px; height: 19px; fill: #fff; }
  .bubble i { display: grid; width: 36px; height: 36px; margin-right: 9px; border-radius: 50%; background: #111; place-items: center; }
  .bubble svg { width: 18px; height: 18px; }
  .me b { display: none; position: absolute; inset: -4px; border-radius: 50%; background: #111; box-shadow: 0 2px 6px rgba(0, 0, 0, .3); place-items: center; }
  .me b svg { width: 19px; height: 19px; fill: #fff; }
  .has-offer .me b { display: grid; }
  .has-offer .me i { display: none; }
  .number { color: #fff; font: 700 16px/1 system-ui, sans-serif; }
  /* Kaksi reittiä: kauppa on ravintola ja talo asiakas, molemmat reitin värillä. */
  .pin.small { width: 30px; height: 30px; background: var(--color); }
  .pin.small svg { width: 16px; height: 16px; }
  /* Keikka, joka ei ole valittuna. */
  .pin.faint { width: 24px; height: 24px; border-width: 2px; box-shadow: none; font-size: 13px; opacity: .55 !important; }
  .pin.faint svg { width: 13px; height: 13px; }
  /* Vain oma sijainti, kun ei olla ajossa (käyttäjä 28.12.2026). */
  .has-route .shop, .dim .shop { display: none; }
  @keyframes pulse { from { opacity: .45; transform: scale(1); } 60% { opacity: .16; } to { opacity: 0; transform: scale(6); } }
  @media (prefers-reduced-motion: reduce) { .online:not(.has-route) .me i:first-child { animation: none; } }
</style>
</head>
<body>
<div id="map"></div>
<script>
  mapboxgl.accessToken = ${json(TOKEN)};
  const map = new mapboxgl.Map({
    container: 'map', style: 'mapbox://styles/mapbox/standard', config: ${json(STYLE_CONFIG)}, language: 'fi',
    center: ${json(KUOPIO)}, zoom: 14, pitch: ${PITCH}, maxZoom: 18, projection: 'mercator',
    dragRotate: false, pitchWithRotate: false, attributionControl: false,
  });
  // Kahdella sormella voi kallistaa karttaa, mutta pohjoinen pysyy ylhäällä.
  map.touchZoomRotate.disableRotation();
  map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left');

  // bottom: näin paljon paneeli peittää kartan alareunasta. auto: kartta kohdistuu
  // itse, kunnes kuljettaja siirtää sitä sormella.
  // buttons: kartan yläkulmien napit peittävät tämän verran.
  let bottom = 0, buttons = 0, auto = true, lastPoint = '';
  let me = null, position = null, shopKey = '', shops = [];
  const dot = (className, inner) => {
    const element = document.createElement('div');
    element.className = className;
    element.innerHTML = inner || '';
    return element;
  };
  const shade = dot('shade');
  map.getCanvas().after(shade);
  // Kun kuljettaja ei ole ajossa, kartta on harmaa ja himmeä (käyttäjä 28.12.2026).
  let dim = false;
  const setTheme = () => styleReady && map.setConfigProperty('basemap', 'theme', dim ? 'monochrome' : 'default');
  // Väri leviää kuljettajan sijainnista koko kartalle, kun ajo alkaa, ja harmaa
  // samoin, kun se loppuu (käyttäjä 28.12.2026). Vanhasta kartasta otetaan kuva,
  // väri vaihtuu sen alla ja kuvaan aukeaa kasvava reikä. Liike on vain kuvassa,
  // joten itse karttaa ei piirretä uudelleen joka hetki.
  const WAVE_MS = 1100, WAVE_EDGE = 90;
  let wave = null;
  function stopWave() {
    if (!wave) return;
    cancelAnimationFrame(wave.frame);
    clearTimeout(wave.timer);
    wave.canvas.remove();
    wave = null;
  }
  function recolor() {
    stopWave();
    const apply = () => { document.body.classList.toggle('dim', dim); setTheme(); };
    if (!me || !styleReady || matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(); return; }
    // Kartan kuvan voi lukea vain heti piirtämisen jälkeen.
    map.once('render', () => {
      stopWave();
      const source = map.getCanvas(), canvas = document.createElement('canvas'), ratio = source.width / source.clientWidth;
      canvas.className = 'wave';
      canvas.width = source.width;
      canvas.height = source.height;
      const paint = canvas.getContext('2d');
      paint.drawImage(source, 0, 0);
      if (document.body.classList.contains('dim')) {
        const { opacity, backgroundColor } = getComputedStyle(shade);
        paint.globalAlpha = Number(opacity);
        paint.fillStyle = backgroundColor;
        paint.fillRect(0, 0, canvas.width, canvas.height);
        paint.globalAlpha = 1;
      }
      paint.globalCompositeOperation = 'destination-out';
      shade.after(canvas);
      wave = { canvas, frame: 0, timer: 0 };
      const mine = wave, from = map.project(me.getLngLat());
      apply();
      const start = () => {
        if (wave !== mine || mine.frame) return;
        clearTimeout(mine.timer);
        const x = from.x * ratio, y = from.y * ratio;
        const far = Math.hypot(Math.max(x, canvas.width - x), Math.max(y, canvas.height - y)) + WAVE_EDGE * ratio;
        const began = performance.now();
        const step = (now) => {
          const k = Math.min(1, Math.max(0, (now - began) / WAVE_MS)), r = Math.max(1, far * (1 - (1 - k) ** 1.7));
          const hole = paint.createRadialGradient(x, y, Math.max(0, r - WAVE_EDGE * ratio), x, y, r);
          hole.addColorStop(0, '#000');
          hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
          paint.fillStyle = hole;
          paint.fillRect(x - r, y - r, r * 2, r * 2);
          if (k === 1) stopWave(); else mine.frame = requestAnimationFrame(step);
        };
        mine.frame = requestAnimationFrame(step);
      };
      // Aalto lähtee, kun uusi väri ja kadunnimet ovat valmiina kuvan alla.
      map.once('idle', start);
      mine.timer = setTimeout(start, 1800);
    });
    map.triggerRepaint();
  }
  // Kuva ei saa jäädä paikalleen, jos kartta liikkuu sen alla.
  ['movestart', 'resize'].forEach((name) => map.on(name, stopWave));
  // Keikan reitti: { stops: [{ lat, lng, label, min }], profile, driving, offer, demo, id, pair, marked }. marked: ravintolalla on
  // keikan värinen kuvake. pair: toinen
  // samaan aikaan tullut tarjous { id, stops, color }. label on
  // merkin numero tai kuva (pickup, dropoff). Ilman profilea vain merkit.
  // Tarjouksissa matka noutoon on harmaa katkoviiva, ajon aikana myöhemmät osuudet pisteviiva.
  const ICONS = ${json({ pickup: ICON_PATHS.shop, dropoff: ICON_PATHS.house })};
  const VEHICLES = ${json({ driving: ICON_PATHS.car, cycling: ICON_PATHS.bike })};
  const SHOP = '<svg viewBox="0 0 24 24"><path fill="#fff" d="${ICON_PATHS.shop}"/></svg>';
  const HOUSE = '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${ICON_PATHS.house}"/></svg>';
  const vehicle = document.createElement('b');
  let route = null, routeKey = 'null', pins = [], legs = [], pairLegs = [], streets = false, styleReady = false;
  const xy = (p) => [p.lng, p.lat];
  function drawLegs() {
    if (!styleReady) return;
    const line = (coordinates, properties) => ({ type: 'Feature', properties, geometry: { type: 'LineString', coordinates } });
    // Valittu tarjous: matka noutoon katkoviivana. Toinen tarjous on haalea viiva sen alla.
    const offer = legs.map((coordinates, leg) => line(coordinates, { kind: leg === 0 ? 'approach' : 'main', color: (route && route.color) || '#111111', offset: route && route.offer ? 3 : 0 }));
    const features = !route || route.driving ? legs.map((coordinates, leg) => line(coordinates, { kind: leg > 0 ? 'later' : 'main', color: '#111111', offset: 0 }))
      : [...pairLegs.map((coordinates) => line(coordinates, { kind: 'other' })), ...offer];
    const data = { type: 'FeatureCollection', features };
    if (map.getSource('gig')) { map.getSource('gig').setData(data); return; }
    map.addSource('gig', { type: 'geojson', data });
    // offset: tarjouksessa viiva on ajosuunnan oikealla puolella, joten samaa katua
    // edestakaisin kulkevat osuudet näkyvät vierekkäin.
    [['other', 'round', { 'line-color': '#777a80', 'line-width': 3.5, 'line-opacity': .85, 'line-offset': 0 }], ['approach', 'butt', { 'line-dasharray': [1.6, 1.1] }], ['later', 'round', { 'line-dasharray': [0.2, 1.8] }], ['main', 'round', {}]].forEach(([kind, cap, paint]) => map.addLayer({
      id: 'gig-' + kind, type: 'line', source: 'gig', slot: 'middle', filter: ['==', ['get', 'kind'], kind],
      layout: { 'line-cap': cap, 'line-join': 'round' },
      paint: { 'line-color': ['get', 'color'], 'line-width': 6, 'line-offset': ['get', 'offset'], ...paint },
    }));
  }
  // Sovellus odottaa tätä: siihen asti kartan päällä on odotusnäkymä (MapWait).
  map.once('load', () => tell(JSON.stringify({ drawn: true })));
  map.on('style.load', () => { styleReady = true; setTheme(); drawLegs(); });
  function fitRoute(duration) {
    const bounds = new mapboxgl.LngLatBounds();
    [xy(position), ...route.stops.map(xy), ...legs.flat()].forEach((point) => bounds.extend(point));
    // Reunoissa on tilaa kuplille ja kartan napeille. Tarjouksen reitti mahtuu pieneenkin väliin.
    const free = map.getContainer().clientHeight - bottom;
    // Valitun keikan auto, nouto ja toimitus kokonaan nappien, kortin ja paneelin väliin.
    // Kun tila on matala, logon vieressä on tilaa enemmän kuin sen yläpuolella.
    const room = free - buttons, low = room < 170;
    const padding = route.offer ? { top: buttons + (route.pair || low ? 24 : Math.min(60, room * .25)), bottom: bottom + (low ? 22 : route.pair ? 54 : Math.min(94, room * .32)), left: low ? 136 : 48, right: 48 } : { top: 40, bottom: 54 + bottom, left: 90, right: 90 };
    // Kuplat näkyvät taas, kun kartta on pysähtynyt (moveend).
    labels.forEach(({ element }) => element.classList.remove('placed'));
    map.fitBounds(bounds, { padding, pitch: 50, bearing: 0, maxZoom: 16, duration });
  }
  // Tarjouksen kuplat: kokeillaan paikkoja merkin ympärillä ja valitaan se, joka peittää
  // vähiten reittiä, merkkejä ja toista kuplaa ja pysyy paneelin yläpuolella.
  let labels = [];
  function placeLabels() {
    if (!route || !route.offer || !labels.length) return;
    const width = map.getContainer().clientWidth, height = map.getContainer().clientHeight - bottom;
    const line = [];
    legs.forEach((leg) => {
      const points = leg.map((point) => map.project(point));
      points.forEach((to, i) => {
        const from = points[i - 1] || to, steps = Math.min(200, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 5)) || 1;
        for (let k = 1; k <= steps; k++) line.push([mix(from.x, to.x, k / steps), mix(from.y, to.y, k / steps)]);
      });
    });
    const boxAt = (marker, r) => { const { x, y } = map.project(marker.getLngLat()); return { marker, box: [x - r, y - r, x + r, y + r] }; };
    // Mapboxin logon pitää näkyä, eikä kupla saa mennä yläkulmien nappien alle.
    const logo = document.querySelector('.mapboxgl-ctrl-bottom-left').getBoundingClientRect();
    const taken = [boxAt(me, 18), ...pins.map((marker) => boxAt(marker, 20)), { marker: null, box: [logo.left, logo.top, logo.right, logo.bottom] }, { marker: null, box: [0, 0, width, buttons + 8] }];
    labels.forEach(({ element, marker, size }) => {
      const at = map.project(marker.getLngLat()), w = element.offsetWidth, h = element.offsetHeight, r = size / 2 + 8;
      const places = [.5, .3, .7, .12, .88].flatMap((k) => [['above', at.x - w * k, at.y - r - h], ['below', at.x - w * k, at.y + r]]);
      places.push(['right', at.x + r, at.y - h / 2], ['left', at.x - r - w, at.y - h / 2]);
      let best = null;
      places.forEach(([side, x, y]) => {
        const hits = (box, gap) => box[0] < x + w + gap && box[2] > x - gap && box[1] < y + h + gap && box[3] > y - gap;
        const outside = Math.max(0, 8 - x) + Math.max(0, x + w + 8 - width) + Math.max(0, 32 - y) + Math.max(0, y + h + 6 - height);
        const cost = outside * 20 + line.filter(([px, py]) => hits([px, py, px, py], 6)).length + taken.filter((item) => item.marker !== marker && hits(item.box, 0)).length * 60;
        if (!best || cost < best.cost) best = { cost, side, x, y };
      });
      // Alue näytetään vain, jos se ei peitä mitään. Valmistumisaika näkyy aina.
      const fits = !element.classList.contains('area') || best.cost === 0;
      element.className = element.dataset.name + (fits ? ' placed ' : ' ') + best.side;
      if (!fits) return;
      element.style.left = best.x - at.x + size / 2 + 'px';
      element.style.top = best.y - at.y + size / 2 + 'px';
      element.style.setProperty('--tail', at.x - best.x + 'px');
      taken.push({ marker: null, box: [best.x, best.y, best.x + w, best.y + h] });
    });
  }
  map.on('moveend', placeLabels);
  document.fonts.ready.then(placeLabels);
  // Reitti tai oma sijainti keskelle sitä kartan osaa, jota paneeli ei peitä.
  function focus(duration) {
    if (route && route.driving) wake();
    else if (route) fitRoute(duration);
    else if (position) map.easeTo({ center: xy(position), zoom: ${ZOOM}, pitch: ${PITCH}, bearing: 0, padding: { bottom }, retainPadding: false, duration });
  }
  map.on('resize', () => auto && focus(0));

  // --- Ajon aikana kartta on lukittu palloon ja kääntyy ajosuuntaan -------------
  // Pallo liukuu mittausten välillä, ja kartta piirretään samalla hetkellä sen
  // mukaan, joten pallo pysyy ruudulla paikallaan.
  const RAD = Math.PI / 180;
  const mix = (a, b, k) => a + (b - a) * k;
  const turn = (from, to) => ((to - from + 540) % 360) - 180;
  // Metrit pisteestä a pisteeseen b: [itään, pohjoiseen].
  const meters = (a, b) => [(b[0] - a[0]) * 111320 * Math.cos(a[1] * RAD), (b[1] - a[1]) * 110540];
  const distance = (a, b) => Math.hypot(...meters(a, b));
  const bearingTo = (a, b) => { const [x, y] = meters(a, b); return (Math.atan2(x, y) / RAD + 360) % 360; };
  let ball = null, glide = null, lastFix = 0, heading = 0, camera = null, frame = 0, lastFrame = 0, touching = false, returnTimer = 0;

  // Piste reitillä näin monta metriä alusta ja suunta siinä kohdassa.
  function along(line, wanted) {
    let left = wanted;
    for (let i = 1; i < line.length; i++) {
      const length = distance(line[i - 1], line[i]);
      if (length >= left && length > 0) {
        const k = left / length;
        return { point: [mix(line[i - 1][0], line[i][0], k), mix(line[i - 1][1], line[i][1], k)], bearing: bearingTo(line[i - 1], line[i]) };
      }
      left -= length;
    }
    return null;
  }
  // Paikallaan ollessa kartta katsoo reitin suuntaan.
  function lookAlongRoute() {
    const ahead = legs[0] && along(legs[0], 25);
    if (ahead) heading = bearingTo(legs[0][0], ahead.point);
  }

  // Ajettu osuus pois viivasta. Palauttaa etäisyyden reitistä metreinä.
  function trimRoute(point) {
    const line = legs[0];
    let best = null, passed = 0;
    for (let i = 1; i < line.length && passed < 300; i++) {
      const [bx, by] = meters(line[i - 1], line[i]), [px, py] = meters(line[i - 1], point);
      const length = Math.hypot(bx, by);
      const k = length ? Math.max(0, Math.min(1, (px * bx + py * by) / (length * length))) : 0;
      const away = Math.hypot(px - bx * k, py - by * k);
      if (!best || away < best.away) best = { away, i, at: [mix(line[i - 1][0], line[i][0], k), mix(line[i - 1][1], line[i][1], k)] };
      passed += length;
    }
    if (best && best.away < 40) {
      legs[0] = [best.at, ...line.slice(best.i)];
      drawLegs();
    }
    return best ? best.away : 0;
  }

  // Sovellukselle matka seuraavaan pysähdykseen: { id, meters }. Vain kun luku muuttuu.
  let lastLeft = '';
  function tellLeft() {
    let meters = 0;
    for (let i = 1; i < legs[0].length; i++) meters += distance(legs[0][i - 1], legs[0][i]);
    const step = meters < 1000 ? 50 : 100;
    const message = JSON.stringify({ id: route.id, meters: meters < 40 ? 0 : Math.max(50, Math.round(meters / step) * step) });
    if (message === lastLeft) return;
    lastLeft = message;
    tell(message);
  }
  function tell(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(message);
    else if (window.onBidropMessage) window.onBidropMessage(message);
  }

  function moveBall(point, course) {
    const now = performance.now();
    if (!ball || distance(ball, point) > 500) { ball = point; glide = null; me.setLngLat(ball); }
    else glide = { from: ball, to: point, start: now, duration: Math.max(300, Math.min(1500, now - lastFix)) };
    lastFix = now;
    if (route && route.driving && legs[0]) {
      const away = trimRoute(ball);
      if (streets) tellLeft();
      if (course == null) lookAlongRoute(); else heading = course;
      if (away > 60) loadRoute(ball, true);
    }
    wake();
  }

  function followBall(now, dt) {
    if (!camera) {
      const center = map.getCenter();
      camera = { start: now, from: [center.lng, center.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), top: 0, bottom: 0 };
    }
    const target = { zoom: 17, pitch: 55, top: (map.getContainer().clientHeight - bottom) * .24, bottom };
    const k = 1 - Math.exp(-dt / 220);
    const enter = Math.min(1, (now - camera.start) / 900), e = enter * enter * (3 - 2 * enter);
    let rest = 1 - enter;
    for (const name in target) {
      camera[name] = mix(camera[name], target[name], k);
      rest = Math.max(rest, Math.abs(camera[name] - target[name]) / (name === 'zoom' ? 1 : 50));
    }
    const left = turn(camera.bearing, heading);
    camera.bearing += left * k;
    map.jumpTo({
      center: [mix(camera.from[0], ball[0], e), mix(camera.from[1], ball[1], e)],
      zoom: camera.zoom, pitch: camera.pitch, bearing: camera.bearing,
      padding: { top: camera.top, bottom: camera.bottom, left: 0, right: 0 }, retainPadding: false,
    });
    return rest < .002 && Math.abs(left) < .1;
  }

  // Piirretään vain, kun jokin liikkuu: paikallaan kartta ei kuluta akkua.
  function draw(now) {
    frame = 0;
    const dt = Math.min(100, now - lastFrame);
    lastFrame = now;
    if (glide) {
      const k = Math.min(1, Math.max(0, (now - glide.start) / glide.duration));
      ball = [mix(glide.from[0], glide.to[0], k), mix(glide.from[1], glide.to[1], k)];
      me.setLngLat(ball);
      if (k === 1) glide = null;
    }
    let still = true;
    if (route && route.driving && auto && !touching) still = followBall(now, dt);
    if (glide || !still) frame = requestAnimationFrame(draw);
  }
  function wake() {
    if (frame || !ball) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(draw);
  }
  function lock() {
    clearTimeout(returnTimer);
    auto = true;
    camera = null;
    focus(500);
  }

  // Karttaa voi katsella sormella. Ajon aikana se palaa palloon itsestään.
  ['dragstart', 'zoomstart', 'pitchstart'].forEach((name) => map.on(name, (event) => {
    if (event.originalEvent) { auto = false; camera = null; }
  }));
  map.getCanvasContainer().addEventListener('pointerdown', () => { touching = true; clearTimeout(returnTimer); });
  ['pointerup', 'pointercancel'].forEach((name) => window.addEventListener(name, () => {
    if (!touching) return;
    touching = false;
    if (auto) wake();
    else if (route && route.driving) returnTimer = setTimeout(lock, 8000);
  }));

  // Esimerkkikeikka: pallo ajaa reittiä 12 m/s ilman, että puhelin liikkuu.
  let demoTimer = 0;
  function startDemo() {
    const line = legs[0].slice();
    let driven = 0;
    clearInterval(demoTimer);
    demoTimer = setInterval(() => {
      driven += 12;
      const next = along(line, driven);
      moveBall(next ? next.point : line[line.length - 1], next && next.bearing);
      if (!next) clearInterval(demoTimer);
    }, 1000);
  }
  // from: matka alkaa tästä.
  function setRoute(next, from) {
    const key = JSON.stringify(next);
    if (key === routeKey || (next && !position)) return;
    routeKey = key;
    pins.forEach((marker) => marker.remove());
    pins = [];
    labels = [];
    legs = [];
    pairLegs = [];
    streets = false;
    route = next;
    auto = true;
    clearTimeout(returnTimer);
    clearInterval(demoTimer);
    if (!route || !route.driving) camera = null;
    document.body.classList.toggle('has-route', Boolean(route));
    document.body.classList.toggle('has-offer', Boolean(route && route.offer));
    if (route && route.offer) vehicle.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + VEHICLES[route.profile] + '"/></svg>';
    if (!route) {
      drawLegs();
      focus(500);
      return;
    }
    const found = [];
    const both = route.pair ? [route, route.pair].flatMap(({ stops, color }, i) => stops.map((stop) => ({ ...stop, color, faint: i > 0 }))) : route.stops;
    pins = both.map((stop) => {
      const icon = ICONS[stop.label] && '<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="' + ICONS[stop.label] + '"/></svg>';
      let element, label = null;
      if (route.pair) {
        const size = 'pin small ' + (stop.faint ? 'faint ' : '');
        element = stop.label === 'dropoff' ? dot(size + 'home', HOUSE) : dot(size + 'food', SHOP);
        element.style.setProperty('--color', stop.color);
      } else if (route.offer) {
        const home = stop.label === 'dropoff';
        element = home ? dot('pin home', HOUSE) : route.marked ? dot('pin food', SHOP) : dot('stop');
        if (home || route.marked) element.style.background = route.color;
        if (stop.min) label = dot(route.marked ? 'bubble plain' : 'bubble', (route.marked ? '' : '<i>' + SHOP + '</i>') + 'Valmis ' + Number(stop.min) + ' min päästä');
        if (stop.area) { label = dot('bubble area'); label.textContent = stop.area; }
        if (label) { label.dataset.name = label.className; element.append(label); }
      } else {
        element = dot('spot');
        element.append(icon ? dot('pin', icon) : dot('pin number', stop.label));
      }
      // Valitun keikan merkit toisen päälle. Alle nollan merkki jäisi karttakuvan taakse.
      if (!stop.faint) element.style.zIndex = 1;
      const marker = new mapboxgl.Marker({ element, anchor: 'center' }).setLngLat(xy(stop)).addTo(map);
      if (label) found.push({ element: label, marker, size: stop.label === 'dropoff' || route.marked ? 36 : 26 });
      return marker;
    });
    labels = found;
    if (!route.profile) {
      drawLegs();
      fitRoute(600);
      return;
    }
    // Suorat viivat heti, katuja pitkin kulkeva reitti kun se on haettu.
    const points = [from, ...route.stops.map(xy)];
    const straight = (list) => list.slice(1).map((point, index) => [list[index], point]);
    legs = straight(points);
    if (route.pair) pairLegs = straight([from, ...route.pair.stops.map(xy)]);
    drawLegs();
    if (route.driving) lookAlongRoute();
    focus(600);
    loadRoute(from);
    if (route.pair) loadPair(from);
  }
  // Reittihaku. Sama tarjouksen reitti haetaan vain kerran, vaikka keikat vaihtavat paikkaa.
  // continue_straight=false: ravintolan pihassa voi kääntyä, eikä reitti jatku sen ohi.
  const fetched = {};
  function directions(points) {
    const url = 'https://api.mapbox.com/directions/v5/mapbox/' + route.profile + '/' + points.map((p) => p.join(',')).join(';') +
      '?geometries=geojson&overview=false&steps=true' + (route.offer ? '&continue_straight=false' : '') + '&access_token=' + mapboxgl.accessToken;
    const load = () => fetch(url).then((response) => response.json());
    if (!route.offer) return load();
    if (!fetched[url]) fetched[url] = load().catch((error) => { delete fetched[url]; throw error; });
    return fetched[url];
  }
  // Vaiheiden rajalla sama piste on kahdesti. Se tekisi viivaan piikin.
  const streetLegs = (data) => data.routes[0].legs.map((leg) => leg.steps.flatMap((step) => step.geometry.coordinates).filter((p, i, all) => !i || p.join() !== all[i - 1].join()));
  function snapPins(markers, lines, stops) {
    markers.forEach((marker, i) => {
      const end = lines[i][lines[i].length - 1];
      if (distance(end, xy(stops[i])) < 60) marker.setLngLat(end);
    });
  }
  const sendLegs = (id, found) => tell(JSON.stringify({ id, legs: found && found.map((leg) => ({ km: leg.distance / 1000, min: leg.duration / 60 })) }));
  // Toisen tarjouksen reitti kaduille. Jos sitä ei saada, suorat viivat jäävät.
  function loadPair(from) {
    const key = routeKey;
    directions([from, ...route.pair.stops.map(xy)])
      .then((data) => {
        if (key !== routeKey) return;
        sendLegs(route.pair.id, data.routes?.[0]?.legs ?? null);
        if (!data.routes?.[0]) return;
        pairLegs = streetLegs(data);
        snapPins(pins.slice(route.stops.length), pairLegs, route.pair.stops);
        drawLegs();
        if (auto) focus(400);
      })
      .catch(() => { if (key === routeKey) sendLegs(route.pair.id, null); });
  }
  // again: kuljettaja on poikennut reitiltä. Uusi haku enintään 20 s välein.
  let loadedAt = 0;
  function loadRoute(from, again) {
    if (again && Date.now() - loadedAt < 20000) return;
    loadedAt = Date.now();
    const key = routeKey;
    // Tarjoukselle reitin oikeat osuudet: { id, legs: [{ km, min }] }. null: reittiä ei saatu.
    const tellLegs = (found) => route && route.offer && sendLegs(route.id, found);
    const points = [from, ...route.stops.map(xy)];
    directions(points)
      .then((data) => {
        if (key !== routeKey) return;
        if (!data.routes?.[0]) { tellLegs(null); return; }
        tellLegs(data.routes[0].legs);
        legs = streetLegs(data);
        streets = true;
        // Tarjouksen merkit reitin päihin kadulle, ettei viiva jatku merkin ohi.
        if (route.offer) snapPins(pins.slice(0, legs.length), legs, route.stops);
        drawLegs();
        if (route.driving) { lookAlongRoute(); tellLeft(); }
        if (auto) focus(400); else placeLabels();
        if (route.demo && !again) startDemo();
      })
      .catch(() => { if (key === routeKey) tellLegs(null); });
  }

  // Paneelin korkeus. Kesken vedon kartta seuraa sormea ilman viivettä.
  let sentBottom = 0;
  function setBottom(height, live) {
    bottom = height;
    document.body.classList.toggle('dragging', live);
    document.body.style.setProperty('--covered', bottom + 'px');
  }

  window.bidropMap = {
    cover(height, end) {
      setBottom(height, !end);
      if (auto && me) focus(end ? 320 : 0);
    },
    center() {
      lock();
    },
    sync(state) {
      document.body.classList.toggle('online', state.online);
      if (dim !== state.dim) { dim = state.dim; recolor(); }
      const key = JSON.stringify(state.restaurants);
      if (key !== shopKey) {
        shopKey = key;
        shops.forEach((marker) => marker.remove());
        shops = state.restaurants.map((p) => new mapboxgl.Marker({ element: dot('shop') }).setLngLat([p.lng, p.lat]).addTo(map));
      }
      // Vedon aikana sovelluksella on vielä vanha korkeus: vain uusi luku otetaan.
      let moved = state.bottom !== sentBottom;
      sentBottom = state.bottom;
      buttons = state.top;
      if (moved) setBottom(state.bottom, false);
      if (!state.position) return;
      position = state.position;
      const point = xy(position);
      if (!me) {
        const meDot = dot('me', '<i></i><i></i>');
        meDot.append(vehicle);
        meDot.style.zIndex = 1;
        me = new mapboxgl.Marker({ element: meDot }).setLngLat(point).addTo(map);
        ball = point;
        // Kun kartta on jo näkyvissä ja sijainti löytyy, kartta liukuu sen kohdalle.
        focus(map.loaded() && distance(point, ${json(KUOPIO)}) < 6000 ? 1000 : 0);
      }
      // Ennen palloa, jotta uuden matkan suunta on heti oikea.
      // Esimerkissä pallo ajaa itse: jos matkalle tulee uusi keikka, se jatkaa siitä missä on.
      const before = routeKey, sent = point.join();
      const goesOn = sent === lastPoint && route && route.demo && state.route && state.route.demo;
      setRoute(state.route, goesOn ? ball : point);
      if ((before !== routeKey && !goesOn) || (sent !== lastPoint && !(route && route.demo))) moveBall(point, position.course);
      // Kuljettaja pysyy keskellä myös silloin, kun hän liikkuu ilman keikkaa.
      if (sent !== lastPoint && !route) moved = true;
      lastPoint = sent;
      // Kartta siirtyy samaa tahtia paneelin kanssa.
      if (moved && auto) focus(380);
    },
  };
</script>
</body>
</html>`

export const syncScript = (state) => `window.bidropMap && window.bidropMap.sync(${json(state)}); true;`
export const coverScript = (height, end) => `window.bidropMap && window.bidropMap.cover(${Number(height)}, ${Boolean(end)}); true;`
export const CENTER_SCRIPT = 'window.bidropMap && window.bidropMap.center(); true;'
