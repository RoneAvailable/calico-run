import type { Motion } from './motion';
import { loadFontsIn, scaleGlow } from './offlineFiles';

// เว็บเท่านั้น ห้าม import จากโค้ดที่รันบนเครื่องจริง
// ถ่ายการ์ดแยกทีละชิ้นด้วย html2canvas แล้วเล่นทับกันบน stage ระหว่างที่ MediaRecorder อัดอยู่

type Edges = { left: number; top: number; right: number; bottom: number };
type Live = (ctx: CanvasRenderingContext2D, p: number) => void;
/** x, y คือจุดกลางของสติกเกอร์เป็น px บนจอ วัดจากมุมการ์ด turn เป็นเรเดียน */
type Pose = { x: number; y: number; size: number; turn: number };
type Piece = {
  kind: Motion;
  from: number;
  takes: number;
  x: number;
  y: number;
  art?: HTMLCanvasElement;
  live?: Live; // วาดแทน art จนกว่าจะเล่นจบ
  veil?: HTMLCanvasElement; // ที่พักภาพของ live
  tilt?: (ctx: CanvasRenderingContext2D) => void; // หมุนและย่อขยายกลับให้เหมือนบนการ์ด
  children: Piece[];
};

const WIDTH = 1080;
const LENGTH = 6000; // ms
const LANDED = 3400; // ms ทุกชิ้นต้องเข้าที่ก่อนเวลานี้
const FRAME = 1000 / 30;
const SHARPEST = 10; // เท่า เกินนี้ html2canvas ไม่ยอมถ่าย
const SLACK = 12; // px บนจอ เผื่อเงาและหางตัวอักษรที่ล้นกล่อง
const ARRIVE = 0.85; // เส้นทางลากถึงปลายที่สัดส่วนนี้ ที่เหลือเป็นเวลาของหมุดปลายทาง
const TYPES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm'];

// ms ชิ้นชนิดเดียวกันทยอยเริ่มตามลำดับใน DOM
const PLAN: Record<Motion, { from: number; takes: number }> = {
  still: { from: 0, takes: 0 },
  photo: { from: 0, takes: LANDED },
  rise: { from: 200, takes: 900 },
  drop: { from: 400, takes: 1000 },
  count: { from: 900, takes: 1700 },
  route: { from: 900, takes: 2300 },
  trail: { from: 900, takes: 2300 },
  pop: { from: 1000, takes: 450 },
  land: { from: LANDED - 450, takes: 450 }, // หมุดปลายทาง โผล่ตอนเส้นลากมาถึง
  fade: { from: 1300, takes: 600 },
};

const ENTERS: Motion[] = ['rise', 'drop', 'pop', 'land', 'fade']; // ยังไม่เห็นจนกว่าจะถึงคิว

const clamp = (p: number) => Math.min(1, Math.max(0, p));
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const smooth = (p: number) => p * p * (3 - 2 * p);
const overshoot = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
/** ตกถึงพื้นที่ 0.6 แล้วเด้งขึ้นหนึ่งครั้ง */
const bounce = (p: number) => (p < 0.6 ? (p / 0.6) ** 2 : 1 - 0.3 * ((p - 0.6) / 0.4) * (1 - (p - 0.6) / 0.4));

function videoType() {
  if (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype)) return undefined;
  return TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

export function canRecord(): boolean {
  return videoType() !== undefined;
}

/** กรอบบนจอที่ชิ้นนี้วาดจริง รวมลูกที่ล้นกล่อง (เช่นขอบหยักเหนือแผงดำ) ไม่รวมลูกที่ติดป้ายเอง */
function extent(el: Element): Edges {
  const box = el.getBoundingClientRect();
  if (el instanceof SVGElement || getComputedStyle(el).overflow !== 'visible') return box;
  const own = { left: box.left - SLACK, top: box.top - SLACK, right: box.right + SLACK, bottom: box.bottom + SLACK };
  return [...el.children]
    .filter((child) => !child.hasAttribute('data-motion') && child.getClientRects().length)
    .map(extent)
    .reduce(
      (a, b) => ({
        left: Math.min(a.left, b.left),
        top: Math.min(a.top, b.top),
        right: Math.max(a.right, b.right),
        bottom: Math.max(a.bottom, b.bottom),
      }),
      own,
    );
}

