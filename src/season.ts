export type Season = 'christmas' | 'newyear';

export function seasonAt(ms: number): Season | null {
  const local = new Date(ms);
  const month = local.getMonth();
  if (month === 11) return local.getDate() <= 26 ? 'christmas' : 'newyear';
  return month === 0 && local.getDate() <= 7 ? 'newyear' : null;
}

export function celebrationYear(ms: number) {
  const local = new Date(ms);
  return local.getFullYear() + 543 + (local.getMonth() === 11 ? 1 : 0);
}
