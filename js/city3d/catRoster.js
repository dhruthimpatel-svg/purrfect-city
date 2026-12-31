/**
 * Deterministic roster of unique resident cats and storybook cottage styles
 * for Purrfect City neighbourhoods — every subject gets its own charming cat
 * and matching roof palette that stays consistent across refreshes!
 */

const CAT_PROFILES = [
  {
    name: 'Mochi',
    breed: 'Ginger Tabby',
    furBase: '#eba45b',
    furStripe: '#bf662e',
    furLight: '#ffe0b4',
    cream: 0xfff2dc,
    collar: 0xd96e62,
    earInner: 0xf0afc0,
  },
  {
    name: 'Taro',
    breed: 'Lilac Shorthair',
    furBase: '#b8a8cf',
    furStripe: '#8472a3',
    furLight: '#dfd5ee',
    cream: 0xf9f5ff,
    collar: 0xf2b5c8,
    earInner: 0xf2b9cd,
  },
  {
    name: 'Matcha',
    breed: 'Cream Calico',
    furBase: '#f3e5cf',
    furStripe: '#8f9e6b',
    furLight: '#fff8ee',
    cream: 0xfffaf2,
    collar: 0x7cb083,
    earInner: 0xf3b8c5,
  },
  {
    name: 'Nimbus',
    breed: 'Blue Tuxedo',
    furBase: '#7c93ad',
    furStripe: '#4b617a',
    furLight: '#b9cadb',
    cream: 0xf7f9fc,
    collar: 0xf5cc6d,
    earInner: 0xeeb3c1,
  },
  {
    name: 'Biscuit',
    breed: 'Honey Marmalade',
    furBase: '#ecc472',
    furStripe: '#bd8d32',
    furLight: '#faebc2',
    cream: 0xfff8e6,
    collar: 0x7da4d4,
    earInner: 0xf2b4be,
  },
  {
    name: 'Peony',
    breed: 'Rose Tortie',
    furBase: '#d49aa8',
    furStripe: '#8e5766',
    furLight: '#efd2da',
    cream: 0xfff4f7,
    collar: 0x9fcfa6,
    earInner: 0xf6c2cf,
  },
  {
    name: 'Pebble',
    breed: 'Warm Grey Tabby',
    furBase: '#9e9792',
    furStripe: '#68605b',
    furLight: '#cec7c2',
    cream: 0xfaf5ef,
    collar: 0xe89979,
    earInner: 0xebadb9,
  },
  {
    name: 'Cinnamon',
    breed: 'Caramel Bobtail',
    furBase: '#b87d56',
    furStripe: '#7d4d30',
    furLight: '#dfc0a4',
    cream: 0xfef3e6,
    collar: 0x89b79f,
    earInner: 0xefadba,
  },
];

const ROOF_STYLES = {
  lavender: {
    tilePalette: [0x9f88c9, 0x8d76b8, 0xb19bd6, 0x846eae, 0xa892cf],
    deckHex: 0x735e9c,
    ridgeHex: 0x7964a3,
    earOuterHex: 0x967ec2,
    doorHex: '#8d76b8',
    trimTint: 0xe6ddf7,
    yarnColor: 'pink',
  },
  peach: {
    tilePalette: [0xc96543, 0xd87a4e, 0xbc563a, 0xe08d58, 0xc36a48, 0xd17148],
    deckHex: 0xb05b3b,
    ridgeHex: 0xb45337,
    earOuterHex: 0xc96543,
    doorHex: '#9b6b49',
    trimTint: 0xf5e2d3,
    yarnColor: 'blue',
  },
  mint: {
    tilePalette: [0x6f9e7b, 0x5f8c6a, 0x81af8c, 0x5a8264, 0x78a684],
    deckHex: 0x4f7859,
    ridgeHex: 0x588262,
    earOuterHex: 0x6a9976,
    doorHex: '#5c8467',
    trimTint: 0xdff0df,
    yarnColor: 'pink',
  },
  sky: {
    tilePalette: [0x6e91b5, 0x5e7fa3, 0x80a2c4, 0x547496, 0x7699bd],
    deckHex: 0x4c6a8a,
    ridgeHex: 0x537394,
    earOuterHex: 0x698db0,
    doorHex: '#5b7999',
    trimTint: 0xdeeaf5,
    yarnColor: 'blue',
  },
  butter: {
    tilePalette: [0xc99c47, 0xb88b3a, 0xd6ae58, 0xa87c2f, 0xcfa34f],
    deckHex: 0x997028,
    ridgeHex: 0xa1762d,
    earOuterHex: 0xc29540,
    doorHex: '#a1783c',
    trimTint: 0xfaefc8,
    yarnColor: 'pink',
  },
  blush: {
    tilePalette: [0xc97b8e, 0xb86b7e, 0xd68ea0, 0xa85f71, 0xcf8497],
    deckHex: 0x995364,
    ridgeHex: 0xa15a6b,
    earOuterHex: 0xc27487,
    doorHex: '#a16272',
    trimTint: 0xf7e1e6,
    yarnColor: 'blue',
  },
};

const COLOUR_TO_CAT_INDEX = {
  peach: 0,
  lavender: 1,
  mint: 2,
  sky: 3,
  butter: 4,
  blush: 5,
};

export function getSubjectCatAndStyle(subject, index = 0) {
  const preferredIdx = COLOUR_TO_CAT_INDEX[subject?.colour];
  const catIdx =
    index < CAT_PROFILES.length && preferredIdx !== undefined
      ? (preferredIdx + Math.floor(index / 6)) % CAT_PROFILES.length
      : index % CAT_PROFILES.length;
  // Ensure unique cat names across first 8 subjects by preferring index if preferred already collided
  const cat = CAT_PROFILES[catIdx];
  const roof = ROOF_STYLES[subject?.colour] || ROOF_STYLES.peach;
  return { cat, roof };
}

/**
 * Assign unique cats across a list of subjects so no two districts share the same cat!
 */
export function buildSubjectVisualMap(subjects) {
  const usedNames = new Set();
  const map = new Map();

  subjects.forEach((sub, idx) => {
    const preferredIdx = COLOUR_TO_CAT_INDEX[sub.colour] ?? idx % CAT_PROFILES.length;
    let chosen = CAT_PROFILES[preferredIdx];
    if (usedNames.has(chosen.name)) {
      chosen =
        CAT_PROFILES.find((c) => !usedNames.has(c.name)) ||
        {
          ...CAT_PROFILES[idx % CAT_PROFILES.length],
          name: `${CAT_PROFILES[idx % CAT_PROFILES.length].name} ${idx + 1}`,
        };
    }
    usedNames.add(chosen.name);
    const customCatName =
      typeof sub.catName === 'string' && sub.catName.trim() ? sub.catName.trim() : null;
    const cat = customCatName ? { ...chosen, name: customCatName } : chosen;
    const roof = ROOF_STYLES[sub.colour] || ROOF_STYLES.peach;
    map.set(sub.id, { cat, roof });
  });

  return map;
}