const within = (a: Edges, b: Edges): Edges => ({
  left: Math.max(a.left, b.left),
  top: Math.max(a.top, b.top),
  right: Math.min(a.right, b.right),
  bottom: Math.min(a.bottom, b.bottom),
});

/** ถ่ายชิ้นเดียว ปัดกรอบให้ลงพิกเซลของ stage พอดี ภาพนิ่งตอนจบจึงคมเท่ารูปที่บันทึก */
async function capture(el: Element, card: HTMLElement, home: DOMRect, scale: number) {
  const { default: html2canvas } = await import('html2canvas-pro');
  const half = home.width / 2;
  let area = within(extent(el), { left: home.left - half, top: home.top - half, right: home.right + half, bottom: home.bottom + half });
  for (let up = el; up !== card; up = up.parentElement!) {
    if (up !== el && getComputedStyle(up).overflow !== 'visible') area = within(area, up.getBoundingClientRect());
  }
  const x = Math.floor((area.left - home.left) * scale);
  const y = Math.floor((area.top - home.top) * scale);
  const width = Math.ceil((area.right - home.left) * scale) - x;
  const height = Math.ceil((area.bottom - home.top) * scale) - y;
  if (width < 1 || height < 1) return { x, y };

  const box = el.getBoundingClientRect();
  const offsetX = x / scale - (box.left - home.left);
  const offsetY = y / scale - (box.top - home.top);
  if (!(el instanceof HTMLElement)) {
    // html2canvas รับ svg เป็นตัวตั้งไม่ได้
    const copy = el.cloneNode(true) as SVGElement;
    copy.removeAttribute('style');
    copy.setAttribute('width', String(box.width));
    copy.setAttribute('height', String(box.height));
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    await image.decode();
    const art = document.createElement('canvas');
    art.width = width;
    art.height = height;
    art.getContext('2d')!.drawImage(image, -offsetX * scale, -offsetY * scale, box.width * scale, box.height * scale);
    return { x, y, art };
  }
  const art = await html2canvas(el, {
    scale,
    x: offsetX,
    y: offsetY,
    // html2canvas ปัดเศษลง เผื่อไว้กันหายไปหนึ่งพิกเซล
    width: (width + 0.01) / scale,
    height: (height + 0.01) / scale,
    backgroundColor: null,
    logging: false,
    // มันโคลนทั้งหน้าใหม่ทุกชิ้น ตัดของที่ไม่เกี่ยวออกให้เร็วขึ้น: นอกการ์ด (การ์ดมีขนาดตายตัว) กับชิ้นอื่นที่ลอยอยู่
    ignoreElements: (other) =>
      card.contains(other)
        ? (other.hasAttribute('data-sticker') || (other.hasAttribute('data-motion') && getComputedStyle(other).position === 'absolute')) && !other.contains(el)
        : !other.contains(card) && !other.closest('head'),
    // ชิ้นที่ไม่ลอยต้องซ่อนแทนการตัดทิ้ง ไม่งั้นชิ้นข้าง ๆ เลื่อนมาแทนที่
    onclone: async (page, copy) => {
      await loadFontsIn(page);
      scaleGlow(copy, scale);
      for (const tagged of copy.querySelectorAll<HTMLElement>('[data-motion]')) tagged.style.visibility = 'hidden';
    },
  });
  return { x, y, art };
}

function zoomPhoto(el: Element, home: DOMRect, scale: number, x: number, y: number, art: HTMLCanvasElement): Live {
  const box = el.getBoundingClientRect();
  const left = (box.left - home.left) * scale;
  const top = (box.top - home.top) * scale;
  const width = box.width * scale;
  const height = box.height * scale;
  return (ctx, p) => {
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    growFrom(ctx, left + width / 2, top + height / 2, 1.08 - 0.08 * smooth(p));
    ctx.drawImage(art, x, y);
  };
}

