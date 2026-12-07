// 每週固定公休日規則（依日期決定，歷史資料維持當時的公休日）
//   2026-11-30 以前：每週一公休
//   2026-12-01 起：每週日公休
// 後端 booking-calendar route.ts、schedule/daily_7am_ichef_finance_update.py 各有一份相同規則，改規則要三處一起改。
export const SUNDAY_CLOSURE_START = '2026-12-01';

function parseLocalDate(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr || '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) ? null : d;
}

/** 這一天適用的固定公休星期（0＝日、1＝一） */
export function regularClosedWeekday(dateStr: string): number {
  return (dateStr || '').slice(0, 10) >= SUNDAY_CLOSURE_START ? 0 : 1;
}

/** 這一天是否為每週固定公休日 */
export function isRegularClosedDay(dateStr: string): boolean {
  const d = parseLocalDate(dateStr);
  return !!d && d.getDay() === regularClosedWeekday(dateStr.slice(0, 10));
}

/** 固定公休日的中文名稱，例如「週日」 */
export function regularClosedWeekdayLabel(dateStr: string): string {
  return regularClosedWeekday(dateStr) === 0 ? '週日' : '週一';
}
