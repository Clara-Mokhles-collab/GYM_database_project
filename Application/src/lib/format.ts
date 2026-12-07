export function formatEGP(value: number | string | null | undefined): string {
  const num = Number(value || 0);
  return `${num.toLocaleString('en-EG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} EGP`;
}

export function formatEGPCompact(value: number | string | null | undefined): string {
  const num = Number(value || 0);
  return `${Math.round(num).toLocaleString('en-EG')} EGP`;
}

export function formatDateDisplay(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function addMonthsToDate(startIso: string, months: number): string {
  if (!startIso || !months) return '';
  const parts = startIso.split('-').map(Number);
  if (parts.length !== 3) return '';
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  dt.setUTCMonth(dt.getUTCMonth() + months);
  return dt.toISOString().slice(0, 10);
}

export function getTodayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
