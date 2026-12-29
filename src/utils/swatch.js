// Approximate swatch colours, matched by keyword in the product's colour name
const SWATCH_KEYWORDS = [
  ['black', '#221C1A'],
  ['onyx', '#221C1A'],
  ['noir', '#221C1A'],
  ['white', '#F7F5F2'],
  ['ivory', '#F3ECDD'],
  ['cream', '#F1E6D0'],
  ['nude', '#E3C2AC'],
  ['beige', '#D9C3A5'],
  ['camel', '#B98A5A'],
  ['caramel', '#B5773F'],
  ['cognac', '#9A5B2E'],
  ['tan', '#C49A6C'],
  ['chocolate', '#5A3A28'],
  ['mocha', '#6F4E3D'],
  ['brown', '#805139'],
  ['burgundy', '#6E2232'],
  ['red', '#B3263A'],
  ['rose', '#E3A9B0'],
  ['blush', '#EBB9B9'],
  ['pink', '#E8A5B5'],
  ['olive', '#57684C'],
  ['sage', '#9CAF94'],
  ['green', '#57684C'],
  ['gold', '#C9A04E'],
  ['grey', '#8E8A87'],
  ['gray', '#8E8A87'],
  ['blue', '#3D5A80'],
];

export const swatchHex = (name = '') => {
  const lower = name.toLowerCase();
  const hit = SWATCH_KEYWORDS.find(([k]) => lower.includes(k));
  return hit ? hit[1] : '#C9B8AE';
};
