const DURATION_PATTERN = /^(\d+)(s|m|h|d)$/i;

export function durationToMilliseconds(duration: string): number {
  const trimmed = duration.trim();
  const numeric = Number(trimmed);

  if (Number.isFinite(numeric)) {
    return numeric * 1000;
  }

  const match = trimmed.match(DURATION_PATTERN);
  if (!match) {
    throw new Error(`Invalid duration format: ${duration}`);
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();

  switch (unit) {
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    case 'd':
      return value * 24 * 60 * 60 * 1000;
    default:
      throw new Error(`Unsupported duration unit: ${unit}`);
  }
}

export function addDuration(date: Date, duration: string): Date {
  return new Date(date.getTime() + durationToMilliseconds(duration));
}
