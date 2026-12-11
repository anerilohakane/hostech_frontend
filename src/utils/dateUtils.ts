/**
 * Compute whole calendar days between two dates in local device calendar time.
 * Prevents +1 day off-by-one errors caused by Math.ceil over 12:00 UTC timestamps.
 */
export function getCalendarDaysRemaining(
  targetInput?: Date | string | null,
  asOfDate: Date = new Date()
): number | null {
  if (!targetInput) return null;
  const target = targetInput instanceof Date ? targetInput : new Date(targetInput);
  if (Number.isNaN(target.getTime())) return null;

  const targetUtc = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const todayUtc = Date.UTC(asOfDate.getFullYear(), asOfDate.getMonth(), asOfDate.getDate());
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

/**
 * Pick the earliest unpaid/active rent record (handles API lists sorted newest-first).
 * Falls back to the latest record if all records are already Paid.
 */
export function pickCurrentRentRecord<
  T extends { _id?: any; status?: string; rentMonth?: string; dueDate?: string | Date }
>(
  records?: T[] | null
): T | null {
  if (!records || records.length === 0) return null;
  const open = records.filter((r) => r.status !== 'Paid');
  if (open.length === 0) return records[0];

  return [...open].sort((a, b) => {
    const monthCmp = String(a.rentMonth || '').localeCompare(String(b.rentMonth || ''));
    if (monthCmp !== 0) return monthCmp;
    const da = a.dueDate ? new Date(a.dueDate).getTime() : 0;
    const db = b.dueDate ? new Date(b.dueDate).getTime() : 0;
    return da - db;
  })[0];
}
