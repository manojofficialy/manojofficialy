#!/usr/bin/env node
// Builds every image in assets/{dark,light}/ and README.md from scripts/profile.js.
// No npm packages needed (Node 18+).   Usage:  node scripts/build.js
// Pass --offline to skip fetching the contribution calendar and reuse assets/data/contributions.json.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const P = require('./profile');
const ICONS = require('./icons.json');
const OFFLINE = process.argv.includes('--offline');

// ── themes ──────────────────────────────────────────────────
const THEMES = {
  dark: {
    bg: '#141516', bg2: '#1B1C1E', line: '#2A2C2F', text: '#ECEDEE', text2: '#CFD1D4',
    muted: '#8E9196', dim: '#5C5F64', accent: '#B4B8BE', grid: '#1F2123',
    hl: '#B4B8BE', // highlights 10+, B.Sc IT, CCNA: "Aviontive" grey
    big: '#B4B8BE', // activity stats 50, 1, 8: "Aviontive" grey
    foot: '#B4B8BE', // hero line "Web dev intern | 10+ | Open to...": same grey as "Aviontive"
  },
  light: {
    bg: '#F7F7F8', bg2: '#EEEFF1', line: '#DCDEE1', text: '#18191B', text2: '#36383C',
    muted: '#6A6E74', dim: '#A2A6AC', accent: '#50555C', grid: '#EBECEE',
    big: '#50555C', // big numbers (10+, B.Sc IT, CCNA, activity stats): "Aviontive" grey, light mode only
    foot: '#50555C', // hero line "Web dev intern | 10+ | Open to...": same grey as "Aviontive" (light mode only)
    head: '#50555C', // section headers: same grey as "Aviontive" (light mode only)
  },
};

// ── fonts (embedded so GitHub renders them inside <img>) ────
const FONT_FILES = {
  serif: ['MS', 'serif.woff2', 400, 'normal'],
  serifI: ['MS', 'serif-italic.woff2', 400, 'italic'],
  sans: ['MI', 'sans.woff2', 400, 'normal'],
  sans6: ['MI', 'sans-600.woff2', 600, 'normal'],
  mono: ['MJ', 'mono.woff2', 400, 'normal'],
  mono7: ['MJ', 'mono-700.woff2', 700, 'normal'],
};
const fontCache = {};
let photoCache;
function fontCSS(keys) {
  return keys.map(k => {
    const [fam, file, weight, style] = FONT_FILES[k];
    fontCache[file] ??= fs.readFileSync(path.join(__dirname, 'fonts', file)).toString('base64');
    return `@font-face{font-family:'${fam}';src:url(data:font/woff2;base64,${fontCache[file]}) format('woff2');font-weight:${weight};font-style:${style}}`;
  }).join('');
}
const FAM = {
  serif: `font-family:'MS',Georgia,serif`,
  sans: `font-family:'MI',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif`,
  mono: `font-family:'MJ',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`,
};

// ── helpers ─────────────────────────────────────────────────
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r = n => Math.round(n * 100) / 100;

