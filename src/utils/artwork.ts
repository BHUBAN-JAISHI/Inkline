/**
 * Generates crisp, offline-friendly monochrome SVG data URLs for manga covers and panels
 * in pure black, white, and grey so Inkline stays true to classic ink-on-paper styling.
 */

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function createCoverDataUrl(options: {
  title: string;
  subtitle: string;
  accent: string;
  bgStart: string;
  bgEnd: string;
  motif: 'katana' | 'moon' | 'orbit' | 'eye' | 'lantern' | 'quill';
}): string {
  const { title, subtitle, accent, bgStart, bgEnd, motif } = options;

  let motifSvg = '';
  if (motif === 'katana') {
    motifSvg = `
      <path d="M90 360 L320 110" stroke="${accent}" stroke-width="10" stroke-linecap="round"/>
      <path d="M84 366 L326 104" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      <circle cx="205" cy="235" r="76" stroke="${accent}" stroke-width="2.5" stroke-dasharray="8 8" fill="none" opacity="0.6"/>
    `;
  } else if (motif === 'moon') {
    motifSvg = `
      <circle cx="210" cy="200" r="82" fill="${accent}" opacity="0.22"/>
      <circle cx="210" cy="200" r="62" fill="${accent}" opacity="0.88"/>
      <circle cx="235" cy="185" r="56" fill="${bgStart}"/>
      <path d="M55 310 Q200 260 345 320" stroke="#FFFFFF" stroke-width="2.5" fill="none" opacity="0.45"/>
    `;
  } else if (motif === 'orbit') {
    motifSvg = `
      <circle cx="200" cy="210" r="38" fill="${accent}"/>
      <ellipse cx="200" cy="210" rx="115" ry="38" transform="rotate(-24 200 210)" stroke="#FFFFFF" stroke-width="2.5" fill="none" opacity="0.8"/>
      <ellipse cx="200" cy="210" rx="115" ry="38" transform="rotate(28 200 210)" stroke="${accent}" stroke-width="2" fill="none" opacity="0.7"/>
      <circle cx="292" cy="170" r="9" fill="#FFFFFF"/>
    `;
  } else if (motif === 'eye') {
    motifSvg = `
      <path d="M60 210 Q200 110 340 210 Q200 310 60 210 Z" stroke="#FFFFFF" stroke-width="4" fill="${accent}" fill-opacity="0.16"/>
      <circle cx="200" cy="210" r="40" fill="${accent}"/>
      <circle cx="200" cy="210" r="16" fill="#0A0A0A"/>
      <circle cx="214" cy="196" r="6" fill="#FFFFFF"/>
    `;
  } else if (motif === 'lantern') {
    motifSvg = `
      <line x1="200" y1="80" x2="200" y2="135" stroke="#FFFFFF" stroke-width="3"/>
      <rect x="148" y="135" width="104" height="140" rx="44" fill="${accent}" fill-opacity="0.85" stroke="#FFFFFF" stroke-width="3"/>
      <line x1="152" y1="180" x2="248" y2="180" stroke="#0A0A0A" stroke-width="3" opacity="0.5"/>
      <line x1="152" y1="230" x2="248" y2="230" stroke="#0A0A0A" stroke-width="3" opacity="0.5"/>
      <circle cx="200" cy="205" r="95" fill="${accent}" opacity="0.12"/>
    `;
  } else {
    motifSvg = `
      <path d="M265 115 C205 125 145 205 130 305 L165 280 C215 240 260 185 265 115 Z" fill="${accent}" opacity="0.9"/>
      <path d="M125 315 L255 130" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      <circle cx="122" cy="318" r="5" fill="#FFFFFF"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="533" viewBox="0 0 400 533">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="533" fill="url(#g)"/>
    <g opacity="0.12">
      <line x1="0" y1="90" x2="400" y2="90" stroke="#FFFFFF" stroke-width="1"/>
      <line x1="0" y1="430" x2="400" y2="430" stroke="#FFFFFF" stroke-width="1"/>
      <line x1="36" y1="0" x2="36" y2="533" stroke="#FFFFFF" stroke-width="1"/>
      <line x1="364" y1="0" x2="364" y2="533" stroke="#FFFFFF" stroke-width="1"/>
    </g>
    ${motifSvg}
    <text x="36" y="458" fill="#FFFFFF" font-family="sans-serif" font-weight="800" font-size="24">${escapeXml(title)}</text>
    <text x="36" y="486" fill="${accent}" font-family="sans-serif" font-weight="600" font-size="14" letter-spacing="2">${escapeXml(subtitle.toUpperCase())}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createMangaPanelPage(options: {
  chapterTitle: string;
  pageNumber: number;
  sceneHeading: string;
  dialogueTop: string;
  dialogueBottom: string;
  sfx: string;
  accent: string;
}): string {
  const { chapterTitle, pageNumber, sceneHeading, dialogueTop, dialogueBottom, sfx, accent } = options;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="980" viewBox="0 0 720 980">
    <rect width="720" height="980" fill="#F5F5F5"/>
    <rect x="24" y="24" width="672" height="932" fill="none" stroke="#0A0A0A" stroke-width="4"/>

    <!-- Header strip -->
    <text x="42" y="58" fill="#525252" font-family="sans-serif" font-weight="700" font-size="15">${escapeXml(chapterTitle.toUpperCase())} — PAGE ${pageNumber}</text>

    <!-- Panel 1: Wide Establishing Shot -->
    <rect x="42" y="76" width="636" height="270" fill="#1A1A1A" stroke="#0A0A0A" stroke-width="4"/>
    <circle cx="540" cy="170" r="64" fill="${accent}" opacity="0.88"/>
    <path d="M42 295 L180 220 L310 275 L470 190 L678 280 L678 346 L42 346 Z" fill="#0A0A0A"/>
    <rect x="58" y="94" width="290" height="36" rx="4" fill="#FFFFFF" stroke="#0A0A0A" stroke-width="2.5"/>
    <text x="72" y="117" fill="#0A0A0A" font-family="sans-serif" font-weight="700" font-size="15">${escapeXml(sceneHeading)}</text>

    <!-- Panel 2 Left: Action Focus -->
    <rect x="42" y="366" width="360" height="300" fill="#FFFFFF" stroke="#0A0A0A" stroke-width="4"/>
    <g stroke="#0A0A0A" stroke-width="2" opacity="0.22">
      <line x1="42" y1="380" x2="220" y2="516"/>
      <line x1="42" y1="440" x2="220" y2="516"/>
      <line x1="402" y1="390" x2="220" y2="516"/>
      <line x1="402" y1="620" x2="220" y2="516"/>
      <line x1="120" y1="666" x2="220" y2="516"/>
    </g>
    <path d="M135 610 L215 430 L275 535 L335 450" stroke="#0A0A0A" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <ellipse cx="215" cy="422" rx="135" ry="40" fill="#FFFFFF" stroke="#0A0A0A" stroke-width="3"/>
    <text x="215" y="427" text-anchor="middle" fill="#0A0A0A" font-family="sans-serif" font-weight="700" font-size="14">${escapeXml(dialogueTop)}</text>

    <!-- Panel 2 Right: SFX & Silhouette -->
    <rect x="420" y="366" width="258" height="300" fill="#262626" stroke="#0A0A0A" stroke-width="4"/>
    <text x="549" y="485" text-anchor="middle" fill="${accent}" font-family="sans-serif" font-weight="900" font-size="42" transform="rotate(-12 549 485)">${escapeXml(sfx)}</text>
    <path d="M475 666 C485 570 520 540 549 540 C578 540 613 570 623 666 Z" fill="#0A0A0A"/>
    <circle cx="549" cy="512" r="28" fill="#0A0A0A"/>

    <!-- Panel 3: Cliffhanger Close-up -->
    <rect x="42" y="686" width="636" height="248" fill="#141414" stroke="#0A0A0A" stroke-width="4"/>
    <path d="M120 810 Q360 725 600 810 Q360 895 120 810 Z" fill="#FFFFFF" stroke="#A3A3A3" stroke-width="4"/>
    <circle cx="360" cy="810" r="36" fill="#525252"/>
    <circle cx="360" cy="810" r="15" fill="#0A0A0A"/>
    <rect x="76" y="868" width="568" height="46" rx="22" fill="#FFFFFF" stroke="#0A0A0A" stroke-width="3"/>
    <text x="360" y="896" text-anchor="middle" fill="#0A0A0A" font-family="sans-serif" font-weight="700" font-size="16">${escapeXml(dialogueBottom)}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
