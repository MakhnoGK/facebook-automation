export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) {
    return '—';
  }
  return new Date(iso).toLocaleString();
}

export function formatRelative(iso: string | null | undefined): string {
  if (!iso) {
    return '—';
  }

  const target = new Date(iso).getTime();
  const now = Date.now();
  const diffMs = target - now;
  const absMs = Math.abs(diffMs);
  const past = diffMs < 0;

  const seconds = Math.round(absMs / 1000);
  if (seconds < 60) {
    return past ? `${seconds}s ago` : `in ${seconds}s`;
  }

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return past ? `${minutes}m ago` : `in ${minutes}m`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return past ? `${hours}h ago` : `in ${hours}h`;
  }

  const days = Math.round(hours / 24);
  return past ? `${days}d ago` : `in ${days}d`;
}

export function formatDurationMs(durationMs: number | null | undefined): string {
  if (durationMs === null || durationMs === undefined) {
    return '—';
  }

  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) {
    return `${minutes}m ${seconds}s`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

export function formatUsd(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) {
    return '—';
  }
  return `$${amount.toFixed(2)}`;
}

export function formatCurrencyPrecise(
  amount: number | null | undefined,
): string {
  if (amount === null || amount === undefined) {
    return '—';
  }
  if (amount === 0) {
    return '$0';
  }
  return `$${amount.toFixed(4)}`;
}

export function formatPercentage(ratio: number | null | undefined): string {
  if (ratio === null || ratio === undefined) {
    return '—';
  }
  return `${Math.round(ratio * 100)}%`;
}
