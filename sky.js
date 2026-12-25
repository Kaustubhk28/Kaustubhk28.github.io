// Draws the stars above Philadelphia for a given moment, the way a planisphere shows them:
// looking straight up, north at the top, east on the left, the horizon around the edge.
(function (root) {
  'use strict';

  const LAT = 39.9526;
  const LON = -75.1652;
  const RAD = Math.PI / 180;

  const daysSince2000 = (date) => date.getTime() / 86400000 - 10957.5;

  // Local sidereal time in degrees: which part of the sky is overhead.
  const siderealTime = (date) => (280.46061837 + 360.98564736629 * daysSince2000(date) + LON) % 360;

  function toHorizon(ra, dec, sidereal) {
    const h = (sidereal - ra) * RAD;
    const d = dec * RAD;
    const f = LAT * RAD;
    const sinAlt = Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(h);
    const az = Math.atan2(-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(h));
    return { alt: Math.asin(sinAlt) / RAD, az: (az / RAD + 360) % 360 };
  }

  function sunAltitude(date) {
    const n = daysSince2000(date);
    const g = (357.528 + 0.9856003 * n) * RAD;
    const lon = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
    const tilt = 23.439 * RAD;
    const ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon)) / RAD;
    return toHorizon(ra, Math.asin(Math.sin(tilt) * Math.sin(lon)) / RAD, siderealTime(date)).alt;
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
  function draw(canvas, date, chosen) {
    const size = canvas.clientWidth;
    const placed = {};
    if (!size) return placed;
    const dpr = Math.min(root.devicePixelRatio || 1, 3);
    canvas.width = canvas.height = Math.round(size * dpr);
    const c = canvas.getContext('2d');
    c.scale(dpr, dpr);

    const mid = size / 2;
    const radius = mid - 24;
    const sidereal = siderealTime(date);
    const place = (ra, dec) => {
      const { alt, az } = toHorizon(ra, dec, sidereal);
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

    c.font = `500 ${size < 420 ? 11.5 : 13}px ${font}`;
    c.fillStyle = '#e6ecfc';
    c.strokeStyle = '#16234b';
    c.lineWidth = 5;
    c.lineJoin = 'round';
    c.textAlign = 'left';
    const used = [];
    for (const { name, x, y } of named) {
      const width = c.measureText(name).width;
      const room = Math.sqrt(Math.max(0, radius ** 2 - (y - mid) ** 2)) - 4;
      const free = (left) =>
        left > mid - room && left + width < mid + room &&
        !used.some((u) => Math.abs(u.y - y) < 15 && left < u.left + u.width + 6 && u.left < left + width + 6);
      // To the right of its star, or the left if that's taken. The brightest stars choose first.
      const left = [x + 9 * scale, x - 9 * scale - width].find(free);
      if (left === undefined) continue;
      used.push({ left, width, y });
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

  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });

  function start() {
    const canvas = document.getElementById('sky');
    const slider = document.getElementById('sky-hours');
    const caption = document.getElementById('sky-caption');
    const answer = document.getElementById('sky-name');
    const hint = answer.textContent;
    let shown = '';
    let chosen = '';
    let placed = {};

    function update() {
      const offset = Number(slider.value);
      const date = new Date(Date.now() + offset * 60000);
      const at = time.format(date);
      const daylight = sunAltitude(date) > -6 ? ', hidden by daylight' : '';
      placed = draw(canvas, date, chosen);
      const text = `The stars above Philadelphia ${offset ? `at ${at}` : `right now, ${at}`}${daylight}.`;
      if (text !== shown) caption.textContent = shown = text;
      slider.setAttribute('aria-valuetext', offset ? at : `Now, ${at}`);
    }

    function choose(name) {
      if (name === chosen) return;
      chosen = name;
      answer.textContent = name ? `That’s ${name}.` : hint;
      update();
    }

    const under = (event, reach) => {
      const box = canvas.getBoundingClientRect();
      return nearest(placed, event.clientX - box.left, event.clientY - box.top, reach);
    };
    canvas.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') choose(under(event, 16)); });
    canvas.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') choose(''); });
    canvas.addEventListener('click', (event) => choose(under(event, 30)));

    // Picks one that is fully up, for anyone not using a mouse.
    document.getElementById('sky-find').addEventListener('click', () => {
      const up = Object.keys(placed).filter((name) => name !== chosen && placed[name].flat().every((p) => p.alt > 8) && placed[name].flat().length > 3);
      choose(up[Math.floor(Math.random() * up.length)]);
    });

    slider.addEventListener('input', update);
    root.addEventListener('resize', update);
    setInterval(update, 60000);
    document.getElementById('sky-figure').hidden = false;
    update();
    if (document.fonts) document.fonts.ready.then(update);
  }

  root.Sky = { nearest, toHorizon, siderealTime, sunAltitude, draw };
  if (root.document && document.getElementById('sky')) start();
})(typeof window === 'undefined' ? globalThis : window);
