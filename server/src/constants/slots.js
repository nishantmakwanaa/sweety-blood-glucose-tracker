export const READING_SLOTS = [
  'fasting',
  'after_breakfast',
  'after_lunch',
  'after_dinner',
];

export const SLOT_LABELS = {
  fasting: 'Fasting',
  after_breakfast: 'After Breakfast',
  after_lunch: 'After Lunch',
  after_dinner: 'After Dinner',
};

export const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'fasting' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
    ELSE 5
  END
`;

export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;
