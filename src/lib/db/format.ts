/** DB 값 → 화면 글자. 시간은 한국 시간 기준 */

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "2026-09-01" → "2026.09.01" */
export const dotDate = (date: string) => date.slice(0, 10).replaceAll("-", ".");

/** "방금" · "5분 전" · "2시간 전" · "3일 전". 값이 없으면 빈 글자 */
export function ago(iso: string | undefined, now = Date.now()): string {
  if (!iso) return "";
  const min = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / 60 / 24)}일 전`;
}

/** 프로젝트 폴더용 짧은 꼴 (Figma "저장 경험 32 · 2시간"): "방금" · "5분" · "2시간" · "3일" */
export const agoShort = (iso: string | undefined, now = Date.now()) => ago(iso, now).replace(" 전", "");

/** 히스토리 시각: 오늘이면 "11:00", 아니면 "11.27" (한국 시간) */
export function clock(iso: string, now = Date.now()): string {
  const kst = (t: number) => new Date(t + 9 * 3600_000).toISOString();
  const [day, at] = [kst(now).slice(0, 10), kst(new Date(iso).getTime())];
  return at.slice(0, 10) === day ? at.slice(11, 16) : `${Number(at.slice(5, 7))}.${at.slice(8, 10)}`;
}

const DAYS = "일월화수목금토";
/** 한국 시간으로 나눈 날짜 조각 */
export function kstParts(iso: string | number) {
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000);
  const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    key: `${y}-${m}-${day}`, // 커넥션 달력 열쇠 (앞 0 없음)
    short: `${String(y).slice(2)}.${pad(m)}.${pad(day)} (${DAYS[d.getUTCDay()]})`, // "26.10.27 (화)"
    md: `${pad(m)}.${pad(day)}(${DAYS[d.getUTCDay()]})`, // "10.27(화)"
    hm: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`, // "18:00"
  };
}