function growFrom(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.translate(-x, -y);
}

/** นับจาก 0.00 ถึงค่าจริง คืน undefined ถ้าในชิ้นนี้ไม่มีตัวเลข */
function countUp(el: Element, home: DOMRect, scale: number): Live | undefined {
  const texts: { text: string; x: number; y: number; font: string; tint: string; glow: RegExpMatchArray[]; edge: string; wide: number }[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const range = document.createRange();
    range.selectNodeContents(node);
    const { left, top } = range.getBoundingClientRect();
    const s = getComputedStyle(node.parentElement!);
    texts.push({
      text: node.data,
      x: left - home.left,
      y: top - home.top,
      font: `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`,
      tint: s.color,
      glow: [...s.textShadow.matchAll(/([a-z]+\([^)]+\)) ([-\d.]+)px ([-\d.]+)px ([\d.]+)px/g)],
      edge: s.webkitTextStrokeColor,
      wide: parseFloat(s.webkitTextStrokeWidth),
    });
  }
  const main = texts.find(({ text }) => /\d/.test(text));
  if (!main) return undefined;
  const digits = main.text.match(/\d+(\.\d+)?/)![0];
  const decimals = digits.split('.')[1]?.length ?? 0;
  return (ctx, p) => {
    ctx.scale(scale, scale);
    for (const item of texts) {
      ctx.font = item.font;
      ctx.fillStyle = item.tint;
      const now = (Number(digits) * easeOut(p)).toFixed(decimals);
      const text = item === main ? item.text.replace(digits, now) : item.text;
      const y = item.y + ctx.measureText('0').fontBoundingBoxAscent;
      if (item.wide) {
        ctx.strokeStyle = item.edge;
        ctx.lineWidth = item.wide;
        ctx.lineJoin = 'round';
        ctx.strokeText(text, item.x, y);
      }
      // เงาของ canvas ไม่ขยายตาม ctx.scale
      for (const [, tint, right, down, blur] of item.glow) {
        ctx.shadowColor = tint;
        ctx.shadowOffsetX = Number(right) * scale;
        ctx.shadowOffsetY = Number(down) * scale;
        ctx.shadowBlur = Number(blur) * scale;
        ctx.fillText(text, item.x, y);
      }
      ctx.shadowColor = 'transparent';
      ctx.fillText(text, item.x, y);
    }
  };
}

/**
 * ลากเส้นทางจากต้นถึงปลาย คืน undefined ถ้าชิ้นนี้ไม่มีเส้น (รอบที่ไม่มี GPS)
 * ส่ง shot มาคือเผยภาพที่ถ่ายไว้ตามแนวเส้นแรกแทนการลากสด ใช้กับเส้นประ รอยเท้า และแสงนีออน
 */