// rough text width, good enough for wrapping and fitting
function tw(str, size, kind = 'sans', ls = 0) {
  let w = 0;
  for (const ch of str) {
    if (kind === 'mono') { w += 0.6; continue; }
    if (kind === 'serif') {
      if (ch === ' ') w += 0.24; else if (/[A-Z]/.test(ch)) w += 0.6; else if (/[0-9]/.test(ch)) w += 0.5;
      else if (/[iljtf.,'!:;|]/.test(ch)) w += 0.24; else if (/[mw]/.test(ch)) w += 0.66; else w += 0.43;
      continue;
    }
    if (ch === ' ') w += 0.27; else if (/[iljtf.,'!:;|I]/.test(ch)) w += 0.29; else if (/[mwMW]/.test(ch)) w += 0.84;
    else if (/[A-Z]/.test(ch)) w += 0.68; else if (/[0-9]/.test(ch)) w += 0.6; else w += 0.555;
  }
  return w * size + ls * [...str].length;
}
function wrap(text, size, kind, maxW) {
  const words = text.split(/\s+/); const lines = []; let cur = '';
  for (const wd of words) {
    const t = cur ? cur + ' ' + wd : wd;
    if (tw(t, size, kind) > maxW && cur) { lines.push(cur); cur = wd; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function svg({ w, h, title, fonts, css = '', body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>${fontCSS(fonts)}.se{${FAM.serif}}.sa{${FAM.sans}}.mo{${FAM.mono}}${css}</style>${body}</svg>`;
}
const card = (t, w, h, rx = 14, x = 1, y = 1) => `<rect x="${x}" y="${y}" width="${w - 2}" height="${h - 2}" rx="${rx}" fill="${t.bg}" stroke="${t.line}"/>`;
function icon(key, x, y, size, fill) {
  const d = ICONS[key]; if (!d) return '';
  return `<g transform="translate(${r(x)} ${r(y)}) scale(${r(size / 24)})"><path d="${d}" fill="${fill}"/></g>`;
}
const arrow = (x, y, s, c) => `<path d="M${x} ${y + s}L${x + s} ${y}M${x + s * 0.3} ${y}H${x + s}V${y + s * 0.7}" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a, b, k) { const A = hex2rgb(a), B = hex2rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

// ── 1. hero ─────────────────────────────────────────────────
function hero(t) {
  const W = 1200, H = 460, X = 56;
  const H0 = P.hero;
  // fit rotating phrases into the left column
  const maxW = 650;
  const size = Math.min(76, ...H0.rotating.map(s => Math.floor(maxW / tw(s, 1, 'serif'))));
  const phrases = H0.rotating.map((s, i) => `<text class="se ph p${i}" x="${X}" y="276" font-size="${size}" font-style="italic" fill="${t.accent}">${esc(s)}</text>`).join('');
  const n = H0.rotating.length, per = 4, T = n * per;
  const kf = `@keyframes ph{0%{opacity:0;transform:translateY(14px)}${r(100 / n * 0.12)}%{opacity:1;transform:translateY(0)}${r(100 / n * 0.88)}%{opacity:1;transform:translateY(0)}${r(100 / n)}%{opacity:0;transform:translateY(-10px)}100%{opacity:0}}`
    + H0.rotating.map((_, i) => `.p${i}{animation:ph ${T}s ${i * per}s infinite both}`).join('');

  // portrait panel (photo from scripts/${H0.photo})
  const fx = 760, fy = 28, fw = 412, fh = 404, cx = fx + fw / 2;
  let grid = '';
  for (let gx = fx + 34; gx < fx + fw; gx += 34) grid += `M${gx} ${fy}V${fy + fh}`;
  for (let gy = fy + 34; gy < fy + fh; gy += 34) grid += `M${fx} ${gy}H${fx + fw}`;
  photoCache ??= fs.readFileSync(path.join(__dirname, H0.photo)).toString('base64');
  const ph = 310, pw = Math.round(ph * 440 / 583), px = cx - pw / 2, py = fy + fh - ph, gy = py + ph * 0.34;
  const fig = `
  <defs>
    <clipPath id="box"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}"/></clipPath>
    <radialGradient id="glow"><stop offset="0" stop-color="${t.accent}" stop-opacity="${t.glow ?? .55}"/><stop offset=".55" stop-color="${t.accent}" stop-opacity="${(t.glow ?? .55) * 0.25}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>
    <linearGradient id="fadeG" x1="0" y1="0" x2="0" y2="1"><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="fade"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="url(#fadeG)"/></mask>
  </defs>
  <g clip-path="url(#box)">
    <path d="${grid}" stroke="${t.grid}" stroke-width="1"/>
    <circle cx="${cx}" cy="${r(gy)}" r="135" fill="url(#glow)"><animate attributeName="r" values="126;146;126" dur="6s" repeatCount="indefinite"/></circle>
    <circle cx="${cx}" cy="${r(gy)}" r="110" fill="none" stroke="${t.accent}" stroke-opacity=".35" stroke-dasharray="2 6"/>
    <image href="data:image/webp;base64,${photoCache}" x="${px}" y="${py}" width="${pw}" height="${ph}" mask="url(#fade)" preserveAspectRatio="xMidYMax meet"/>
  </g>
  <path d="M${fx + 8} ${fy + 22}V${fy + 8}H${fx + 22}M${fx + fw - 22} ${fy + 8}H${fx + fw - 8}V${fy + 22}M${fx + 8} ${fy + fh - 22}V${fy + fh - 8}H${fx + 22}M${fx + fw - 22} ${fy + fh - 8}H${fx + fw - 8}V${fy + fh - 22}" stroke="${t.muted}" stroke-width="1.2" fill="none"/>
  <text class="mo" x="${fx + fw - 14}" y="${fy + fh - 16}" font-size="10.5" letter-spacing="1.6" fill="${t.muted}" text-anchor="end">${esc(H0.figureNote.toUpperCase())}</text>`;

  const foot = H0.footer.map(s => esc(s.toUpperCase())).join(`<tspan fill="${t.dim}">  |  </tspan>`);
  const body = `${card(t, W, H, 16)}
  <g transform="translate(${X - 1} 63) scale(.6)"><path class="heart" d="M10 18.2 1.9 10.3A5 5 0 0 1 10 3.6a5 5 0 0 1 8.1 6.7Z" fill="${t.accent}"/></g>
  <text class="mo" x="${X + 20}" y="75" font-size="12.5" letter-spacing="2.2" fill="${t.label ?? t.muted}">${esc(H0.label.toUpperCase())}</text>
  <text class="se" x="${X - 3}" y="190" font-size="96" fill="${t.text}">${esc(H0.lead)}</text>
  ${phrases}
  <path d="M${X} 318H${X + 640}" stroke="${t.line}"/>
  ${H0.blurb.map((l, i) => `<text class="sa" x="${X}" y="${352 + i * 26}" font-size="16.5" fill="${t.muted}">${esc(l)}</text>`).join('')}
  <text class="mo" x="${X}" y="420" font-size="11.5" font-weight="700" letter-spacing="1.4" fill="${t.foot ?? t.text}">${foot}</text>
  ${fig}`;
  return svg({ w: W, h: H, title: `${P.name}, ${H0.label.split('—')[1].trim().toLowerCase()}. ${H0.lead} ${H0.rotating.join(', ')}.`, fonts: ['serif', 'serifI', 'sans', 'mono', 'mono7'], css: kf + `.heart{transform-box:fill-box;transform-origin:center;animation:hb 1.6s ease-in-out infinite}@keyframes hb{0%,45%,100%{transform:scale(1)}15%{transform:scale(1.2)}30%{transform:scale(1.05)}}`, body });
}

// ── 2. highlights ───────────────────────────────────────────
function highlights(t) {
  // boxed like the hero card: rounded card, columns split by thin lines
  const W = 1200, H = 156, PAD = 24, n = P.highlights.length, cw = (W - PAD * 2) / n;
  let body = card(t, W, H, 16);
  P.highlights.forEach((h, i) => {
    const x0 = PAD + i * cw, x = x0 + 32;
    if (i) body += `<path d="M${r(x0)} 34V${H - 34}" stroke="${t.line}"/>`;
    const size = Math.min(58, Math.floor((cw - 64) / tw(h.big, 1, 'serif')));
    body += `<g class="hl" style="animation-delay:${i * 0.12}s"><text class="se" x="${r(x)}" y="88" font-size="${size}" fill="${i === 0 ? t.accent : (t.hl ?? t.big ?? t.text)}">${esc(h.big)}</text>
    <text class="mo" x="${r(x + 2)}" y="120" font-size="10.5" letter-spacing="1.6" fill="${t.muted}">${esc(h.small.toUpperCase())}</text></g>`;
  });
  const css = `.hl{animation:up .9s cubic-bezier(.2,.7,.2,1) both}@keyframes up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}`;
  return svg({ w: W, h: H, title: P.highlights.map(h => `${h.big} (${h.small})`).join(' · '), fonts: ['serif', 'mono'], css, body });
}

// ── 3. section headers ──────────────────────────────────────
function header(t, [, num, title, right]) {
  const W = 1200, H = 92, tw0 = tw(title, 46, 'serif');
  const body = `
  <text class="mo" x="4" y="60" font-size="13" fill="${t.head ?? t.accent}">${num}</text>
  <text class="se" x="40" y="64" font-size="46" fill="${t.head ?? t.text}">${esc(title)}</text>
  <path d="M0 82H${W}" stroke="${t.line}"/>
  <path class="ul" d="M40 81H${r(40 + tw0)}" stroke="${t.head ?? t.accent}" stroke-width="2" stroke-dasharray="${r(tw0)}" stroke-dashoffset="${r(tw0)}"/>
  <text class="mo" x="${W - 4}" y="60" font-size="11" letter-spacing="2.2" fill="${t.head ?? t.muted}" text-anchor="end">${esc(right.toUpperCase())}</text>`;
  const css = `.ul{animation:ul 1.4s .2s cubic-bezier(.6,0,.2,1) forwards}@keyframes ul{to{stroke-dashoffset:0}}`;
  return svg({ w: W, h: H, title: `${num} ${title}`, fonts: ['serif', 'mono'], css, body });
}

// ── 4. experience ───────────────────────────────────────────
function experience(t) {
  const W = 1200, RX = 290, TX = 318, wrapW = W - TX - 60;
  let y = 0, inner = '';
  for (const e of P.experience) {
    const top = y + 40;
    let by = top + 116, bullets = '';
    for (const p of e.points) {
      const lines = wrap(p, 15.5, 'sans', wrapW);
      bullets += `<text class="sa" x="${RX}" y="${by}" font-size="15.5" fill="${t.accent}">—</text>`;
      lines.forEach((l, i) => { bullets += `<text class="sa" x="${TX}" y="${by + i * 25}" font-size="15.5" fill="${t.text2}">${esc(l)}</text>`; });
      by += lines.length * 25 + 14;
    }
    const tagY = by + 18;
    inner += `
    <text class="mo" x="44" y="${top + 22}" font-size="12" letter-spacing="1.6" fill="${t.muted}">${esc(e.dates.toUpperCase())}</text>
    <text class="mo" x="44" y="${top + 44}" font-size="11" letter-spacing="1.6" fill="${t.dim}">${esc(e.kind.toUpperCase())}</text>
    <path d="M240 ${top + 18}V${tagY}" stroke="${t.line}" stroke-width="1.5"/>
    <path d="M240 ${top + 24}L246.5 ${top + 12}L240 ${top + 15}L233.5 ${top + 12}Z" fill="${t.accent}"><animateTransform attributeName="transform" type="translate" values="0 0;0 4;0 0" dur="2.2s" repeatCount="indefinite"/></path>
    <text class="mo" x="${RX}" y="${top + 22}" font-size="12" letter-spacing="1.8" fill="${t.accent}">${esc(e.org.toUpperCase())}</text>
    <text class="se" x="${RX - 2}" y="${top + 70}" font-size="40" fill="${t.text}">${esc(e.role)}</text>
    ${bullets}
    <text class="mo" x="${RX}" y="${tagY}" font-size="12" fill="${t.muted}">${e.tags.map(esc).join(`<tspan fill="${t.dim}"> / </tspan>`)}</text>`;
    y = tagY + 10;
  }
  const H = y + 40;
  const alt = P.experience.map(e => `${e.role}, ${e.org.split('—')[0].trim()} (${e.dates}): ${e.points.join(' ')}`).join(' ');
  return svg({ w: W, h: H, title: alt, fonts: ['serif', 'sans', 'mono'], body: card(t, W, H, 16) + inner });
}

// ── 5. project cards ────────────────────────────────────────
function projectCard(t, p, i) {
  const W = 600, H = 284, X = 30;
  const lines = wrap(p.desc, 15, 'sans', W - X * 2 - 6).slice(0, 3);
  const tSize = Math.min(46, Math.floor((W - X * 2 - 50) / tw(p.title, 1, 'serif')));
  const live = /live/i.test(p.badge);
  const body = `${card(t, W, H)}
  <text class="mo" x="${X}" y="44" font-size="11" fill="${t.accent}">${String(i + 1).padStart(2, '0')}</text>
  <text class="mo" x="${X + 28}" y="44" font-size="11" letter-spacing="1.6" fill="${t.muted}">${esc(p.kicker.toUpperCase())}</text>
  ${live ? `<circle cx="${W - X - tw(p.badge.toUpperCase(), 11, 'mono', 1.6) - 12}" cy="40" r="3.5" fill="${t.accent}"><animate attributeName="opacity" values="1;.25;1" dur="2s" repeatCount="indefinite"/></circle>` : ''}
  <text class="mo" x="${W - X}" y="44" font-size="11" font-weight="700" letter-spacing="1.6" fill="${t.text}" text-anchor="end">${esc(p.badge.toUpperCase())}</text>
  <text class="se" x="${X - 2}" y="110" font-size="${tSize}" fill="${t.text}">${esc(p.title)}</text>
  ${icon(p.icon, W - X - 24, 84, 24, t.muted)}
  ${lines.map((l, k) => `<text class="sa" x="${X}" y="${152 + k * 23}" font-size="15" fill="${t.muted}">${esc(l)}</text>`).join('')}
  <path d="M${X} 230H${W - X}" stroke="${t.line}"/>
  <text class="mo" x="${X}" y="258" font-size="11.5" fill="${t.dim}">${p.tags.map(esc).join(' / ')}</text>
  <text class="sa" x="${W - X - 18}" y="258" font-size="14" font-weight="600" fill="${t.accent}" text-anchor="end">${esc(p.linkLabel)}</text>
  ${arrow(W - X - 11, 247, 10, t.accent)}`;
  return svg({ w: W, h: H, title: `${p.title}: ${p.desc}`, fonts: ['serif', 'sans', 'sans6', 'mono', 'mono7'], body });
}

// ── 6. about terminal ───────────────────────────────────────
function terminal(t) {
  const W = 1200, X = 36, Y0 = 92, LH = 27, FS = 15, CW = FS * 0.6, T = 20;
  const T0 = P.terminal;
  const [user, at] = P.host.split('@');
  const promptW = (P.host + ' ~ $ ').length * CW;
  const lines = [];
  const prompt = (cmd) => ({ cmd, html: `<tspan fill="${t.accent}">${esc(user)}</tspan><tspan fill="${t.muted}">@${esc(at)} ~ $ </tspan>` });
  lines.push(prompt('whoami'));
  lines.push({ html: `<tspan fill="${t.text}" font-weight="700">  ${esc(T0.whoami.split('·')[0].trim())}</tspan><tspan fill="${t.muted}">  ·${esc(T0.whoami.split('·').slice(1).join('·'))}</tspan>` });
  lines.push(prompt('cat focus.md'));
  for (const [k, v] of T0.focus) lines.push({ html: `<tspan fill="${t.accent}">  – </tspan><tspan fill="${t.text}" font-weight="700">${esc(k.padEnd(17))}</tspan><tspan fill="${t.muted}">${esc(v)}</tspan>` });
  lines.push(prompt('cat path.md'));
  lines.push({ html: `<tspan fill="${t.muted}">  ${esc(T0.path)}</tspan>` });
  lines.push({ ...prompt(''), last: true });
  const H = Y0 + (lines.length - 1) * LH + 48;

  // timeline: type each command, then show its output
  let time = 0.6; const step = 0.075, end = T - 1.2;
  const kt = s => r(Math.min(s, end) / T);
  let clips = '', body = '';
  lines.forEach((ln, i) => {
    const y = Y0 + i * LH;
    const show = time;
    const vis = `<animate attributeName="opacity" dur="${T}s" repeatCount="indefinite" calcMode="discrete" values="0;1;0" keyTimes="0;${kt(show)};${kt(end)}"/>`;
    let typed = '';
    if (ln.cmd) {
      const x0 = X + promptW, n = ln.cmd.length;
      const ws = [0], ks = [0];
      for (let c = 1; c <= n; c++) { ws.push(r(c * CW)); ks.push(kt(show + 0.35 + c * step)); }
      ws.push(0); ks.push(kt(end));
      clips += `<clipPath id="c${i}"><rect x="${x0}" y="${y - 20}" height="28" width="${r(n * CW)}"><animate attributeName="width" dur="${T}s" repeatCount="indefinite" calcMode="discrete" values="${ws.join(';')}" keyTimes="${ks.join(';')}"/></rect></clipPath>`;
      typed = `<text class="mo" x="${x0}" y="${y}" font-size="${FS}" fill="${t.text}" font-weight="700" clip-path="url(#c${i})" xml:space="preserve">${esc(ln.cmd)}</text>`;
      time = show + 0.35 + n * step + 0.45;
    } else time = show + 0.18;
    const cursor = ln.last ? `<rect x="${X + promptW + 2}" y="${y - 15}" width="9" height="19" fill="${t.accent}"><animate attributeName="opacity" values="1;0" dur="1s" calcMode="discrete" repeatCount="indefinite"/></rect>` : '';
    body += `<g>${vis}<text class="mo" x="${X}" y="${y}" font-size="${FS}" xml:space="preserve">${ln.html}</text>${typed}${cursor}</g>`;
  });
  const bar = `<path d="M1 44H${W - 1}" stroke="${t.line}"/>${[24, 44, 64].map(x => `<circle cx="${x}" cy="23" r="5.5" fill="none" stroke="${t.dim}"/>`).join('')}
  <text class="mo" x="${W / 2}" y="27" font-size="11" fill="${t.dim}" text-anchor="middle">${esc(P.host)} — zsh</text>`;
  const alt = `${T0.whoami}. Focus: ${T0.focus.map(f => `${f[0]} (${f[1]})`).join(', ')}. Path: ${T0.path}.`;
  return svg({ w: W, h: H, title: alt, fonts: ['mono', 'mono7'], body: `${card(t, W, H, 14)}${bar}<defs>${clips}</defs>${body}` });
}

// ── 7. toolbox marquee ──────────────────────────────────────
function stack(t) {
  const W = 1200, PH = 44, GAP = 12, rowsY = [14, 72], H = 130;
  let body = '', css = '';
  P.stack.forEach((row, ri) => {
    let x = 0, set = '';
    for (const [key, label] of row) {
      const w = 46 + tw(label, 14.5, 'sans') + 22;
      set += `<g><rect x="${r(x)}" y="0" width="${r(w)}" height="${PH}" rx="${PH / 2}" fill="${t.bg}" stroke="${t.line}"/>${icon(key, x + 18, 13, 18, t.text)}<text class="sa" x="${r(x + 46)}" y="27.5" font-size="14.5" font-weight="600" fill="${t.text}">${esc(label)}</text></g>`;
      x += w + GAP;
    }
    const setW = r(x), copies = Math.ceil(W / setW) + 1;
    let all = '';
    for (let c = 0; c < copies; c++) all += `<g transform="translate(${r(c * setW)} 0)">${set}</g>`;
    const dur = r(setW / 32);
    css += `.r${ri}{animation:m${ri} ${dur}s linear infinite}@keyframes m${ri}{from{transform:translateX(${ri ? -setW : 0}px)}to{transform:translateX(${ri ? 0 : -setW}px)}}`;
    body += `<g transform="translate(0 ${rowsY[ri]})"><g class="r${ri}">${all}</g></g>`;
  });
  const defs = `<defs><linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".08" stop-color="#fff"/><stop offset=".92" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask></defs>`;
  const alt = P.stack.flat().map(s => s[1]).join(', ');
  return svg({ w: W, h: H, title: alt, fonts: ['sans6'], css, body: `${defs}<g mask="url(#m)">${body}</g>` });
}

// ── 8. activity (contribution skyline) ──────────────────────
async function getContributions() {
  const cacheFile = path.join(ROOT, 'assets', 'data', 'contributions.json');
  if (!OFFLINE) {
    try {
      const res = await fetch(`https://github.com/users/${P.github}/contributions`, { headers: { 'User-Agent': 'profile-readme-build' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const html = await res.text();
      const counts = {};
      for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)</g)) {
        const n = /^No contributions/.test(m[2]) ? 0 : parseInt(m[2].replace(/,/g, ''), 10);
        counts[m[1]] = isNaN(n) ? 0 : n;
      }
      const days = [];
      for (const m of html.matchAll(/data-date="([^"]+)"\s+id="([^"]+)"[^>]*data-level="(\d)"/g)) days.push({ date: m[1], level: +m[3], count: counts[m[2]] ?? 0 });
      if (!days.length) throw new Error('no days parsed');
      days.sort((a, b) => a.date.localeCompare(b.date));
      fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
      fs.writeFileSync(cacheFile, JSON.stringify({ fetched: new Date().toISOString().slice(0, 10), days }));
      return { fetched: new Date().toISOString().slice(0, 10), days };
    } catch (e) { console.warn('! could not fetch contributions:', e.message, '— using cache'); }
  }
  if (fs.existsSync(cacheFile)) return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  return { fetched: '—', days: [] };
}
let artCache;
function art() {
  // GIF from scripts/${P.activityArt}, centred in the right half of the card (x 500–1200)
  const file = path.join(__dirname, P.activityArt);
  artCache ??= fs.readFileSync(file).toString('base64');
  const h = 300, w = Math.round(h * 236 / 220), x = 350 - w / 2, y = 240 - h / 2;
  return `<image href="data:image/gif;base64,${artCache}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
}
function activity(t, data) {
  const W = 1200, H = 480;
  const days = data.days;
  const total = days.reduce((s, d) => s + d.count, 0);
  const active = days.filter(d => d.count > 0).length;
  let longest = 0, run = 0;
  for (const d of days) { run = d.count ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) { if (days[i].count) current++; else if (i === days.length - 1) continue; else break; }
  const max = Math.max(1, ...days.map(d => d.count));

  // isometric skyline
  const s = 10, c30 = 0.866, s30 = 0.5, ox = 680, oy = 150, maxH = 96;
  const first = days.length ? new Date(days[0].date + 'T00:00:00Z').getUTCDay() : 0;
  const cells = days.map((d, i) => { const k = i + first; return { ...d, w: Math.floor(k / 7), d: k % 7 }; });
  cells.sort((a, b) => (a.w + a.d) - (b.w + b.d) || a.w - b.w);
  const lv = [t.bg2, mix(t.bg2, t.accent, 0.35), mix(t.bg2, t.accent, 0.55), mix(t.bg2, t.accent, 0.78), t.accent];
  let city = '';
  for (const c of cells) {
    const bx = ox + (c.w - c.d) * s * c30, by = oy + (c.w + c.d) * s * s30;
    const h = c.count ? 5 + (maxH - 5) * Math.sqrt(c.count / max) : 1.5;
    const top = [[bx, by - h], [bx + s * c30, by + s * s30 - h], [bx, by + 2 * s * s30 - h], [bx - s * c30, by + s * s30 - h]];
    const pts = a => a.map(p => `${r(p[0])},${r(p[1])}`).join(' ');
    const L = [top[3], top[2], [top[2][0], top[2][1] + h], [top[3][0], top[3][1] + h]];
    const R = [top[2], top[1], [top[1][0], top[1][1] + h], [top[2][0], top[2][1] + h]];
    const col = lv[Math.max(c.level, c.count ? 1 : 0)];
    const delay = r(c.w * 0.025);
    city += `<g class="b" style="animation-delay:${delay}s"><polygon points="${pts(L)}" fill="${mix(col, '#000000', 0.28)}"/><polygon points="${pts(R)}" fill="${mix(col, '#000000', 0.45)}"/><polygon points="${pts(top)}" fill="${col}" stroke="${c.count ? 'none' : t.line}" stroke-width=".6"/></g>`;
  }
  const stat = (x, y, big, small, accent) => `<text class="se" x="${x}" y="${y}" font-size="62" fill="${accent ? t.accent : (t.big ?? t.text)}">${esc(big)}</text><text class="mo" x="${x + 2}" y="${y + 28}" font-size="10.5" letter-spacing="1.6" fill="${t.muted}">${esc(small.toUpperCase())}</text>`;
  const SX = 748;
  const legend = lv.map((c, i) => `<rect x="${SX + 72 + i * 18}" y="406" width="12" height="12" rx="2" fill="${c}" stroke="${t.line}" stroke-width=".6"/>`).join('');
  const body = `${card(t, W, H, 16)}
  <text class="mo" x="${SX}" y="64" font-size="11.5" letter-spacing="2" fill="${t.muted}">LAST 12 MONTHS · @${esc(P.github.toUpperCase())}</text>
  ${stat(SX, 160, total.toLocaleString('en-US'), 'Contributions', true)}
  ${stat(SX + 222, 160, String(active), 'Active days')}
  ${stat(SX, 300, String(current), 'Current streak')}
  ${stat(SX + 222, 300, String(longest), 'Longest streak')}
  <text class="mo" x="${SX}" y="416" font-size="10.5" letter-spacing="1.6" fill="${t.dim}">LESS</text>${legend}<text class="mo" x="${SX + 72 + 5 * 18 + 4}" y="416" font-size="10.5" letter-spacing="1.6" fill="${t.dim}">MORE</text>
  <text class="mo" x="${SX}" y="446" font-size="10" letter-spacing="1.4" fill="${t.dim}">UPDATED ${esc(String(data.fetched))}</text>
  <path d="M700 44V${H - 44}" stroke="${t.line}"/>
  ${art()}`;
  const css = `.b{animation:rise .7s cubic-bezier(.2,.7,.2,1) both}@keyframes rise{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}`;
  return svg({ w: W, h: H, title: `${total} contributions in the last year, ${active} active days, current streak ${current}, longest streak ${longest}. With a little animated companion.`, fonts: ['serif', 'mono'], css, body });
}

// ── 9. contact links ────────────────────────────────────────
function linkCard(t, l) {
  const W = 300, H = 104, X = 22;
  const size = Math.min(16, Math.floor((W - X * 2) / tw(l.value, 1, 'sans') * 10) / 10);
  const body = `${card(t, W, H, 12)}
  <text class="mo" x="${X}" y="36" font-size="10.5" letter-spacing="1.8" fill="${t.muted}">${esc(l.label.toUpperCase())}</text>
  ${arrow(W - X - 11, 26, 10, t.accent)}
  <text class="sa" x="${X}" y="74" font-size="${size}" fill="${t.text}">${esc(l.value)}</text>`;
  return svg({ w: W, h: H, title: `${l.label.toLowerCase()}: ${l.value}`, fonts: ['sans', 'mono'], body });
}

// ── 10. footer ──────────────────────────────────────────────
function footer(t) {
  const W = 1200, H = 214, cx = W / 2;
  const wave = ph => { let d = ''; for (let x = 0; x <= 600; x += 10) d += `${x ? 'L' : 'M'}${300 + x} ${r(160 + Math.sin(x / 600 * Math.PI * 4 + ph) * 6 * Math.sin(x / 600 * Math.PI))}`; return d; };
  const body = `
  <text class="se" x="${cx}" y="88" font-size="58" font-style="italic" fill="${t.head ?? t.text}" text-anchor="middle">${esc(P.footer.line)}</text>
  <text class="mo" x="${cx}" y="126" font-size="10.5" letter-spacing="2.4" fill="${t.dim}" text-anchor="middle">${esc(P.footer.small.toUpperCase())}</text>
  <path d="${wave(0)}" stroke="${t.accent}" stroke-width="1.5" fill="none" stroke-opacity=".8"><animate attributeName="d" dur="6s" repeatCount="indefinite" values="${[0, 1, 2, 3, 4].map(k => wave(k * Math.PI / 2)).join(';')}"/></path>
  <path d="M120 160H290M910 160H1080" stroke="${t.line}"/>
  <text class="mo" x="${cx}" y="200" font-size="9.5" letter-spacing="1.6" fill="${t.dim}" text-anchor="middle">${esc(P.footer.copyright)}</text>`;
  return svg({ w: W, h: H, title: P.footer.line, fonts: ['serifI', 'mono'], body });
}

// ── README ──────────────────────────────────────────────────
const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
const written = {};
function write(rel, theme, content) {
  const f = path.join(ROOT, 'assets', theme, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
  (written[rel] ??= {})[theme] = hash(content);
}
function pic(rel, alt, width = '100%') {
  const v = written[rel];
  return `<picture><source media="(prefers-color-scheme: light)" srcset="assets/light/${rel}?v=${v.light}"/><img src="assets/dark/${rel}?v=${v.dark}" width="${width}" alt="${esc(alt)}"/></picture>`;
}

(async () => {
  const contrib = await getContributions();
  for (const [name, t] of Object.entries(THEMES)) {
    write('hero.svg', name, hero(t));
    write('highlights.svg', name, highlights(t));
    for (const h of P.headers) write(`headers/${h[0]}.svg`, name, header(t, h));
    write('experience.svg', name, experience(t));
    P.projects.forEach((p, i) => write(`cards/${p.slug}.svg`, name, projectCard(t, p, i)));
    write('terminal.svg', name, terminal(t));
    write('stack.svg', name, stack(t));
    write('activity.svg', name, activity(t, contrib));
    for (const l of P.links) write(`links/${l.slug}.svg`, name, linkCard(t, l));
    write('footer.svg', name, footer(t));
  }

  const H = Object.fromEntries(P.headers.map(h => [h[0], h]));
  const head = k => pic(`headers/${k}.svg`, `${H[k][1]} ${H[k][2]}`);
  const T0 = P.terminal;
  const readme = `<!--
  Every image on this page is an animated SVG with embedded fonts, in a dark and a light version.
  Generated by scripts/build.js (this README too). Edit scripts/profile.js, then run:  node scripts/build.js
  assets/*/activity.svg is rebuilt nightly by .github/workflows/activity.yml
-->

<a href="${P.links[0].href}">${pic('hero.svg', `${P.name}, full-stack developer in ${P.city}. ${P.hero.lead} ${P.hero.rotating.join(', ')}.`)}</a>

${pic('highlights.svg', P.highlights.map(h => `${h.big} (${h.small})`).join(' · '))}

<br/><br/>

${head('experience')}

${pic('experience.svg', P.experience.map(e => `${e.role}, ${e.org.split('—')[0].trim()} (${e.dates}): ${e.points.join(' ')}`).join(' '))}

<br/><br/>

${head('work')}

<p align="center">
${P.projects.map(p => `  <a href="${p.link}">${pic(`cards/${p.slug}.svg`, `${p.title}: ${p.desc}`, '49%')}</a>`).join('\n')}
</p>

<br/>

${head('about')}

${pic('terminal.svg', `${T0.whoami}. Focus: ${T0.focus.map(f => `${f[0]} (${f[1]})`).join(', ')}. Path: ${T0.path}.`)}

<br/><br/>

${head('stack')}

${pic('stack.svg', P.stack.flat().map(s => s[1]).join(', '))}

<br/>

${head('activity')}

${pic('activity.svg', 'Contribution stats: contributions, active days and streaks for the last year')}

<picture><source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/${P.github}/${P.github}/output/github-snake.svg"/><img src="https://raw.githubusercontent.com/${P.github}/${P.github}/output/github-snake-dark.svg" width="100%" alt="A snake eating my contribution graph"/></picture>

<br/><br/>

${head('connect')}

<p align="center">
${P.links.map(l => `  <a href="${l.href}">${pic(`links/${l.slug}.svg`, `${l.label.toLowerCase()}: ${l.value}`, '24%')}</a>`).join('\n')}
</p>

<br/>

${pic('footer.svg', P.footer.line)}
`;
  fs.writeFileSync(path.join(ROOT, 'README.md'), readme);
  const n = Object.keys(written).length;
  console.log(`built ${n * 2} SVGs + README.md  (contributions: ${contrib.days.length} days, fetched ${contrib.fetched})`);
})();
