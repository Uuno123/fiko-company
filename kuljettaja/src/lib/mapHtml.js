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
// ja isot tiet erottuvat. Talot ja puut 3D:nä ("laita 3d kartta"). Ilman
// liikkeiden nimiä ja pysäkkejä, jotta ravintolat ja oma sijainti erottuvat.
const STYLE_CONFIG = {
  basemap: {
    theme: 'default',
    lightPreset: 'day',
    show3dObjects: true,
    showPointOfInterestLabels: false,
    showTransitLabels: false,
  },
}

export const MAP_HTML = `<!doctype html>
<html lang="fi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${MAPBOX}/mapbox-gl.css">
<script src="${MAPBOX}/mapbox-gl.js"></script>
<style>
  html, body, #map { margin: 0; width: 100%; height: 100%; background: #f2f3f5; overflow: hidden; }
  /* Logo ja tekijätiedot ovat Mapboxin ehto: ne jäävät kaaren yläpuolelle. */
  .mapboxgl-ctrl-bottom-left { left: 14px; bottom: calc(32px + var(--covered, 0px)); transition: bottom .38s ease-in-out; }
  .mapboxgl-ctrl-bottom-left .mapboxgl-ctrl { margin: 0 0 6px; }
  /* Himmennys talojen päälle, merkkien alle. */
  .shade { position: absolute; inset: 0; background: #14150f; opacity: 0; transition: opacity .7s ease; pointer-events: none; }
  .dim .shade { opacity: .3; }
  .shop { width: 12px; height: 12px; box-sizing: border-box; border: 2px solid #fff; border-radius: 50%; background: #111; }
  .me { width: 24px; height: 24px; }
  .me i { position: absolute; inset: 0; box-sizing: border-box; border-radius: 50%; background: #111; }
  .me i + i { border: 4px solid #fff; box-shadow: 0 2px 8px rgba(0, 0, 0, .3); }
  .me i:first-child { opacity: 0; }
  .online .me i:first-child { animation: pulse 2.2s ease-out infinite; }
  .pin { display: grid; width: 36px; height: 36px; box-sizing: border-box; border: 3px solid #fff; border-radius: 50%; background: #111; box-shadow: 0 2px 8px rgba(0, 0, 0, .3); place-items: center; }
  .pin svg { width: 17px; height: 17px; }
  .number { color: #fff; font: 700 16px/1 system-ui, sans-serif; }
  .has-route .shop { display: none; }
  @keyframes pulse { from { opacity: .3; transform: scale(1); } to { opacity: 0; transform: scale(6); } }
  @media (prefers-reduced-motion: reduce) { .online .me i:first-child { animation: none; } }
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
  let bottom = 0, auto = true, lastPoint = '';
  let me = null, position = null, shopKey = '', shops = [];
  const dot = (className, inner) => {
    const element = document.createElement('div');
    element.className = className;
    element.innerHTML = inner || '';
    return element;
  };
  map.getCanvas().after(dot('shade'));
  // Kun kuljettaja ei ole ajossa, kartta on harmaa ja himmeä (käyttäjä 28.12.2026).
  let dim = false;
  const setTheme = () => styleReady && map.setConfigProperty('basemap', 'theme', dim ? 'monochrome' : 'default');
  // Keikan reitti: { stops: [{ lat, lng, label }], profile, driving, demo, id }. label on
  // merkin numero tai kuva (pickup, dropoff). Ilman profilea vain merkit.
  // Tarjouksessa ajo ravintolaan on katkoviiva, ajon aikana taas myöhemmät osuudet.
  const ICONS = {
    pickup: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    dropoff: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  };
  let route = null, routeKey = 'null', pins = [], legs = [], streets = false, styleReady = false;
  const xy = (p) => [p.lng, p.lat];
  function drawLegs() {
    if (!styleReady) return;
    const data = { type: 'FeatureCollection', features: legs.map((coordinates, leg) => ({ type: 'Feature', properties: { dashed: route.driving ? leg > 0 : leg === 0 }, geometry: { type: 'LineString', coordinates } })) };
    if (map.getSource('gig')) { map.getSource('gig').setData(data); return; }
    map.addSource('gig', { type: 'geojson', data });
    [[true, { 'line-dasharray': [0.2, 1.8] }], [false, {}]].forEach(([dashed, paint]) => map.addLayer({
      id: 'gig-' + dashed, type: 'line', source: 'gig', slot: 'middle', filter: ['==', ['get', 'dashed'], dashed],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#111111', 'line-width': 5, ...paint },
    }));
  }
  map.on('style.load', () => { styleReady = true; setTheme(); drawLegs(); });
  function fitRoute(duration) {
    const bounds = new mapboxgl.LngLatBounds();
    [xy(position), ...route.stops.map(xy), ...legs.flat()].forEach((point) => bounds.extend(point));
    // Reunoissa on tilaa kartan napeille, jotta merkit eivät jää niiden alle.
    map.fitBounds(bounds, { padding: { top: 40, bottom: 54 + bottom, left: 90, right: 90 }, pitch: 35, bearing: 0, maxZoom: 16, duration });
  }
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
    legs = [];
    streets = false;
    route = next;
    auto = true;
    clearTimeout(returnTimer);
    clearInterval(demoTimer);
    if (!route || !route.driving) camera = null;
    document.body.classList.toggle('has-route', Boolean(route));
    if (!route) {
      drawLegs();
      focus(500);
      return;
    }
    pins = route.stops.map((stop) => new mapboxgl.Marker({
      element: ICONS[stop.label]
        ? dot('pin', '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[stop.label] + '</svg>')
        : dot('pin number', stop.label),
    }).setLngLat(xy(stop)).addTo(map));
    if (!route.profile) {
      drawLegs();
      fitRoute(600);
      return;
    }
    // Suorat viivat heti, katuja pitkin kulkeva reitti kun se on haettu.
    const points = [from, ...route.stops.map(xy)];
    legs = points.slice(1).map((point, index) => [points[index], point]);
    drawLegs();
    if (route.driving) lookAlongRoute();
    focus(600);
    loadRoute(from);
  }
  // again: kuljettaja on poikennut reitiltä. Uusi haku enintään 20 s välein.
  let loadedAt = 0;
  function loadRoute(from, again) {
    if (again && Date.now() - loadedAt < 20000) return;
    loadedAt = Date.now();
    const key = routeKey;
    const points = [from, ...route.stops.map(xy)];
    fetch('https://api.mapbox.com/directions/v5/mapbox/' + route.profile + '/' + points.map((p) => p.join(',')).join(';') +
      '?geometries=geojson&overview=false&steps=true&access_token=' + mapboxgl.accessToken)
      .then((response) => response.json())
      .then((data) => {
        if (key !== routeKey || !data.routes?.[0]) return;
        legs = data.routes[0].legs.map((leg) => leg.steps.flatMap((step) => step.geometry.coordinates));
        streets = true;
        drawLegs();
        if (route.driving) { lookAlongRoute(); tellLeft(); }
        if (auto) focus(400);
        if (route.demo && !again) startDemo();
      })
      .catch(() => {});
  }

  window.bidropMap = {
    center() {
      lock();
    },
    sync(state) {
      document.body.classList.toggle('online', state.online);
      document.body.classList.toggle('dim', state.dim);
      if (dim !== state.dim) { dim = state.dim; setTheme(); }
      const key = JSON.stringify(state.restaurants);
      if (key !== shopKey) {
        shopKey = key;
        shops.forEach((marker) => marker.remove());
        shops = state.restaurants.map((p) => new mapboxgl.Marker({ element: dot('shop') }).setLngLat([p.lng, p.lat]).addTo(map));
      }
      const moved = state.bottom !== bottom;
      bottom = state.bottom;
      document.body.style.setProperty('--covered', bottom + 'px');
      if (!state.position) return;
      position = state.position;
      const point = xy(position);
      if (!me) {
        me = new mapboxgl.Marker({ element: dot('me', '<i></i><i></i>') }).setLngLat(point).addTo(map);
        ball = point;
        focus(0);
      }
      // Ennen palloa, jotta uuden matkan suunta on heti oikea.
      // Esimerkissä pallo ajaa itse: jos matkalle tulee uusi keikka, se jatkaa siitä missä on.
      const before = routeKey, sent = point.join();
      const goesOn = sent === lastPoint && route && route.demo && state.route && state.route.demo;
      setRoute(state.route, goesOn ? ball : point);
      if ((before !== routeKey && !goesOn) || (sent !== lastPoint && !(route && route.demo))) moveBall(point, position.course);
      lastPoint = sent;
      // Kartta siirtyy samaa tahtia paneelin kanssa.
      if (moved && auto) focus(380);
    },
  };
</script>
</body>
</html>`

export const syncScript = (state) => `window.bidropMap && window.bidropMap.sync(${json(state)}); true;`
export const CENTER_SCRIPT = 'window.bidropMap && window.bidropMap.center(); true;'
