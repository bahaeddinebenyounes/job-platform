const DAY_MS = 24 * 60 * 60 * 1000;

export function yearsFromExperiences(
  exps: { startDate: Date | null; endDate: Date | null }[],
): number | null {
  const datedExperiences = exps.filter(
    (experience): experience is { startDate: Date; endDate: Date | null } =>
      experience.startDate !== null,
  );
  if (datedExperiences.length === 0) return null;

  const today = new Date();
  const periods = datedExperiences
    .map(({ startDate, endDate }) => ({
      start: startDate.getTime(),
      end: (endDate ?? today).getTime(),
    }))
    .filter(({ start, end }) => end > start)
    .sort((a, b) => a.start - b.start);
  if (periods.length === 0) return 0;

  let totalDays = 0;
  let start = periods[0].start;
  let end = periods[0].end;

  for (const period of periods.slice(1)) {
    if (period.start <= end) {
      end = Math.max(end, period.end);
    } else {
      totalDays += end - start;
      start = period.start;
      end = period.end;
    }
  }
  totalDays += end - start;

  return Math.floor(totalDays / (365 * DAY_MS));
}
