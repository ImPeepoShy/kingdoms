export const appearanceStages = [
  'Деревянный двор',
  'Укреплённая усадьба',
  'Каменный донжон',
  'Крепость',
  'Цитадель короны',
] as const;

// Each material stage covers two of the ten building levels.
export function appearanceStage(level: number) {
  return Math.floor((level - 1) / 2);
}
