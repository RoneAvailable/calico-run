import type { splitHistory } from './report.ts';
import type { Run } from './track.ts';

type History = ReturnType<typeof splitHistory>;
export type Month = History['older'][number];
export type HistoryRow = { run: Run; month?: undefined } | { month: Month; open: boolean; first: boolean };

/** touched คือเดือนที่กดเปิดหรือพับเอง ที่เหลือพับไว้ ยกเว้นเดือนใหม่สุดตอนที่ไม่มีรอบล่าสุดให้ดูเลย */
export function historyRows({ recent, older }: History, touched: { [key: string]: boolean }): HistoryRow[] {
  return [
    ...recent.map((run) => ({ run })),
    ...older.flatMap((month, i) => {
      const first = i === 0;
      const open = touched[month.key] ?? (first && !recent.length);
      return [{ month, open, first }, ...(open ? month.runs.map((run) => ({ run })) : [])];
    }),
  ];
}

/** ติ๊กของรอบเดียวหรือทั้งเดือน mixed คือติ๊กไว้แค่บางรอบ */
export function tickOf(picked: Set<string>, runs: Run[]) {
  const count = runs.filter((run) => picked.has(run.id)).length;
  return count === runs.length || (count > 0 && 'mixed');
}

/** ติ๊กครบอยู่แล้วเอาออกทั้งหมด ไม่งั้นติ๊กให้ครบ */
export function togglePick(picked: Set<string>, runs: Run[]) {
  const next = new Set(picked);
  const full = tickOf(picked, runs) === true;
  for (const { id } of runs) full ? next.delete(id) : next.add(id);
  return next;
}
