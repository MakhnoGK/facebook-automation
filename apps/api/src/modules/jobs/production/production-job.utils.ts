export const asRecord = (
  value: unknown,
): Record<string, unknown> | null => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
};

export const getStringArray = (
  source: Record<string, unknown> | null,
  key: string,
): string[] => {
  const value = source?.[key];

  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === 'string');
};

export const getNumberArray = (
  source: Record<string, unknown> | null,
  key: string,
): number[] => {
  const value = source?.[key];

  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (item): item is number => typeof item === 'number' && Number.isInteger(item),
  );
};

export const getStringValue = (
  source: Record<string, unknown> | null,
  key: string,
): string | null => {
  const value = source?.[key];

  return typeof value === 'string' && value.trim() !== '' ? value : null;
};

export const uniqueNumbers = (values: number[]): number[] =>
  [...new Set(values)];

export const uniqueStrings = (values: string[]): string[] =>
  [...new Set(values)];

export const toIsoString = (value: Date): string => value.toISOString();
