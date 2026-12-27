/**
 * Smooth rounded storybook SVG illustrations for the 2D City view (non-pixel).
 */

const ROOF_PALETTES = {
  lavender: { roof: '#b39fe0', shade: '#8d76c4', innerEar: '#f5c2d4' },
  peach: { roof: '#e08d68', shade: '#c46c47', innerEar: '#fae0d0' },
  mint: { roof: '#86b58f', shade: '#63946c', innerEar: '#f5c4d2' },
  sky: { roof: '#85a9cc', shade: '#6286a8', innerEar: '#f5c4d2' },
  butter: { roof: '#dfb65c', shade: '#bd9239', innerEar: '#fae2dc' },
  blush: { roof: '#da94a8', shade: '#bc6f84', innerEar: '#fae4eb' },
};

function getRoof(colourId) {
  return ROOF_PALETTES[colourId] || ROOF_PALETTES.peach;
}

/**
 * Completed unit: smooth rounded storybook cat-ear cottage.
 */
export function renderCatHouseSprite(colourId = 'peach') {
  const { roof, shade, innerEar } = getRoof(colourId);
  return `
    <svg class="sprite sprite-house" viewBox="0 0 96 84" width="96" height="84" aria-hidden="true">
      <ellipse cx="48" cy="74" rx="34" ry="7" fill="#c3d9b4"/>
      <!-- Curled tail -->
      <path d="M70 64 Q85 60 83 45 Q81 36 74 37" fill="none" stroke="#4b382e" stroke-width="8" stroke-linecap="round"/>
      <path d="M70 64 Q85 60 83 45 Q81 36 74 37" fill="none" stroke="${roof}" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Roof ears -->
      <path d="M24 31 L27 12 Q28 9 32 12 L42 25 Z" fill="${roof}" stroke="#4b382e" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M28.5 25 L29.5 16.5 L36.5 24 Z" fill="${innerEar}"/>
      <path d="M72 31 L69 12 Q68 9 64 12 L54 25 Z" fill="${roof}" stroke="#4b382e" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M67.5 25 L66.5 16.5 L59.5 24 Z" fill="${innerEar}"/>
      <!-- Cottage walls -->
      <rect x="20" y="39" width="56" height="35" rx="8" fill="#fff7ea" stroke="#4b382e" stroke-width="2.5"/>
      <!-- Roof gable -->
      <path d="M14 42 Q48 16 82 42 Q84 45 78 46 L18 46 Q12 45 14 42 Z" fill="${roof}" stroke="#4b382e" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="48" cy="36" r="6" fill="#ffeba6" stroke="#4b382e" stroke-width="2"/>
      <!-- Door & windows -->
      <path d="M40 74 L40 57 Q48 50 56 57 L56 74 Z" fill="${shade}" stroke="#4b382e" stroke-width="2"/>
      <circle cx="52.5" cy="64" r="1.8" fill="#ffdf7d"/>
      <circle cx="30" cy="56" r="5.5" fill="#ffeba6" stroke="#4b382e" stroke-width="2"/>
      <circle cx="66" cy="56" r="5.5" fill="#ffeba6" stroke="#4b382e" stroke-width="2"/>
      <!-- Tiny paws/flowers -->
      <circle cx="24" cy="72" r="3" fill="#f3b6c6"/>
      <circle cx="72" cy="72" r="3" fill="#fae08c"/>
    </svg>
  `;
}

/**
 * In-progress unit: cosy rounded open cardboard box with yarn ball.
 */
export function renderBoxFortSprite() {
  return `
    <svg class="sprite sprite-fort" viewBox="0 0 96 84" width="96" height="84" aria-hidden="true">
      <ellipse cx="48" cy="74" rx="31" ry="6.5" fill="#c3d9b4"/>
      <path d="M22 44 L15 35 L33 38 Z" fill="#e8c399" stroke="#4b382e" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M74 44 L81 35 L63 38 Z" fill="#e8c399" stroke="#4b382e" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="23" y="42" width="50" height="31" rx="6" fill="#dfb382" stroke="#4b382e" stroke-width="2.5"/>
      <rect x="25" y="38" width="46" height="9" rx="3" fill="#7c5b43"/>
      <!-- Yarn ball peeking out -->
      <circle cx="55" cy="37" r="11" fill="#e598b0" stroke="#4b382e" stroke-width="2.2"/>
      <path d="M46 34 Q55 41 64 33 M48 43 Q56 31 63 42" fill="none" stroke="#c36f8a" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="43" y="42" width="10" height="12" rx="2" fill="#f7e5b4" opacity="0.9"/>
    </svg>
  `;
}

