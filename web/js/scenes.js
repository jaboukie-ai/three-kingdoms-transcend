/* ==========================================================================
 * 场景美术：照片底 + 程序化替代画
 * 1. 照片底（优先）：assets/backgrounds/<dir>/<phone|tablet|desktop>.<webp|png>
 *    - 三端裁切规格与街景招牌共用 assets.js 的同一份配置；
 *    - 一次只取当前视口适用的那一档，别的尺寸缺不缺不影响本幕。
 * 2. SVG 程序化替代画：立等可用的底，图片没到（或没有图）时就是它。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function smoothPath(points) {
    if (!points.length) return '';
    let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const mx = (p0[0] + p1[0]) / 2;
      const my = (p0[1] + p1[1]) / 2;
      d += ` Q ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
      d += ` L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
    }
    return d;
  }

  /** 远山：一条从画面左到右的起伏山脊，向下封口。 */
  function ridgeBlurred(opts, id) {
    const rnd = mulberry32(opts.seed || 1);
    const pts = [];
    for (let x = -120; x <= 1720; x += opts.step || 90) {
      pts.push([x, opts.y - (rnd() - 0.42) * (opts.amp || 120)]);
    }
    const d = `${smoothPath(pts)} L 1720 920 L -120 920 Z`;
    return `<path d="${d}" fill="${opts.color}" opacity="${opts.opacity}" filter="url(#${id})"/>`;
  }

  function softCircle(x, y, r, fill, opacity) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${opacity}"/>`;
  }

  /** 低垂的日轮：外晕 + 本体 + 一点高光，给远景一个暖色焦点。 */
  function sunDisc(x, y, r, color, opacity) {
    return `<g opacity="${opacity}" filter="url(#soft4)"><circle cx="${x}" cy="${y}" r="${r * 2.3}" fill="${color}" opacity="0.12"/><circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="0.42"/></g>`;
  }

  function bareTree(x, y, scale, color, seed, opacity) {
    const rnd = mulberry32(seed);
    const segs = [];
    const walk = (px, py, angle, len, width, depth) => {
      const ex = px + Math.cos(angle) * len;
      const ey = py + Math.sin(angle) * len;
      const cx = px + Math.cos(angle - 0.18) * len * 0.55;
      const cy = py + Math.sin(angle - 0.18) * len * 0.55;
      segs.push(`<path d="M ${px.toFixed(1)} ${py.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${color}" stroke-width="${width.toFixed(1)}" fill="none" stroke-linecap="round"/>`);
      if (depth <= 0) return;
      const spread = 0.42 + rnd() * 0.3;
      walk(ex, ey, angle - spread, len * (0.62 + rnd() * 0.12), width * 0.62, depth - 1);
      walk(ex, ey, angle + spread * 0.9, len * (0.58 + rnd() * 0.14), width * 0.6, depth - 1);
      if (depth > 2 && rnd() > 0.45) walk(ex, ey, angle + (rnd() - 0.5) * 0.5, len * 0.5, width * 0.45, depth - 2);
    };
    walk(x, y, -Math.PI / 2 + (rnd() - 0.5) * 0.25, 150 * scale, 7 * scale, 4);
    return `<g opacity="${opacity}">${segs.join('')}</g>`;
  }

  function peachTree(x, baseY, scale, seed) {
    const rnd = mulberry32(seed);
    const segs = [];
    const blooms = [];
    const walk = (px, py, angle, len, width, depth) => {
      const ex = px + Math.cos(angle) * len;
      const ey = py + Math.sin(angle) * len;
      segs.push(`<path d="M ${px.toFixed(1)} ${py.toFixed(1)} Q ${(px + (rnd() - 0.5) * 22).toFixed(1)} ${(py - len * 0.55).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#3d2b1e" stroke-width="${width.toFixed(1)}" fill="none" stroke-linecap="round" opacity="0.72"/>`);
      if (depth <= 0) {
        for (let i = 0; i < 4; i++) {
          blooms.push([ex + (rnd() - 0.5) * 70 * scale, ey + (rnd() - 0.5) * 54 * scale, 9 + rnd() * 17]);
        }
        return;
      }
      const spread = 0.36 + rnd() * 0.3;
      walk(ex, ey, angle - spread, len * 0.66, width * 0.62, depth - 1);
      walk(ex, ey, angle + spread, len * 0.62, width * 0.58, depth - 1);
    };
    walk(x, baseY, -Math.PI / 2 + (rnd() - 0.5) * 0.28, 175 * scale, 8 * scale, 3);
    const pink = ['#e7a6ae', '#efbcc3', '#d98f9b', '#f3cdd2'];
    const petals = blooms
      .map(([bx, by, br], i) => `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${br.toFixed(1)}" fill="${pink[i % pink.length]}" opacity="${(0.34 + rnd() * 0.32).toFixed(2)}"/>`)
      .join('');
    return `<g filter="url(#soft2)">${segs.join('')}${petals}</g>`;
  }

  function roofUnit(x, y, w, color, opacity) {
    const h = 46;
    const body = `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
    const roof = `<path d="M ${x - w / 2 - 26} ${y + 6} Q ${x - w / 2 - 4} ${y - 26} ${x - w / 4} ${y - 26} L ${x + w / 4} ${y - 26} Q ${x + w / 2 + 4} ${y - 26} ${x + w / 2 + 26} ${y + 6} L ${x + w / 2 + 8} ${y + 14} L ${x - w / 2 - 8} ${y + 14} Z" fill="${color}"/>`;
    const eave = `<path d="M ${x - w / 2 - 30} ${y + 4} Q ${x} ${y + 16} ${x + w / 2 + 30} ${y + 4}" stroke="${color}" stroke-width="3" fill="none" opacity="0.7"/>`;
    return `<g opacity="${opacity}">${body}${roof}${eave}</g>`;
  }

  function townRoofs(seed, y) {
    const rnd = mulberry32(seed);
    let out = '';
    let x = -60;
    while (x < 1680) {
      const w = 150 + rnd() * 160;
      out += roofUnit(x + w / 2, y + (rnd() - 0.5) * 34, w, '#4f3b2a', 0.5 + rnd() * 0.2);
      x += w + 18 + rnd() * 26;
    }
    return out;
  }

  /** 街市两旁的店面：墙、檐、门、窗与招幌，给中景一点人间气。 */
  function shopRow(y, color = '#5a432f') {
    let out = '';
    const widths = [230, 190, 250, 210, 240, 230, 220];
    let x = -50;
    widths.forEach((w, i) => {
      const h = 220 + (i % 3) * 18;
      out += `<g opacity="${(0.36 + (i % 2) * 0.08).toFixed(2)}">`;
      out += `<rect x="${x}" y="${y + 26}" width="${w}" height="${h}" fill="${color}"/>`;
      out += `<path d="M ${x - 26} ${y + 32} L ${x + 18} ${y - 14} L ${x + w - 18} ${y - 14} L ${x + w + 26} ${y + 32} Z" fill="#3f2f21" opacity="0.72"/>`;
      out += `<path d="M ${x - 30} ${y + 30} Q ${x + w / 2} ${y + 46} ${x + w + 30} ${y + 30}" stroke="#3f2f21" stroke-width="3" fill="none" opacity="0.5"/>`;
      out += `<rect x="${x + w * 0.12}" y="${y + 126}" width="${w * 0.26}" height="${h - 126}" fill="#2f241a" opacity="0.5"/>`;
      out += `<rect x="${x + w * 0.52}" y="${y + 100}" width="${w * 0.3}" height="64" fill="#e2c48e" opacity="0.3"/>`;
      out += `<line x1="${x + w * 0.52}" y1="${y + 132}" x2="${x + w * 0.82}" y2="${y + 132}" stroke="#4a3522" stroke-width="2" opacity="0.4"/>`;
      out += `<line x1="${x + w * 0.88}" y1="${y + 16}" x2="${x + w * 0.88}" y2="${y + 150}" stroke="#4a3522" stroke-width="3" opacity="0.55"/>`;
      out += `<path d="M ${x + w * 0.88} ${y + 54} l 28 8 l -7 66 l -28 -8 Z" fill="${i % 2 ? '#8e3b2c' : '#b07a3e'}" opacity="0.4"/>`;
      out += `</g>`;
      x += w + 8;
    });
    return out;
  }

  function cityWall({ y = 470, color = '#7d6650' } = {}) {
    const wall = `<rect x="-20" y="${y}" width="1640" height="460" fill="${color}" opacity="0.5"/>`;
    let merlons = '';
    for (let x = 0; x < 1600; x += 74) {
      merlons += `<rect x="${x}" y="${y - 26}" width="40" height="30" fill="${color}" opacity="0.5"/>`;
    }
    const gate = `<path d="M 650 ${y + 240} L 650 ${y + 120} Q 800 ${y + 40} 950 ${y + 120} L 950 ${y + 240} Z" fill="#2f241a" opacity="0.72"/>`;
    const gateEdge = `<path d="M 650 ${y + 240} L 650 ${y + 120} Q 800 ${y + 40} 950 ${y + 120} L 950 ${y + 240}" stroke="#d5bc93" stroke-width="3" fill="none" opacity="0.25"/>`;
    return `<g>${wall}${merlons}${gate}${gateEdge}</g>`;
  }

  function latticeWindow(x, y, w, h) {
    let grid = '';
    for (let i = 1; i < 6; i++) grid += `<line x1="${x + (w / 6) * i}" y1="${y}" x2="${x + (w / 6) * i}" y2="${y + h}" stroke="#6b533a" stroke-width="2" opacity="0.5"/>`;
    for (let i = 1; i < 5; i++) grid += `<line x1="${x}" y1="${y + (h / 5) * i}" x2="${x + w}" y2="${y + (h / 5) * i}" stroke="#6b533a" stroke-width="2" opacity="0.5"/>`;
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#efd39a" opacity="0.55" filter="url(#soft2)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#5d4631" stroke-width="7" opacity="0.65"/>${grid}</g>`;
  }

  function shelf(x, y, w, rows) {
    let out = `<rect x="${x}" y="${y}" width="${w}" height="${rows * 44 + 10}" fill="#5a432f" opacity="0.35"/>`;
    for (let i = 0; i <= rows; i++) {
      out += `<line x1="${x}" y1="${y + i * 44}" x2="${x + w}" y2="${y + i * 44}" stroke="#463321" stroke-width="5" opacity="0.55"/>`;
      if (i === rows) break;
      for (let k = 0; k < 9; k++) {
        const bw = 12 + ((k * 7) % 16);
        const bh = 18 + ((k * 11) % 18);
        out += `<rect x="${x + 14 + k * (w - 28) / 9}" y="${y + i * 44 + 40 - bh}" width="${bw}" height="${bh}" fill="#6c5339" opacity="0.45"/>`;
      }
    }
    return `<g>${out}</g>`;
  }

  function wineJars(x, y, count, seed) {
    const rnd = mulberry32(seed);
    let out = '';
    for (let i = 0; i < count; i++) {
      const cx = x + i * 88 + rnd() * 18;
      const cy = y - rnd() * 10;
      out += `<ellipse cx="${cx}" cy="${cy}" rx="36" ry="42" fill="#5c4632" opacity="0.55"/>`;
      out += `<rect x="${cx - 13}" y="${cy - 62}" width="26" height="24" rx="5" fill="#4d3a28" opacity="0.6"/>`;
      out += `<ellipse cx="${cx}" cy="${cy - 62}" rx="30" ry="9" fill="#7a5c3d" opacity="0.5"/>`;
      out += `<path d="M ${cx - 26} ${cy - 6} Q ${cx} ${cy + 12} ${cx + 26} ${cy - 6}" stroke="#3a2b1c" stroke-width="2" fill="none" opacity="0.35"/>`;
    }
    return `<g>${out}</g>`;
  }

  function lantern(x, y, r, glow) {
    return `<g><line x1="${x}" y1="${y - r - 26}" x2="${x}" y2="${y - r}" stroke="#4a3522" stroke-width="2" opacity="0.5"/><circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="${glow}" opacity="0.22" filter="url(#soft2)"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.18}" fill="#d8894f" opacity="0.65"/><rect x="${x - 5}" y="${y - r * 1.3}" width="10" height="6" fill="#4a3522" opacity="0.6"/><rect x="${x - 5}" y="${y + r * 1.15}" width="10" height="6" fill="#4a3522" opacity="0.6"/></g>`;
  }

  function reeds(seed, y, color, opacity) {
    const rnd = mulberry32(seed);
    let out = '';
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 1640 - 20;
      const h = 60 + rnd() * 150;
      const bend = (rnd() - 0.5) * 60;
      out += `<path d="M ${x} ${y + 60} Q ${x + bend * 0.4} ${y - h * 0.4} ${x + bend} ${y - h}" stroke="${color}" stroke-width="${1 + rnd() * 2}" fill="none" stroke-linecap="round"/>`;
    }
    return `<g opacity="${opacity}">${out}</g>`;
  }

  function mounds(y, color, opacity) {
    let out = '';
    const spots = [180, 430, 760, 1120, 1430];
    spots.forEach((x, i) => {
      out += `<ellipse cx="${x}" cy="${y - 14 - i % 2 * 8}" rx="${120 + i * 16}" ry="${34 + i % 3 * 8}" fill="${color}" opacity="${opacity}"/>`;
      out += `<path d="M ${x - 18} ${y - 52} L ${x} ${y - 96} L ${x + 18} ${y - 52} Z" fill="${color}" opacity="${opacity * 0.8}"/>`;
    });
    return `<g>${out}</g>`;
  }

  function crowd(seed, y) {
    const rnd = mulberry32(seed);
    let out = '';
    for (let i = 0; i < 26; i++) {
      const x = 120 + rnd() * 1360;
      const s = 0.7 + rnd() * 0.5;
      const h = 52 * s;
      out += `<g opacity="${(0.2 + rnd() * 0.16).toFixed(2)}"><circle cx="${x}" cy="${y - h}" r="${12 * s}" fill="#4a3a2a"/><path d="M ${x - 20 * s} ${y} Q ${x} ${y - h + 4} ${x + 20 * s} ${y} Z" fill="#4a3a2a"/></g>`;
    }
    return `<g>${out}</g>`;
  }

  function crows(seed, y) {
    const rnd = mulberry32(seed);
    let out = '';
    for (let i = 0; i < 9; i++) {
      const x = 300 + rnd() * 1000;
      const yy = y + rnd() * 130;
      const s = 8 + rnd() * 10;
      out += `<path d="M ${x - s} ${yy} Q ${x - s / 2} ${yy - s * 0.7} ${x} ${yy} Q ${x + s / 2} ${yy - s * 0.7} ${x + s} ${yy}" stroke="#3a2c20" stroke-width="2" fill="none" opacity="0.4"/>`;
    }
    return `<g>${out}</g>`;
  }

  function dustMotes(seed, count) {
    const rnd = mulberry32(seed);
    let out = '';
    for (let i = 0; i < count; i++) {
      out += `<circle cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 820).toFixed(0)}" r="${(1 + rnd() * 2.4).toFixed(1)}" fill="#8c7250" opacity="${(0.1 + rnd() * 0.2).toFixed(2)}"/>`;
    }
    return out;
  }

  // ---------- 场景配方 ----------

  const SCENES = {
    zhuo_road: {
      name: '涿县城外官道',
      sky: ['#f0e2c6', '#dcc49c'],
      mood: 'day',
      art: () =>
        sunDisc(520, 190, 74, '#d9a05c', 0.55) +
        ridgeBlurred({ y: 430, amp: 150, color: '#8f7a5f', opacity: 0.42, seed: 11 }, 'soft3') +
        ridgeBlurred({ y: 520, amp: 90, color: '#6f5b45', opacity: 0.34, seed: 23 }, 'soft4') +
        `<path d="M 720 900 L 900 900 L 1010 560 L 880 560 Z" fill="#c9ae83" opacity="0.5"/>` +
        bareTree(250, 820, 1.15, '#43301f', 5, 0.6) +
        bareTree(1380, 850, 1.35, '#43301f', 9, 0.55) +
        reeds(31, 820, '#5a442f', 0.32) +
        dustMotes(3, 26),
      particles: 'dust',
    },
    street_market: {
      name: '涿县街市',
      sky: ['#f3e4c4', '#e0c99f'],
      mood: 'day',
      art: () =>
        sunDisc(330, 185, 70, '#d9a05c', 0.55) +
        ridgeBlurred({ y: 380, amp: 70, color: '#b5a184', opacity: 0.25, seed: 41 }, 'soft3') +
        shopRow(430, '#5a432f') +
        `<rect x="-20" y="640" width="1640" height="280" fill="#c7ad83" opacity="0.35"/>` +
        `<path d="M 0 900 L 1600 900 L 1420 700 L 180 700 Z" fill="#c2a77c" opacity="0.35"/>` +
        lantern(300, 500, 22, '#e8b46a') +
        lantern(1240, 470, 26, '#e8b46a') +
        dustMotes(8, 18),
      particles: 'dust',
    },
    clinic: {
      name: '集坊医馆',
      sky: ['#efe3ca', '#dcc8a4'],
      mood: 'interior',
      art: () =>
        `<rect x="-20" y="-20" width="1640" height="940" fill="#d8c3a0" opacity="0.55"/>` +
        latticeWindow(980, 120, 420, 300) +
        shelf(80, 200, 660, 4) +
        `<path d="M 0 780 L 1600 780 L 1600 920 L 0 920 Z" fill="#7a5f42" opacity="0.28"/>` +
        `<path d="M 720 780 Q 800 700 880 780" stroke="#5a432f" stroke-width="5" fill="none" opacity="0.35"/>` +
        `<g opacity="0.4"><path d="M 1160 150 q 8 70 -6 110" stroke="#4f3b28" stroke-width="2" fill="none"/><path d="M 1200 150 q -10 80 8 120" stroke="#4f3b28" stroke-width="2" fill="none"/><path d="M 1240 156 q 6 60 -4 96" stroke="#4f3b28" stroke-width="2" fill="none"/></g>` +
        dustMotes(17, 20),
      particles: 'dust',
    },
    graveyard: {
      name: '乱葬岗',
      sky: ['#e5d0b2', '#c9a883'],
      mood: 'dusk',
      art: () =>
        sunDisc(1180, 250, 96, '#c0703f', 0.55) +
        ridgeBlurred({ y: 420, amp: 120, color: '#8f7a60', opacity: 0.32, seed: 51 }, 'soft3') +
        mounds(760, '#6d5941', 0.3) +
        reeds(61, 860, '#4c3a27', 0.55) +
        bareTree(330, 780, 0.95, '#3d2c1e', 19, 0.62) +
        crows(29, 210) +
        dustMotes(21, 24),
      particles: 'dust',
    },
    notice_board: {
      name: '城门榜下',
      sky: ['#f1e1c1', '#dcc198'],
      mood: 'day',
      art: () =>
        sunDisc(1240, 185, 80, '#d9a05c', 0.55) +
        ridgeBlurred({ y: 360, amp: 60, color: '#b09a7d', opacity: 0.22, seed: 71 }, 'soft3') +
        cityWall({ y: 470, color: '#8a7358' }) +
        `<rect x="690" y="560" width="230" height="150" fill="#efe0bd" opacity="0.85" stroke="#5a432f" stroke-width="5"/>` +
        `<line x1="705" y1="590" x2="905" y2="590" stroke="#7a5f42" stroke-width="2" opacity="0.5"/><line x1="705" y1="620" x2="905" y2="620" stroke="#7a5f42" stroke-width="2" opacity="0.5"/><line x1="705" y1="650" x2="905" y2="650" stroke="#7a5f42" stroke-width="2" opacity="0.5"/>` +
        crowd(37, 800) +
        lantern(360, 520, 20, '#e8b46a') +
        lantern(1240, 520, 20, '#e8b46a'),
      particles: 'dust',
    },
    tavern: {
      name: '张飞庄前酒肆',
      sky: ['#efe0c2', '#d7bd95'],
      mood: 'interior',
      art: () =>
        `<rect x="-20" y="-20" width="1640" height="940" fill="#cdb28a" opacity="0.42"/>` +
        `<path d="M 0 120 L 1600 120 L 1600 176 L 0 176 Z" fill="#5d4630" opacity="0.5"/>` +
        `<rect x="120" y="108" width="42" height="420" fill="#5d4630" opacity="0.45"/><rect x="1440" y="108" width="42" height="420" fill="#5d4630" opacity="0.45"/>` +
        latticeWindow(640, 210, 330, 190) +
        wineJars(200, 800, 3, 3) +
        `<rect x="560" y="750" width="520" height="26" rx="6" fill="#5a432f" opacity="0.6"/><rect x="600" y="776" width="26" height="100" fill="#4f3a28" opacity="0.55"/><rect x="1014" y="776" width="26" height="100" fill="#4f3a28" opacity="0.55"/>` +
        lantern(880, 300, 30, '#eab35f') +
        dustMotes(43, 16),
      particles: 'dust',
    },
    county_inn: {
      name: '涿县客栈',
      sky: ['#efe0c3', '#d9bf98'],
      mood: 'interior',
      art: () =>
        `<rect x="-20" y="-20" width="1640" height="940" fill="#cdb28a" opacity="0.4"/>` +
        `<path d="M 0 104 L 1600 104 L 1600 164 L 0 164 Z" fill="#5d4630" opacity="0.48"/>` +
        latticeWindow(980, 190, 360, 210) +
        `<rect x="80" y="640" width="640" height="24" rx="5" fill="#5a432f" opacity="0.6"/>` +
        `<rect x="120" y="664" width="24" height="150" fill="#4f3a28" opacity="0.5"/><rect x="656" y="664" width="24" height="150" fill="#4f3a28" opacity="0.5"/>` +
        wineJars(270, 800, 2, 17) +
        lantern(300, 290, 24, '#e8b46a') +
        lantern(1260, 270, 22, '#e8b46a') +
        dustMotes(73, 14),
      particles: 'dust',
    },
    county_brothel: {
      name: '涿县青楼',
      sky: ['#f1d9c9', '#d9b39c'],
      mood: 'dusk',
      art: () =>
        `<rect x="-20" y="-20" width="1640" height="940" fill="#d8b795" opacity="0.42"/>` +
        latticeWindow(620, 150, 360, 250) +
        `<path d="M 300 100 Q 340 360 300 640 L 380 640 Q 400 360 370 100 Z" fill="#a9705d" opacity="0.3"/>` +
        `<path d="M 1240 100 Q 1200 360 1240 640 L 1160 640 Q 1140 360 1170 100 Z" fill="#a9705d" opacity="0.3"/>` +
        lantern(460, 330, 28, '#e3a06a') +
        lantern(1160, 330, 28, '#e3a06a') +
        `<rect x="560" y="730" width="520" height="24" rx="5" fill="#5a432f" opacity="0.55"/>` +
        `<rect x="600" y="754" width="24" height="90" fill="#4f3a28" opacity="0.5"/><rect x="1014" y="754" width="24" height="90" fill="#4f3a28" opacity="0.5"/>` +
        dustMotes(79, 18),
      particles: 'dust',
    },
    county_house: {
      name: '涿县民房',
      sky: ['#f2e2c4', '#dcc39d'],
      mood: 'day',
      art: () =>
        sunDisc(360, 200, 64, '#d9a05c', 0.45) +
        ridgeBlurred({ y: 400, amp: 60, color: '#b09a7d', opacity: 0.2, seed: 83 }, 'soft3') +
        roofUnit(330, 560, 400, '#4f3b2a', 0.55) +
        roofUnit(1200, 590, 340, '#4f3b2a', 0.5) +
        `<rect x="-20" y="700" width="1640" height="220" fill="#c7ad83" opacity="0.32"/>` +
        `<rect x="430" y="630" width="150" height="190" fill="#3b2b1d" opacity="0.6"/><path d="M 430 630 Q 505 570 580 630" fill="#5d4630" opacity="0.55"/>` +
        bareTree(1450, 840, 1.0, '#43301f', 31, 0.5) +
        dustMotes(89, 16),
      particles: 'dust',
    },
    county_inner: {
      name: '涿县内城',
      sky: ['#efdfc0', '#d7bd94'],
      mood: 'day',
      art: () =>
        sunDisc(1180, 180, 78, '#d9a05c', 0.5) +
        ridgeBlurred({ y: 350, amp: 50, color: '#b09a7d', opacity: 0.2, seed: 97 }, 'soft3') +
        cityWall({ y: 430, color: '#7f674c' }) +
        `<path d="M 300 430 L 300 760" stroke="#543f2c" stroke-width="7" opacity="0.45"/><path d="M 300 470 L 240 500 L 300 530 Z" fill="#8e3b2c" opacity="0.5"/>` +
        `<path d="M 1300 430 L 1300 760" stroke="#543f2c" stroke-width="7" opacity="0.45"/><path d="M 1300 470 L 1360 500 L 1300 530 Z" fill="#8e3b2c" opacity="0.5"/>` +
        reeds(101, 860, '#5a442f', 0.24) +
        dustMotes(103, 20),
      particles: 'dust',
    },
    county_exit: {
      name: '涿县城门',
      sky: ['#efdfc0', '#d8bf98'],
      mood: 'day',
      art: () =>
        sunDisc(1240, 210, 82, '#d9a05c', 0.5) +
        ridgeBlurred({ y: 390, amp: 110, color: '#8f7a5f', opacity: 0.32, seed: 107 }, 'soft3') +
        cityWall({ y: 380, color: '#80684e' }) +
        `<path d="M 700 900 L 900 900 L 960 620 L 640 620 Z" fill="#c9ae83" opacity="0.5"/>` +
        `<path d="M 1080 300 L 1080 700" stroke="#543f2c" stroke-width="8" opacity="0.5"/><path d="M 1080 330 L 1010 370 L 1080 410 Z" fill="#8e3b2c" opacity="0.55"/>` +
        reeds(109, 840, '#5a442f', 0.3) +
        dustMotes(113, 30),
      particles: 'dust',
    },
    county_tavern: {
      name: '涿县酒肆',
      sky: ['#eddcc0', '#d4b98f'],
      mood: 'interior',
      art: () =>
        `<rect x="-20" y="-20" width="1640" height="940" fill="#cdb28a" opacity="0.44"/>` +
        `<path d="M 0 116 L 1600 116 L 1600 176 L 0 176 Z" fill="#5d4630" opacity="0.5"/>` +
        `<rect x="120" y="104" width="38" height="410" fill="#5d4630" opacity="0.42"/><rect x="1442" y="104" width="38" height="410" fill="#5d4630" opacity="0.42"/>` +
        latticeWindow(660, 200, 330, 190) +
        wineJars(180, 820, 4, 127) +
        `<rect x="520" y="720" width="520" height="24" rx="5" fill="#5a432f" opacity="0.6"/>` +
        `<rect x="560" y="744" width="24" height="110" fill="#4f3a28" opacity="0.5"/><rect x="976" y="744" width="24" height="110" fill="#4f3a28" opacity="0.5"/>` +
        `<rect x="560" y="690" width="520" height="16" rx="4" fill="#5a432f" opacity="0.4"/>` +
        lantern(880, 300, 30, '#eab35f') +
        dustMotes(131, 18),
      particles: 'dust',
    },
    county_casino: {
      name: '涿县赌场',
      sky: ['#e4cba9', '#c6a37c'],
      mood: 'interior',
      art: () =>
        `<rect x="-20" y="-20" width="1640" height="940" fill="#bfa17c" opacity="0.5"/>` +
        `<path d="M 0 90 L 1600 90 L 1600 150 L 0 150 Z" fill="#4f3a28" opacity="0.55"/>` +
        latticeWindow(1180, 180, 300, 180) +
        `<rect x="440" y="600" width="720" height="30" rx="8" fill="#4a3522" opacity="0.65"/>` +
        `<rect x="500" y="630" width="28" height="200" fill="#3f2d1e" opacity="0.55"/><rect x="1072" y="630" width="28" height="200" fill="#3f2d1e" opacity="0.55"/>` +
        `<ellipse cx="800" cy="590" rx="90" ry="26" fill="#3a2a1b" opacity="0.6"/><ellipse cx="800" cy="582" rx="70" ry="16" fill="#8d6c48" opacity="0.5"/>` +
        `<circle cx="770" cy="578" r="5" fill="#e6d3ad" opacity="0.8"/><circle cx="792" cy="582" r="5" fill="#e6d3ad" opacity="0.8"/><circle cx="814" cy="577" r="5" fill="#e6d3ad" opacity="0.8"/>` +
        lantern(300, 320, 26, '#e0a258') +
        dustMotes(137, 34),
      particles: 'dust',
    },
    county_shelter: {
      name: '涿县乞所',
      sky: ['#ddc6a8', '#bfa07f'],
      mood: 'dusk',
      art: () =>
        `<rect x="-20" y="-20" width="1640" height="940" fill="#c4a883" opacity="0.48"/>` +
        `<path d="M 0 120 L 1600 120 L 1600 170 L 0 170 Z" fill="#5d4630" opacity="0.4"/>` +
        `<path d="M 180 120 Q 230 420 180 760 L 250 760 Q 280 420 240 120 Z" fill="#7e6347" opacity="0.35"/>` +
        `<path d="M 1400 120 Q 1350 420 1400 760 L 1330 760 Q 1300 420 1340 120 Z" fill="#7e6347" opacity="0.35"/>` +
        `<g opacity="0.34">${Array.from({ length: 18 }, (_, i) => `<path d="M ${80 + i * 86} 820 Q ${100 + i * 86} 770 ${120 + i * 86} 820" stroke="#6b5339" stroke-width="2" fill="none"/>`).join('')}</g>` +
        `<ellipse cx="800" cy="500" rx="280" ry="180" fill="#e7c98f" opacity="0.18" filter="url(#soft3)"/>` +
        crows(139, 200) +
        dustMotes(149, 28),
      particles: 'dust',
    },
    taoyuan: {
      name: '桃园',
      sky: ['#f6e4cf', '#e7c3ae'],
      mood: 'spring',
      art: () =>
        sunDisc(1220, 220, 110, '#d98f7a', 0.5) +
        ridgeBlurred({ y: 400, amp: 100, color: '#b79a80', opacity: 0.22, seed: 91 }, 'soft3') +
        `<path d="M 0 900 L 1600 900 L 1450 690 L 150 690 Z" fill="#c9ae86" opacity="0.3"/>` +
        peachTree(210, 860, 1.45, 101) +
        peachTree(1480, 880, 1.6, 107) +
        peachTree(720, 930, 0.9, 113) +
        `<g opacity="0.35">${Array.from({ length: 12 }, (_, i) => `<circle cx="${120 + i * 128}" cy="${780 + (i % 3) * 26}" r="${10 + (i % 4) * 5}" fill="#e8b7b8"/>`).join('')}</g>`,
      particles: 'petals',
    },
  };

  // ---------- 画片装配 ----------
  // 背景命名与三端裁切规格都在 assets.js（与街景招牌共用同一份配置）。

  function artFor(locationId) {
    const spec = SCENES[locationId] || SCENES.zhuo_road;
    return spec;
  }

  function buildSvg(spec) {
    const id = `sc${Math.random().toString(36).slice(2, 7)}`;
    const soft = (std) => `<filter id="${id}-b${std}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${std}"/></filter>`;
    const art = spec.art();
    // 配方里用到的固定滤镜名映射到本次生成的唯一 id
    const mapped = art
      .replaceAll('url(#soft3)', `url(#${id}-b3)`)
      .replaceAll('url(#soft4)', `url(#${id}-b4)`)
      .replaceAll('url(#soft2)', `url(#${id}-b2)`)
      .replaceAll('url(#soft)', `url(#${id}-b3)`);
    return `<svg class="scene-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>${soft(2)}${soft(3)}${soft(4)}</defs>
      <g class="scene-art-inner">${mapped}</g>
    </svg>`;
  }

  function makeParticles(kind) {
    if (!kind) return '';
    const count = kind === 'petals' ? 22 : 18;
    let out = '';
    for (let i = 0; i < count; i++) {
      const left = (Math.random() * 100).toFixed(2);
      const delay = (Math.random() * 10).toFixed(2);
      const dur = (kind === 'petals' ? 9 + Math.random() * 9 : 12 + Math.random() * 12).toFixed(2);
      const size = kind === 'petals' ? 4 + Math.random() * 5 : 2 + Math.random() * 2;
      const cls = kind === 'petals' ? 'petal' : 'mote';
      out += `<span class="particle ${cls}" style="--x:${left}%;--delay:-${delay}s;--dur:${dur}s;--size:${size.toFixed(1)}px"></span>`;
    }
    return out;
  }

  const Scenes = {
    specFor: artFor,
    /** 注入内容包：locations[].backgroundImage 决定背景图目录，缺省回退到地点 ID。 */
    configure(pack) {
      if (SG.Assets) SG.Assets.configure(pack);
      // configure 后下一幕必须重新判定，不能沿用旧的 currentId。
      this.currentId = null;
    },
    init(container) {
      this.container = container;
      this.currentId = null;
      this.layer = null;
      this.gen = 0;
      this.variant = null;
      this._timers = new Set();
      this._boundResize = false;
      if (!this._boundResize) {
        this._boundResize = true;
        let raf = 0;
        const onResize = () => {
          if (raf) return;
          raf = requestAnimationFrame(() => {
            raf = 0;
            this.refreshVariant();
          });
        };
        window.addEventListener('resize', onResize);
        window.addEventListener('orientationchange', onResize);
      }
    },
    /** 记账的定时器：切场景 / 读档 / 回标题时能一次清干净。 */
    later(fn, ms) {
      const t = setTimeout(() => {
        this._timers.delete(t);
        fn();
      }, ms);
      this._timers.add(t);
      return t;
    },
    /**
     * 作废所有在途图片请求与延时清理：
     * 旧请求晚到不得覆盖新场景，旧场景的淡出也不能踩到新层。
     */
    cancel() {
      this.gen += 1;
      for (const t of this._timers) clearTimeout(t);
      this._timers.clear();
      return this.gen;
    },
    /** 视口档位变了（旋转 / 改窗口）：只有真换档才重取，同档不打扰。 */
    refreshVariant() {
      if (!this.currentId || !this.layer) return false;
      const next = SG.Assets ? SG.Assets.currentVariant().name : null;
      if (!next || next === this.variant) return false;
      this.show(this.currentId, { force: true });
      return true;
    },
    /**
     * 切换场景。
     * 只请求当前视口适用的那一档背景；先立替代画（程序化 SVG），
     * 图到了、而且这一层还是当前场景，才换上照片底。
     */
    show(locationId, opts) {
      if (!this.container) return;
      const spec = artFor(locationId);
      const force = !!(opts && opts.force);
      if (this.currentId === locationId && this.layer && !force) return spec;

      const token = this.cancel(); // 旧场景的在途请求到此作废
      const layer = document.createElement('div');
      layer.className = 'scene-layer';
      layer.style.setProperty('--sky-top', spec.sky[0]);
      layer.style.setProperty('--sky-bottom', spec.sky[1]);

      const particlesHtml = `<div class="scene-particles">${makeParticles(spec.particles)}</div>`;
      const paintSvg = () => {
        if (token !== this.gen) return;
        layer.innerHTML = `${buildSvg(spec)}${particlesHtml}`;
        layer.classList.remove('has-photo');
      };
      const paintPhoto = (img) => {
        if (token !== this.gen) return; // 晚到的旧图：丢弃
        const wrap = document.createElement('div');
        wrap.className = 'scene-picture';
        img.className = 'scene-bg-image';
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        wrap.appendChild(img);
        layer.innerHTML = '';
        layer.appendChild(wrap);
        layer.insertAdjacentHTML('beforeend', particlesHtml);
        layer.classList.add('has-photo');
      };

      // 替代画先立起来：不留空白，也不等图。
      paintSvg();

      const variant = SG.Assets ? SG.Assets.currentVariant() : { name: 'desktop' };
      this.variant = variant.name;
      if (SG.Assets) {
        const primary = SG.Assets.backgroundPath(locationId, variant.name);
        SG.Assets.load(primary)
          .then(paintPhoto)
          .catch(() => {
            // 只有“这一档”缺图才退回 PNG 同档；其它尺寸缺不缺与本场景无关，
            // 更不该因为别的尺寸缺失而退回替代画。
            const fallback = SG.Assets.backgroundPath(locationId, variant.name, 'png');
            if (fallback === primary) return null;
            return SG.Assets.load(fallback).then(paintPhoto);
          })
          .catch(() => {
            /* 两种格式都没有：保持替代画，不阻挡剧情 */
          });
      }

      this.container.appendChild(layer);
      // 强制一帧后再加 active，保证过渡生效
      void layer.offsetWidth;
      layer.classList.add('is-active');
      const old = this.layer;
      if (old && old !== layer) {
        old.classList.remove('is-active');
        this.later(() => old.remove(), 700);
      }
      this.layer = layer;
      this.currentId = locationId;
      return spec;
    },
    /** 下一幕是否需要先取图（内容侧给出下一个节点的地点，UI 在空闲时预取）。 */
    prefetch(locationId) {
      if (!SG.Assets || !locationId || locationId === this.currentId) return;
      SG.Assets.prefetch(SG.Assets.backgroundPath(locationId, SG.Assets.currentVariant().name));
    },
    get currentName() {
      return (this.currentId && (SCENES[this.currentId] || {}).name) || '';
    },
  };

  SG.Scenes = Scenes;
  SG.SCENE_NAMES = Object.fromEntries(Object.entries(SCENES).map(([k, v]) => [k, v.name]));
})(typeof globalThis !== 'undefined' ? globalThis : this);
