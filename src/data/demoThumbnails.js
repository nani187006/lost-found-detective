function svgToDataUrl(svg) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const DEMO_THUMBNAILS = {
  studentId: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
      <defs>
        <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e3a8a"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <rect width="240" height="160" rx="14" fill="url(#bg1)"/>
      <rect x="24" y="24" width="192" height="112" rx="10" fill="#f8fafc" stroke="#38bdf8" stroke-width="2"/>
      <rect x="24" y="24" width="192" height="26" rx="10" fill="#0284c7"/>
      <text x="36" y="42" font-family="sans-serif" font-size="11" font-weight="bold" fill="#ffffff">CAMPUS UNIVERSITY ID</text>
      <rect x="36" y="60" width="44" height="52" rx="6" fill="#cbd5e1"/>
      <circle cx="58" cy="78" r="10" fill="#64748b"/>
      <path d="M42 106 C42 94, 74 94, 74 106" fill="#64748b"/>
      <rect x="92" y="64" width="90" height="10" rx="4" fill="#1e293b"/>
      <rect x="92" y="82" width="66" height="8" rx="4" fill="#64748b"/>
      <rect x="92" y="98" width="108" height="12" rx="3" fill="#e2e8f0"/>
      <circle cx="196" cy="112" r="10" fill="#f59e0b"/>
    </svg>
  `),
  earbuds: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
      <rect width="240" height="160" rx="14" fill="#0f172a"/>
      <rect x="65" y="34" width="110" height="92" rx="28" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2"/>
      <line x1="66" y1="68" x2="174" y2="68" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="106" y="64" width="28" height="8" rx="4" fill="#94a3b8"/>
      <circle cx="120" cy="92" r="4" fill="#22c55e"/>
      <circle cx="145" cy="96" r="10" fill="#38bdf8" opacity="0.85"/>
    </svg>
  `),
  wallet: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
      <rect width="240" height="160" rx="14" fill="#1e293b"/>
      <rect x="44" y="36" width="152" height="92" rx="12" fill="#09090b" stroke="#3f3f46" stroke-width="2"/>
      <rect x="52" y="44" width="136" height="76" rx="8" fill="none" stroke="#52525b" stroke-dasharray="4 4" stroke-width="1.5"/>
      <rect x="148" y="68" width="54" height="28" rx="6" fill="#18181b" stroke="#71717a" stroke-width="1.5"/>
      <circle cx="164" cy="82" r="5" fill="#d4d4d8"/>
    </svg>
  `),
  textbook: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
      <rect width="240" height="160" rx="14" fill="#0f172a"/>
      <rect x="58" y="20" width="124" height="120" rx="6" fill="#7c2d12"/>
      <rect x="68" y="20" width="114" height="120" rx="4" fill="#b91c1c"/>
      <rect x="58" y="20" width="14" height="120" rx="3" fill="#450a0a"/>
      <rect x="82" y="38" width="84" height="32" rx="4" fill="#fef3c7"/>
      <text x="93" y="59" font-family="sans-serif" font-size="16" font-weight="bold" fill="#7c2d12">DBMS</text>
      <rect x="82" y="84" width="84" height="6" rx="3" fill="#fca5a5"/>
      <rect x="82" y="96" width="60" height="6" rx="3" fill="#fca5a5"/>
    </svg>
  `),
  waterBottle: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
      <rect width="240" height="160" rx="14" fill="#0f172a"/>
      <rect x="102" y="18" width="36" height="18" rx="4" fill="#334155"/>
      <rect x="108" y="34" width="24" height="10" fill="#94a3b8"/>
      <rect x="92" y="44" width="56" height="98" rx="14" fill="#0d9488" stroke="#2dd4bf" stroke-width="2"/>
      <rect x="98" y="80" width="44" height="24" rx="4" fill="#134e4a"/>
      <polygon points="120,84 130,98 110,98" fill="#facc15"/>
    </svg>
  `),
  laptopCharger: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
      <rect width="240" height="160" rx="14" fill="#0f172a"/>
      <path d="M40 110 C60 110, 60 80, 82 80" stroke="#94a3b8" stroke-width="4" fill="none"/>
      <path d="M158 80 C180 80, 185 110, 205 110" stroke="#94a3b8" stroke-width="4" fill="none"/>
      <rect x="82" y="48" width="76" height="64" rx="10" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/>
      <circle cx="120" cy="80" r="10" fill="#94a3b8"/>
      <rect x="200" y="102" width="14" height="16" rx="3" fill="#cbd5e1"/>
    </svg>
  `),
};