/**
 * Not-started unit: soft plush stitched cushion.
 */
export function renderEmptyPlotSprite() {
  return `
    <svg class="sprite sprite-plot" viewBox="0 0 96 84" width="96" height="84" aria-hidden="true">
      <ellipse cx="48" cy="72" rx="30" ry="6" fill="#c3d9b4"/>
      <ellipse cx="48" cy="60" rx="28" ry="14" fill="#e5a6bc" stroke="#4b382e" stroke-width="2.4"/>
      <ellipse cx="48" cy="56" rx="26" ry="11.5" fill="#f2bfd0" stroke="#cf88a1" stroke-width="2"/>
      <circle cx="48" cy="56" r="4" fill="#fff0be" stroke="#4b382e" stroke-width="1.8"/>
      <circle cx="24" cy="66" r="4" fill="#fff4e0" stroke="#4b382e" stroke-width="1.5"/>
      <circle cx="72" cy="66" r="4" fill="#fff4e0" stroke="#4b382e" stroke-width="1.5"/>
    </svg>
  `;
}

/**
 * Mayor Cat (Mochi) rounded storybook portrait.
 */
export function renderMayorCatSprite() {
  return `
    <svg class="sprite sprite-mayor" viewBox="0 0 76 76" width="72" height="72" aria-hidden="true">
      <ellipse cx="38" cy="68" rx="20" ry="5" fill="rgba(75,56,46,0.14)"/>
      <!-- Body -->
      <path d="M22 65 Q22 44 38 44 Q54 44 54 65 Z" fill="#fff6ea" stroke="#4b382e" stroke-width="2.4"/>
      <!-- Collar & bell -->
      <path d="M27 46 Q38 51 49 46" fill="none" stroke="#e58d7f" stroke-width="4" stroke-linecap="round"/>
      <circle cx="38" cy="51" r="4.5" fill="#ffdb74" stroke="#4b382e" stroke-width="1.8"/>
      <!-- Ears & head -->
      <path d="M20 30 L18 14 Q19 10 24 14 L31 23 Z" fill="#eba45b" stroke="#4b382e" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M22 24 L21.5 17 L27.5 22 Z" fill="#f3b6c6"/>
      <path d="M56 30 L58 14 Q57 10 52 14 L45 23 Z" fill="#fff6ea" stroke="#4b382e" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M54 24 L54.5 17 L48.5 22 Z" fill="#f3b6c6"/>
      <ellipse cx="38" cy="35" rx="20" ry="16" fill="#fff6ea" stroke="#4b382e" stroke-width="2.4"/>
      <path d="M22 28 Q26 20 35 23 Q30 30 22 33 Z" fill="#eba45b"/>
      <circle cx="31" cy="35" r="2.6" fill="#4b382e"/>
      <circle cx="45" cy="35" r="2.6" fill="#4b382e"/>
      <circle cx="30" cy="34" r="0.9" fill="#fff"/>
      <circle cx="44" cy="34" r="0.9" fill="#fff"/>
      <ellipse cx="26" cy="39" rx="3" ry="1.8" fill="#f4b5c6" opacity="0.8"/>
      <ellipse cx="50" cy="39" rx="3" ry="1.8" fill="#f4b5c6" opacity="0.8"/>
      <ellipse cx="38" cy="37.5" rx="2.2" ry="1.5" fill="#de7f96"/>
      <path d="M35 41 Q38 43.2 41 41" fill="none" stroke="#4b382e" stroke-width="1.8" stroke-linecap="round"/>
    </svg>
  `;
}

export function renderTinyTreeSprite() {
  return `
    <svg viewBox="0 0 28 36" width="28" height="36" aria-hidden="true">
      <rect x="12" y="21" width="4" height="12" rx="2" fill="#9c6e49"/>
      <circle cx="14" cy="14" r="9" fill="#8bb067"/>
      <circle cx="9" cy="16" r="5.5" fill="#7aa058"/>
      <circle cx="19" cy="16" r="5.5" fill="#9dc073"/>
    </svg>
  `;
}

export function renderUnitSprite(status, colourId) {
  if (status === 'done') return renderCatHouseSprite(colourId);
  if (status === 'in_progress') return renderBoxFortSprite();
  return renderEmptyPlotSprite();
}
