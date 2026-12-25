import { totalOf } from './journey.ts';
import type { Period, Run } from './track.ts';

export type Span = 'day' | 'month' | 'year';
export type Bar = { key: string; start: number; label: string; name: string; distance: number; activeMs: number; runs: Run[] };
// prev, next: เวลาของรอบวิ่งในช่วงใกล้สุดที่มีรอบ ส่งกลับมาเป็น at ได้เลย
export type Report = { title: string; bars: Bar[]; distance: number; activeMs: number; count: number; prev: number | null; next: number | null };

export const RECENT_DAYS = 30;
const MIN_YEARS = 5;
export const DAY_MS = 86_400_000;

const thai = (date: Date, options: Intl.DateTimeFormatOptions) => date.toLocaleDateString('th-TH', options);
const monthName = (date: Date) => thai(date, { month: 'long', year: 'numeric' });
// ขอแค่ปีจาก toLocaleDateString จะได้ "พ.ศ. 2569" ซึ่งยาวเกินใต้แท่ง
const yearName = (date: Date) => String(date.getFullYear() + 543);
const yearOf = (t: number) => new Date(t).getFullYear();
const newestFirst = (runs: Run[]) => [...runs].sort((a, b) => b.startedAt - a.startedAt);

export function report(runs: Run[], span: Span, at: number, now = Date.now()): Report {
  const year = yearOf(at);
  const month = new Date(at).getMonth();
  const oldest = runs.reduce((y, run) => Math.min(y, yearOf(run.startedAt)), yearOf(now) - MIN_YEARS + 1);
  // นาฬิกาเครื่องเคยเพี้ยน รอบอาจลงวันที่เลยปีนี้ไป ทุกปีก็ต้องนับครบ
  const newest = runs.reduce((y, run) => Math.max(y, yearOf(run.startedAt)), yearOf(now));

  // วันที่ 0 ของเดือนถัดไป = วันสุดท้ายของเดือนนี้
  const { size, first, label, name, title } = {
    day: {
      size: new Date(year, month + 1, 0).getDate(),
      first: (i: number) => new Date(year, month, 1 + i),
      label: (d: Date) => String(d.getDate()),
      name: (d: Date) => thai(d, { day: 'numeric', month: 'short', year: 'numeric' }),
      title: monthName(new Date(at)),
    },
    month: {
      size: 12,
      first: (i: number) => new Date(year, i, 1),
      label: (d: Date) => thai(d, { month: 'short' }),
      name: monthName,
      title: `ปี ${yearName(new Date(at))}`,
    },
    year: {
      size: newest - oldest + 1,
      first: (i: number) => new Date(oldest + i, 0, 1),
      label: yearName,
      name: yearName,
      title: 'ทุกปี',
    },
  }[span];

  const sorted = newestFirst(runs);
  const bars = Array.from({ length: size }, (_, i): Bar => {
    const date = first(i);
    const start = date.getTime();
    const end = first(i + 1).getTime();
    const mine = sorted.filter((run) => run.startedAt >= start && run.startedAt < end);
    return { key: `${span}-${start}`, start, label: label(date), name: name(date), ...sum(mine), runs: mine };
  });

  const end = first(size).getTime();
  const near = span === 'year' ? [] : sorted;
  return {
    title,
    bars,
    ...sum(bars),
    count: bars.reduce((n, bar) => n + bar.runs.length, 0),
    prev: near.find((run) => run.startedAt < bars[0].start)?.startedAt ?? null,
    next: near.findLast((run) => run.startedAt >= end)?.startedAt ?? null,
  };
}

const sum = (list: { distance: number; activeMs: number }[]) => ({
  distance: totalOf(list),
  activeMs: list.reduce((ms, item) => ms + item.activeMs, 0),
});

/**
 * ทั้งเดือนหรือทั้งปีที่มีเวลา at เป็นเหมือนรอบเดียว ให้หน้าการ์ดใช้ได้เลย
 * ไม่ใช่รอบจริง ห้ามเก็บลงเครื่องหรือใส่รวมกับรอบอื่น · id เดิมเสมอ การ์ดที่แต่งไว้ของช่วงนี้จึงเปิดกลับมาได้
 */
export function periodRun(runs: Run[], span: Period['span'], at: number): Run {
  const { title, bars, distance, activeMs, count } = report(runs, span === 'month' ? 'day' : 'month', at);
  const start = new Date(bars[0].start);
  const key = `${start.getFullYear()}${span === 'month' ? `-${String(start.getMonth() + 1).padStart(2, '0')}` : ''}`;
  const far = bars.flatMap((bar) => bar.runs).reduce((most, run) => Math.max(most, run.distance), 0);
  return {
    id: `sum:${key}`,
    startedAt: bars[0].start,
    distance,
    activeMs,
    lostMs: 0,
    points: [],
    period: { span, key, name: title, bars: bars.map((bar) => bar.distance), count, far },
  };
}

/** ยอดแกนกราฟ เป็นเมตร: 1, 2, 5, 10, 20, 50... กม. ที่ไม่ต่ำกว่าค่าที่ให้มา */
export function axisTop(meters: number) {
  let unit = 1000;
  while (unit * 5 < meters) unit *= 10;
  return [1, 2, 5].map((n) => n * unit).find((top) => top >= meters)!;
}

/** รอบเก่ากว่า days วันพับเป็นรายเดือน หน้าแรกจะได้ไม่รก */
export function splitHistory(runs: Run[], now: number, days = RECENT_DAYS) {
  const sorted = newestFirst(runs);
  const isRecent = (run: Run) => run.startedAt >= now - days * DAY_MS;
  const older: { key: string; name: string; distance: number; runs: Run[] }[] = [];
  for (const run of sorted) {
    if (isRecent(run)) continue;
    const date = new Date(run.startedAt);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
    if (older.at(-1)?.key !== key) older.push({ key, name: monthName(date), distance: 0, runs: [] });
    const group = older.at(-1)!;
    group.runs.push(run);
    group.distance += run.distance;
  }
  return { recent: sorted.filter(isRecent), older };
}
