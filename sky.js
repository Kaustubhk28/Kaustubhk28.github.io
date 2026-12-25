// Draws the night sky over a city at a given moment, the way a planisphere shows it:
// looking straight up, north at the top, east on the left, the horizon around the edge.
(function (root) {
  'use strict';

  const RAD = Math.PI / 180;
  const HOME = { label: 'Philadelphia', lat: 39.95, lon: -75.17, zone: 'America/New_York' };

  const daysSince2000 = (date) => date.getTime() / 86400000 - 10957.5;

  // Local sidereal time in degrees: which part of the sky is overhead.
  const siderealTime = (date, lon) => (280.46061837 + 360.98564736629 * daysSince2000(date) + lon) % 360;

  function toHorizon(ra, dec, sidereal, lat) {
    const h = (sidereal - ra) * RAD;
    const d = dec * RAD;
    const f = lat * RAD;
    const sinAlt = Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(h);
    const az = Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(h));
    return { alt: Math.asin(sinAlt) / RAD, az: (az / RAD + 360) % 360 };
  }

  // Each orbit in 2000 and its change per century, from NASA/JPL's table for 1800 to 2050:
  // size, eccentricity, tilt, mean longitude, longitude of perihelion, ascending node.
  const ORBITS = {
    Mercury: [[0.38709927, 0.00000037], [0.20563593, 0.00001906], [7.00497902, -0.00594749], [252.2503235, 149472.67411175], [77.45779628, 0.16047689], [48.33076593, -0.12534081]],
    Venus: [[0.72333566, 0.0000039], [0.00677672, -0.00004107], [3.39467605, -0.0007889], [181.9790995, 58517.81538729], [131.60246718, 0.00268329], [76.67984255, -0.27769418]],
    Earth: [[1.00000261, 0.00000562], [0.01671123, -0.00004392], [-0.00001531, -0.01294668], [100.46457166, 35999.37244981], [102.93768193, 0.32327364], [0, 0]],
    Mars: [[1.52371034, 0.00001847], [0.0933941, 0.00007882], [1.84969142, -0.00813131], [-4.55343205, 19140.30268499], [-23.94362959, 0.44441088], [49.55953891, -0.29257343]],
    Jupiter: [[5.202887, -0.00011607], [0.04838624, -0.00013253], [1.30439695, -0.00183714], [34.39644051, 3034.74612775], [14.72847983, 0.21252668], [100.47390909, 0.20469106]],
    Saturn: [[9.53667594, -0.0012506], [0.05386179, -0.00050991], [2.48599187, 0.00193609], [49.95424423, 1222.49362201], [92.59887831, -0.41897216], [113.66242448, -0.28867794]],
  };

  // Where a planet is, as seen from the Sun.
  function fromSun(planet, century) {
    const [a, e, tilt, mean, perihelion, node] = ORBITS[planet].map(([start, change]) => start + change * century);
    const m = ((mean - perihelion) % 360) * RAD;
    let k = m + e * Math.sin(m);
    for (let i = 0; i < 6; i++) k -= (k - e * Math.sin(k) - m) / (1 - e * Math.cos(k));
    const x = a * (Math.cos(k) - e);
    const y = a * Math.sqrt(1 - e * e) * Math.sin(k);
    const [w, o, n] = [(perihelion - node) * RAD, node * RAD, tilt * RAD];
    return [
      (Math.cos(w) * Math.cos(o) - Math.sin(w) * Math.sin(o) * Math.cos(n)) * x - (Math.sin(w) * Math.cos(o) + Math.cos(w) * Math.sin(o) * Math.cos(n)) * y,
      (Math.cos(w) * Math.sin(o) + Math.sin(w) * Math.cos(o) * Math.cos(n)) * x - (Math.sin(w) * Math.sin(o) - Math.cos(w) * Math.cos(o) * Math.cos(n)) * y,
      Math.sin(w) * Math.sin(n) * x + Math.cos(w) * Math.sin(n) * y,
    ];
  }

  // From the plane of Earth's orbit to right ascension and declination.
  function onSky([x, y, z]) {
    const tilt = 23.43928 * RAD;
    const north = y * Math.sin(tilt) + z * Math.cos(tilt);
    const across = y * Math.cos(tilt) - z * Math.sin(tilt);
    return { ra: (Math.atan2(across, x) / RAD + 360) % 360, dec: Math.atan2(north, Math.hypot(x, across)) / RAD };
  }

  // The Moon's direction, from the Astronomical Almanac's short formula. Good to about a third of a degree.
  function moonDirection(century) {
    const sin = (start, rate) => Math.sin((start + rate * century) * RAD);
    const lon = (218.32 + 481267.881 * century - 1.397 * century
      + 6.29 * sin(135, 477198.87) - 1.27 * sin(259.3, -413335.36) + 0.66 * sin(235.7, 890534.22)
      + 0.21 * sin(269.9, 954397.74) - 0.19 * sin(357.5, 35999.05) - 0.11 * sin(186.5, 966404.03)) * RAD;
    const lat = (5.13 * sin(93.3, 483202.02) + 0.28 * sin(228.2, 960400.89) - 0.28 * sin(318.3, 6003.15) - 0.17 * sin(217.6, -407332.21)) * RAD;
    return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  }

  // The Sun, the Moon and the planets you can see without a telescope.
  function wanderers(date) {
    const century = daysSince2000(date) / 36525;
    const earth = fromSun('Earth', century);
    const away = Math.hypot(...earth);
    const sun = earth.map((v) => -v / away);
    const moon = moonDirection(century);
    const found = { Sun: onSky(sun), Moon: onSky(moon) };
    found.Moon.lit = (1 - moon.reduce((sum, v, i) => sum + v * sun[i], 0)) / 2;
    // A point a little way from the Moon towards the Sun, to show which side is lit.
    found.Moon.sunward = onSky(moon.map((v, i) => v + 0.05 * sun[i]));
    for (const planet of ['Venus', 'Jupiter', 'Saturn', 'Mars', 'Mercury']) {
      found[planet] = onSky(fromSun(planet, century).map((v, i) => v - earth[i]));
    }
    return found;
  }

  const heightOf = ({ ra, dec }, { sidereal, lat }) => toHorizon(ra, dec, sidereal, lat).alt;

  function drawMoon(c, { x, y }, towards, lit, r) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(towards.y - y, towards.x - x));
    c.fillStyle = '#50609a';
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.fill();
    c.fillStyle = '#fffdf3';
    c.beginPath();
    c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    c.ellipse(0, 0, Math.abs(1 - 2 * lit) * r, r, 0, Math.PI / 2, -Math.PI / 2, lit < 0.5);
    c.fill();
    c.restore();
  }

  // Hot stars are blue, cool ones orange.
  function colour(bv) {
    if (bv < 0) return '#c9d8ff';
    if (bv < 0.4) return '#eef3ff';
    if (bv < 0.8) return '#fff8e8';
    if (bv < 1.3) return '#ffe0ae';
    return '#ffbe85';
  }

  // Draws the sky and returns where each constellation's lines ended up, so they can be pointed at.
  function draw(canvas, view, chosen) {
    const size = canvas.clientWidth;
    const placed = {};
    if (!size) return placed;
    const dpr = Math.min(root.devicePixelRatio || 1, 3);
    canvas.width = canvas.height = Math.round(size * dpr);
    const c = canvas.getContext('2d');
    c.scale(dpr, dpr);

    const mid = size / 2;
    const radius = mid - 24;
    const place = (ra, dec) => {
      const { alt, az } = toHorizon(ra, dec, view.sidereal, view.lat);
      const r = radius * Math.tan(((90 - alt) / 2) * RAD);
      return { alt, x: mid - r * Math.sin(az * RAD), y: mid - r * Math.cos(az * RAD) };
    };
    const font = getComputedStyle(canvas).fontFamily;

    c.fillStyle = '#16234b';
    c.beginPath();
    c.arc(mid, mid, radius, 0, 7);
    c.fill();

    // The rim, marked every 10 degrees like a compass.
    c.strokeStyle = '#8d9bb9';
    c.lineWidth = 1;
    for (let a = 0; a < 360; a += 10) {
      const long = a % 90 === 0 ? 0 : a % 30 === 0 ? 8 : 4;
      c.beginPath();
      c.moveTo(mid + (radius + 3) * Math.sin(a * RAD), mid - (radius + 3) * Math.cos(a * RAD));
      c.lineTo(mid + (radius + 3 + long) * Math.sin(a * RAD), mid - (radius + 3 + long) * Math.cos(a * RAD));
      c.stroke();
    }
    c.fillStyle = '#131b33';
    c.font = `600 14px ${font}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('N', mid, 11);
    c.fillText('S', mid, size - 11);
    c.fillText('E', 10, mid);
    c.fillText('W', size - 10, mid);

    c.save();
    c.beginPath();
    c.arc(mid, mid, radius, 0, 7);
    c.clip();

    for (const [name, lines] of Object.entries(root.SKY.constellations)) {
      placed[name] = lines.map((line) => line.map(([ra, dec]) => place(ra, dec)));
      c.strokeStyle = name === chosen ? '#ffd27a' : 'rgba(158, 178, 226, .38)';
      c.lineWidth = name === chosen ? 2 : 1;
      for (const points of placed[name]) {
        c.beginPath();
        points.forEach((p, i) => {
          if (!i || p.alt < -25 || points[i - 1].alt < -25) c.moveTo(p.x, p.y);
          else c.lineTo(p.x, p.y);
        });
        c.stroke();
      }
    }

    const scale = Math.max(0.72, size / 560);
    const named = [];
    const { Sun, Moon, ...planets } = wanderers(view.date);
    const moon = place(Moon.ra, Moon.dec);
    if (moon.alt > 0) named.push({ name: 'Moon', gap: 7, ...moon });
    for (const [name, { ra, dec }] of Object.entries(planets)) {
      const p = place(ra, dec);
      if (p.alt > 0) named.push({ name, planet: true, ...p });
    }
    root.SKY.stars.forEach(([ra, dec, mag, bv], i) => {
      const p = place(ra, dec);
      if (p.alt < 0) return;
      c.fillStyle = colour(bv);
      c.beginPath();
      c.arc(p.x, p.y, Math.max(0.55, 3.9 - 0.72 * mag) * scale, 0, 7);
      c.fill();
      const name = root.SKY.names[i];
      if (name && p.alt > 6) named.push({ name, ...p });
    });
    for (const p of named.filter((body) => body.planet)) {
      c.fillStyle = '#ffd98f';
      c.beginPath();
      c.arc(p.x, p.y, (p.name === 'Venus' || p.name === 'Jupiter' ? 4.4 : 3.2) * scale, 0, 7);
      c.fill();
    }
    if (moon.alt > 0) drawMoon(c, moon, place(Moon.sunward.ra, Moon.sunward.dec), Moon.lit, 9 * scale);

    c.font = `500 ${size < 420 ? 11.5 : 13}px ${font}`;
    c.strokeStyle = '#16234b';
    c.lineWidth = 5;
    c.lineJoin = 'round';
    c.textAlign = 'left';
    const used = moon.alt > 0 ? [{ of: 'Moon', left: moon.x - 9 * scale, width: 18 * scale, y: moon.y }] : [];
    for (const { name, planet, gap = 0, x, y } of named) {
      const width = c.measureText(name).width;
      const room = Math.sqrt(Math.max(0, radius ** 2 - (y - mid) ** 2)) - 4;
      const free = (left) =>
        left > mid - room && left + width < mid + room &&
        !used.some((u) => u.of !== name && Math.abs(u.y - y) < 15 && left < u.left + u.width + 6 && u.left < left + width + 6);
      // To the right of its star, or the left if that's taken. The Moon, the planets and the brightest stars choose first.
      const left = [x + (9 + gap) * scale, x - (9 + gap) * scale - width].find(free);
      if (left === undefined) continue;
      used.push({ left, width, y });
      c.fillStyle = planet ? '#ffd98f' : '#e6ecfc';
      c.strokeText(name, left, y);
      c.fillText(name, left, y);
    }
    c.restore();
    return placed;
  }

  // The constellation whose lines pass closest to a point, if any is near enough.
  function nearest(placed, x, y, reach) {
    let best = '';
    for (const [name, lines] of Object.entries(placed)) {
      for (const points of lines) {
        for (let i = 1; i < points.length; i++) {
          const [a, b] = [points[i - 1], points[i]];
          if (a.alt < 0 && b.alt < 0) continue;
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
          const far = Math.hypot(x - a.x - t * dx, y - a.y - t * dy);
          if (far < reach) [best, reach] = [name, far];
        }
      }
    }
    return best;
  }

  // What a clock and calendar in this time zone show, as 2026-12-25T21:00:00.
  const wallClock = (date, zone) =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short', timeStyle: 'medium' }).format(date).replace(' ', 'T');

  // The moment it's 9 PM there on that day.
  function nineInTheEvening(day, zone) {
    const wanted = Date.parse(`${day}T21:00:00Z`);
    let at = wanted;
    for (let i = 0; i < 2; i++) at += wanted - Date.parse(`${wallClock(new Date(at), zone)}Z`);
    return new Date(at);
  }

  function viewFrom({ lat, lon }, date) {
    return { date, lat, sidereal: siderealTime(date, lon) };
  }

  // Draws a sky on a canvas and names the constellation being pointed at.
  function chart(canvas, answer) {
    const hint = answer.textContent;
    let view;
    let chosen = '';
    let placed = {};
    const redraw = () => { if (view) placed = draw(canvas, view, chosen); };

    function choose(name) {
      if (name === chosen) return;
      chosen = name;
      answer.textContent = name ? `That’s ${name}.` : hint;
      redraw();
    }

    const under = (event, reach) => {
      const box = canvas.getBoundingClientRect();
      return nearest(placed, event.clientX - box.left, event.clientY - box.top, reach);
    };
    canvas.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') choose(under(event, 16)); });
    canvas.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') choose(''); });
    canvas.addEventListener('click', (event) => choose(under(event, 30)));
    root.addEventListener('resize', redraw);
    if (document.fonts) document.fonts.ready.then(redraw);

    return {
      show(next) { view = next; redraw(); },
      // Picks one that is fully up, for anyone not using a mouse.
      surprise() {
        const up = Object.keys(placed).filter((name) => name !== chosen && placed[name].flat().every((p) => p.alt > 8) && placed[name].flat().length > 3);
        choose(up[Math.floor(Math.random() * up.length)]);
      },
    };
  }

  const list = (items) => (items.length < 2 ? items.join() : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

  // The city list is only fetched when someone goes to choose one.
  let places;
  const loadPlaces = () => (places ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'cities.js';
    script.onload = () => resolve(root.PLACES.cities.map(([name, region, lat, lon, zone]) => (
      { label: `${name}, ${root.PLACES.regions[region]}`, lat, lon, zone: root.PLACES.zones[zone] })));
    script.onerror = () => { places = undefined; reject(new Error('The city list didn’t load')); };
    document.head.append(script);
  }));

  // Ignores accents, capitals and punctuation, so "sao paulo" finds São Paulo.
  const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[łøıđ]/g, (c) => ({ ł: 'l', ø: 'o', ı: 'i', đ: 'd' })[c]).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  // The biggest city that fits what was typed.
  function findCity(cities, typed) {
    const old = Object.entries(root.PLACES.olderNames).find(([name]) => plain(name) === plain(typed));
    const wanted = plain(old ? old[1] : typed);
    if (wanted.length < 2) return undefined;
    return cities.find(({ label }) => plain(label) === wanted)
      ?? cities.find(({ label }) => plain(label.split(', ')[0]) === wanted)
      ?? cities.find(({ label }) => plain(label).startsWith(wanted));
  }

  // The sky at the top of the page: Philadelphia now, or any city on any night.
  function startSky(canvas) {
    const find = (id) => document.getElementById(id);
    const [slider, box, night, back, caption, others, missing] =
      ['sky-hours', 'sky-city', 'sky-date', 'sky-now', 'sky-caption', 'sky-others', 'sky-missing'].map(find);
    const sky = chart(canvas, find('sky-name'));
    const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    let city = HOME;

    function update() {
      const { zone } = city;
      const picked = night.validity.valid ? night.value : '';
      const offset = Number(slider.value);
      const date = new Date((picked ? nineInTheEvening(picked, zone) : new Date()).getTime() + offset * 60000);
      const view = viewFrom(city, date);
      sky.show(view);

      const { Sun, Moon, ...planets } = wanderers(date);
      const at = date.toLocaleTimeString('en-US', { timeStyle: 'short', timeZone: zone });
      const day = date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: zone });
      const when = picked ? `on ${day} at ${at}` : offset ? `at ${at}` : `right now, ${at}`;
      write(caption, `The stars above ${city.label} ${when}${heightOf(Sun, view) > -6 ? ', hidden by daylight' : ''}.`);
      const up = Object.keys(planets).filter((name) => heightOf(planets[name], view) > 0);
      if (heightOf(Moon, view) > 0) up.unshift(`the Moon (${Math.round(Moon.lit * 100)}% lit)`);
      write(others, up.length ? `Also up: ${list(up)}.` : 'The Moon and the planets are below the horizon.');
      slider.setAttribute('aria-valuetext', picked || offset ? at : `Now, ${at}`);
      back.hidden = !picked && !offset && city === HOME && !box.value;
    }

    // Fills in the suggestions the first time the box is used.
    async function suggest() {
      const cities = await loadPlaces();
      const options = find('sky-cities');
      if (!options.children.length) options.append(...cities.map(({ label }) => new Option(label)));
      return cities;
    }

    async function pickCity() {
      const typed = box.value.trim();
      let found = HOME;
      let trouble = '';
      if (typed) {
        try {
          found = findCity(await suggest(), typed);
          if (!found) trouble = 'That one’s not on my list. Try the nearest big city.';
        } catch {
          trouble = 'The city list didn’t load. Try again in a moment.';
        }
        if (box.value.trim() !== typed) return;
      }
      write(missing, trouble);
      missing.hidden = !trouble;
      if (trouble) return;
      city = found;
      if (typed) box.value = city.label;
      slider.value = 0;
      update();
    }

    box.addEventListener('focus', () => suggest().catch(() => {}));
    box.addEventListener('change', pickCity);
    slider.addEventListener('input', update);
    night.addEventListener('input', () => { slider.value = 0; update(); });
    back.addEventListener('click', () => {
      box.value = night.value = '';
      slider.value = 0;
      pickCity();
      box.focus();
    });
    find('sky-find').addEventListener('click', sky.surprise);
    setInterval(update, 60000);
    find('sky-figure').hidden = false;
    update();
  }

  root.Sky = { HOME, loadPlaces, findCity, nearest, toHorizon, siderealTime, wanderers, nineInTheEvening, viewFrom, draw };
  if (root.document && document.getElementById('sky')) startSky(document.getElementById('sky'));
})(typeof window === 'undefined' ? globalThis : window);
