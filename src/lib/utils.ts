export function calculateRoi(
  monthlyVolume: number,
  minutesPerTask: number,
  automationRate: number,
  hourlyCost: number,
  monthlyToolCost: number,
) {
  const safeVolume = Math.max(0, monthlyVolume);
  const safeMinutes = Math.max(0, minutesPerTask);
  const safeRate = Math.min(100, Math.max(0, automationRate)) / 100;
  const safeHourlyCost = Math.max(0, hourlyCost);
  const safeToolCost = Math.max(0, monthlyToolCost);
  const savedHours = (safeVolume * safeMinutes * safeRate) / 60;
  const grossSavings = savedHours * safeHourlyCost;

  return {
    savedHours: Math.round(savedHours),
    grossSavings: Math.round(grossSavings),
    netSavings: Math.round(grossSavings - safeToolCost),
    releasedDays: Math.round((savedHours / 8) * 10) / 10,
  };
}

export function normalizeText(value: string) {
  return value.trim().toLocaleLowerCase('zh-CN');
}

export function matchesQuery(query: string, ...fields: string[]) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;
  return fields.some((field) => normalizeText(field).includes(normalizedQuery));
}

export function formatChineseDate(dateString: string) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '日期待确认';
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Shanghai',
  }).format(date).replace('/', '.');
}

export function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}
