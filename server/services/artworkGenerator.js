const fs = require('fs');
const path = require('path');

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCoverSvg({ title, subtitle = '', colorA, colorB, accent = '#1DB954', variant = 'album' }) {
  const safeTitle = escapeXml(title.slice(0, 26));
  const safeSub = escapeXml(subtitle.slice(0, 32));
  const initials = escapeXml(
    title
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'SF'
  );

  if (variant === 'avatar') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${colorA}" />
      <stop offset="100%" stop-color="${colorB}" />
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <circle cx="200" cy="155" r="72" fill="rgba(255,255,255,0.22)"/>
  <path d="M80 370 C80 275 320 275 320 370" fill="rgba(255,255,255,0.22)"/>
  <text x="200" y="172" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="48" font-weight="800" fill="#ffffff">${initials}</text>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${colorA}" />
      <stop offset="55%" stop-color="${colorB}" />
      <stop offset="100%" stop-color="#0b0b0f" />
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="28%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.65" />
      <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#grad)"/>
  <rect width="600" height="600" fill="url(#glow)"/>
  <circle cx="445" cy="155" r="145" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
  <circle cx="445" cy="155" r="95" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>
  <circle cx="135" cy="465" r="175" fill="rgba(255,255,255,0.05)"/>
  <path d="M55 320 Q180 230 305 320 T545 310" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="3"/>
  <path d="M55 350 Q180 260 305 350 T545 340" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
  <rect x="44" y="44" width="44" height="44" rx="12" fill="rgba(0,0,0,0.45)"/>
  <circle cx="66" cy="66" r="10" fill="${accent}"/>
  <text x="44" y="485" font-family="system-ui, -apple-system, sans-serif" font-size="38" font-weight="800" letter-spacing="-0.5" fill="#ffffff">${safeTitle}</text>
  <text x="44" y="528" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="500" fill="rgba(255,255,255,0.75)">${safeSub}</text>
</svg>`;
}

function ensureArtwork(filename, options) {
  const imageDir = path.join(__dirname, '..', 'uploads', 'images');
  fs.mkdirSync(imageDir, { recursive: true });
  const filePath = path.join(imageDir, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, buildCoverSvg(options), 'utf8');
  }
  return `/uploads/images/${filename}`;
}

module.exports = { ensureArtwork, buildCoverSvg };
