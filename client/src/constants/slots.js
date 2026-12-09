export const READING_SLOTS = [
  { value: 'fasting', label: 'Fasting', shortLabel: 'Fasting' },
  { value: 'after_breakfast', label: 'After Breakfast', shortLabel: 'After Breakfast' },
  { value: 'after_lunch', label: 'After Lunch', shortLabel: 'After Lunch' },
  { value: 'after_dinner', label: 'After Dinner', shortLabel: 'After Dinner' },
];

export const SLOT_LABEL_MAP = Object.fromEntries(
  READING_SLOTS.map((slot) => [slot.value, slot.label])
);

export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;
