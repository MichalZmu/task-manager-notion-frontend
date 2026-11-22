/** Empty input clears the estimate; undefined means invalid input. Bare numbers are minutes. */
export function parseCardEstimate(input: string): number | null | undefined {
  const value = input.trim().toLowerCase();
  if (!value) return null;
  let total: number;
  if (/^\d+$/.test(value)) total = Number(value);
  else {
    const clock = /^(\d+):([0-5]\d)$/.exec(value);
    const units = /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*(?:min|m))?$/.exec(value);
    if (clock) total = Number(clock[1]) * 60 + Number(clock[2]);
    else if (units && (units[1] || units[2]))
      total = Number(units[1] ?? 0) * 60 + Number(units[2] ?? 0);
    else return undefined;
  }
  return Number.isSafeInteger(total) && total >= 0 ? total || null : undefined;
}

export function formatCardEstimate(minutes: number | null): string {
  if (!minutes) return '';
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return [hours ? `${hours}h` : '', remainder ? `${remainder}min` : ''].filter(Boolean).join(' ');
}