function drawRoute(el: Element, home: DOMRect, scale: number, shot?: { x: number; y: number; art: HTMLCanvasElement; veil: HTMLCanvasElement }): Live | undefined {
  const svg = el.matches('svg') ? el : el.querySelector('svg');
  const paths = svg?.querySelectorAll('path');
  if (!svg || !paths?.length) return undefined;
  const box = svg.getBoundingClientRect();

  const penFor = (shape: SVGGraphicsElement) => {
    const { a, b, c, d, e, f } = shape.getCTM()!; // รวม viewBox กับ preserveAspectRatio ให้แล้ว
    const s = getComputedStyle(shape);
    return (ctx: CanvasRenderingContext2D) => {
      ctx.scale(scale, scale);
      ctx.translate(box.left - home.left, box.top - home.top);
      ctx.transform(a, b, c, d, e, f);
      ctx.fillStyle = s.fill;
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = parseFloat(s.strokeWidth);
      ctx.lineCap = s.strokeLinecap as CanvasLineCap;
      ctx.lineJoin = s.strokeLinejoin as CanvasLineJoin;
    };
  };

  const lines = [...paths].slice(0, shot ? 1 : undefined).map((path) => {
    // กดพักหนึ่งครั้งได้ M ใหม่หนึ่งตัว ต้องลากทีละช่วง เพราะเส้นประเริ่มนับใหม่ทุกช่วง
    const parts = path.getAttribute('d')!.split(/(?=M)/).map((d) => {
      const part = path.cloneNode() as SVGPathElement;
      part.setAttribute('d', d);
      return { line: new Path2D(d), length: part.getTotalLength() };
    });
    return { pen: penFor(path), parts, total: parts.reduce((sum, { length }) => sum + length, 0) };
  });
  const marks = [...svg.querySelectorAll('circle')].map((circle) => ({
    pen: penFor(circle),
    x: circle.cx.baseVal.value,
    y: circle.cy.baseVal.value,
    r: circle.r.baseVal.value,
  }));

  const trace = (ctx: CanvasRenderingContext2D, { pen, parts, total }: (typeof lines)[number], p: number, tint?: string) => {
    ctx.save();
    pen(ctx);
    if (tint) ctx.strokeStyle = tint;
    let left = total * smooth(clamp(p));
    for (const { line, length } of parts) {
      if (left <= 0) break;
      ctx.setLineDash([left, total]);
      ctx.stroke(line);
      left -= length;
    }
    ctx.restore();
  };

  if (shot) {
    const { x, y, art, veil } = shot;
    Object.assign(veil, { width: art.width, height: art.height });
    const mask = veil.getContext('2d')!;
    return (ctx, p) => {
      mask.globalCompositeOperation = 'source-over';
      mask.clearRect(0, 0, veil.width, veil.height);
      mask.save();
      mask.translate(-x, -y);
      trace(mask, lines[0], p, '#000');
      mask.restore();
      mask.globalCompositeOperation = 'source-in';
      mask.drawImage(art, 0, 0);
      ctx.drawImage(veil, x, y);
    };
  }

  return (ctx, p) => {
    for (const line of lines) trace(ctx, line, p / ARRIVE);
    marks.forEach(({ pen, x, y, r }, i) => {
      const last = i === marks.length - 1;
      ctx.save();
      pen(ctx);
      growFrom(ctx, x, y, overshoot(clamp(last ? (p - ARRIVE) / (1 - ARRIVE) : p / 0.15)));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  };
}

/**
 * สำเนาการ์ดที่สติกเกอร์ทุกอันตั้งตรงขนาดปกติ ซ่อนอยู่ใต้การ์ดจริง
 * ชิ้นที่อยู่ในกรอบที่ถูกหมุนหรือย่อ ทั้ง html2canvas และการวัดบนจอได้ตำแหน่งเพี้ยน จึงถ่ายแบบตรงแล้วค่อยเอียงตอนเล่น
 */
function straighten(card: HTMLElement) {
  const flat = card.cloneNode(true) as HTMLElement;
  flat.style.position = 'absolute';
  card.before(flat);
  const home = flat.getBoundingClientRect();
  const real = card.querySelectorAll('[data-sticker]');
  const poses = new Map<Element, Pose>();
  flat.querySelectorAll<HTMLElement>('[data-sticker]').forEach((el, i) => {
    const { a, b, e, f } = new DOMMatrix(getComputedStyle(real[i]).transform);
    el.style.transform = `translate(${e}px, ${f}px)`; // หมุนรอบจุดกลาง จุดกลางจึงไม่ขยับ
    const box = el.getBoundingClientRect();
    poses.set(el, { x: box.left - home.left + box.width / 2, y: box.top - home.top + box.height / 2, size: Math.hypot(a, b), turn: Math.atan2(b, a) });
  });
  return { flat, poses };
}

async function buildPiece(el: Element, kind: Motion, order: number, total: number, card: HTMLElement, pose?: Pose): Promise<Piece> {
  const home = card.getBoundingClientRect();
  const full = WIDTH / home.width;
  const wanted = full * (pose?.size ?? 1); // ถ่ายเท่าขนาดที่จะเห็นจริง ขยายแล้วยังคม
  const scale = Math.min(SHARPEST, wanted);
  const shot = await capture(el, card, home, scale);
  let live: Live | undefined;
  let veil: HTMLCanvasElement | undefined;
  if (kind === 'photo' && shot.art) live = zoomPhoto(el, home, scale, shot.x, shot.y, shot.art);
  if (kind === 'count') live = countUp(el, home, scale);
  if (kind === 'route') live = drawRoute(el, home, scale);
  if (kind === 'trail' && shot.art) live = drawRoute(el, home, scale, { ...shot, art: shot.art, veil: (veil = document.createElement('canvas')) });
  if (!live && (kind === 'count' || kind === 'route' || kind === 'trail')) kind = 'fade';
  const { from, takes } = PLAN[kind];
  const gap = Math.min(120, (LANDED - from - takes) / Math.max(1, total - 1));
  // ลูกที่ซ้อนข้างในถูกวาดต่อจากแม่ จึงเอียงแค่ชิ้นนอกสุดของสติกเกอร์
  const tilt =
    pose && el.parentElement!.hasAttribute('data-sticker')
      ? (ctx: CanvasRenderingContext2D) => {
          ctx.translate(pose.x * full, pose.y * full);
          ctx.rotate(pose.turn);
          ctx.scale(wanted / scale, wanted / scale); // ส่วนที่ถ่ายได้ไม่ถึง
          ctx.translate(-pose.x * scale, -pose.y * scale);
        }
      : undefined;
  return { ...shot, kind, live, veil, tilt, from: from + order * gap, takes, children: [] };
}

function paint(ctx: CanvasRenderingContext2D, piece: Piece, t: number) {
  const { kind, from, takes, x, y, art, live } = piece;
  if (t < from && ENTERS.includes(kind)) return;
  const p = t >= from + takes ? 1 : Math.max(0, (t - from) / takes);
  const bottom = y + (art?.height ?? 0);
  ctx.save();
  piece.tilt?.(ctx);
  // ลูกที่ซ้อนอยู่ข้างในขยับตามแม่ เมื่อเล่นจบไม่แปลงอะไรเลย ภาพสุดท้ายจึงเหมือนรูปนิ่ง
  if (p < 1) {
    if (kind === 'rise') ctx.translate(0, (ctx.canvas.height - y) * (1 - easeOut(p)));
    if (kind === 'drop') ctx.translate(0, -bottom * (1 - bounce(p)));
    if (kind === 'pop' || kind === 'land') growFrom(ctx, x + (art?.width ?? 0) / 2, (y + bottom) / 2, overshoot(p));
    if (kind === 'fade') {
      ctx.globalAlpha *= p;
      ctx.translate(0, 40 * (1 - easeOut(p)));
    }
  }
  if (p < 1 && live) {
    ctx.save();
    live(ctx, p);
    ctx.restore();
  } else if (art) {
    ctx.drawImage(art, x, y);
  }
  for (const child of piece.children) paint(ctx, child, t);
  ctx.restore();
}

/** เล่นการ์ดบน stage หกวินาทีแล้วอัดเป็นไฟล์วิดีโอ หน้าเว็บต้องเปิดอยู่จนจบ */
export async function recordCard(shown: HTMLElement, stage: HTMLCanvasElement, height: number): Promise<File> {
  const type = videoType();
  if (!type) throw new Error('เบราว์เซอร์นี้ทำวิดีโอไม่ได้');
  // Chrome ใช้ 2-3 วินาทีเปิดตัวเข้ารหัสครั้งแรก และทิ้งภาพทุกเฟรมระหว่างนั้น ถามไว้ก่อนให้เปิดเสร็จระหว่างถ่ายชิ้นส่วน
  const warm = window.VideoEncoder?.isConfigSupported({ codec: 'avc1.42E028', width: WIDTH, height }).catch(() => {});
  await document.fonts.ready;

  const { flat: card, poses } = straighten(shown);
  const tagged = [...card.querySelectorAll<HTMLElement>('[data-motion]')].filter((el) => el.getClientRects().length);
  const kinds = tagged.map((el) => el.dataset.motion as Motion);
  const pieces = new Map<Element, Piece>();
  let recorder: MediaRecorder | undefined;
  let onHide = () => {};
  try {
    const root = await buildPiece(card, 'still', 0, 1, card);
    pieces.set(card, root);
    for (const [i, el] of tagged.entries()) {
      const same = kinds.filter((kind) => kind === kinds[i]).length;
      const order = kinds.slice(0, i).filter((kind) => kind === kinds[i]).length;
      const piece = await buildPiece(el, kinds[i], order, same, card, poses.get(el.closest('[data-sticker]')!));
      pieces.set(el, piece);
      const parent = pieces.get(el.parentElement!.closest('[data-motion]')!) ?? root;
      // รอให้แม่เข้าที่ก่อน ไม่งั้นหมุดตกลงมาตอนที่แม่ยังจางหรือยังเลื่อนอยู่
      piece.from = Math.min(LANDED - piece.takes, Math.max(piece.from, parent.from + parent.takes));
      parent.children.push(piece);
    }

    stage.width = WIDTH;
    stage.height = height;
    const ctx = stage.getContext('2d')!;
    paint(ctx, root, 0);
    await warm;
    // ไม่ใส่อัตราเฟรม: วาดหนึ่งครั้งได้หนึ่งเฟรม ถ้าใส่ 30 จังหวะของมันกับของเราเหลื่อมกันแล้วเฟรมหาย
    const made = (recorder = new MediaRecorder(stage.captureStream(), { mimeType: type, videoBitsPerSecond: 8_000_000 }));
    const chunks: Blob[] = [];
    made.ondataavailable = ({ data }) => chunks.push(data);
    const stopped = new Promise<void>((done) => (made.onstop = () => done()));
    const failed = new Promise<never>((_, reject) => {
      made.onerror = () => reject(new Error('อัดวิดีโอไม่สำเร็จ'));
      onHide = () => {
        // Safari หยุดส่งภาพจาก canvas เมื่อหน้าถูกซ่อน วิดีโอจะขาดกลาง
        if (document.hidden) reject(Object.assign(new Error('หน้าเว็บถูกพับหรือสลับไปแอปอื่นระหว่างทำวิดีโอ'), { name: 'PageHidden' }));
      };
      document.addEventListener('visibilitychange', onHide);
      onHide();
    });

    made.start();
    const began = performance.now();
    let drawn = 0;
    for (let t = 0; t < LENGTH; t = performance.now() - began) {
      // จอ 60 และ 120 Hz เรียกถี่กว่าที่อัด วาดเท่าที่ใช้ เผื่อ 3 ms ให้จังหวะที่มาก่อนเวลา
      if (t - drawn >= FRAME - 3) {
        paint(ctx, root, t);
        drawn = t;
      }
      await Promise.race([new Promise(requestAnimationFrame), failed]);
    }
    if (made.state === 'inactive') throw new Error('อัดวิดีโอไม่สำเร็จ'); // ถูกตัดกลางทาง ไฟล์จะสั้นกว่าที่ควร
    made.stop();
    await Promise.race([stopped, failed]);

    const container = type.split(';')[0];
    const file = new File(chunks, container === 'video/mp4' ? 'rotduan.mp4' : 'rotduan.webm', { type: container });
    if (!file.size) throw new Error('ได้ไฟล์วิดีโอว่างเปล่า');
    return file;
  } finally {
    card.remove();
    document.removeEventListener('visibilitychange', onHide);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    recorder?.stream.getTracks().forEach((track) => track.stop());
    // Safari บน iPhone จำกัดหน่วยความจำของ canvas รวมทั้งหน้า
    for (const { art, veil } of pieces.values()) for (const canvas of [art, veil]) if (canvas) canvas.width = 0;
  }
}
