// node scripts/draw-pet-faces.mjs  วาดหน้าปกติของแมวสิบตัวลง assets/pets จากโครงหน้าเดียวกัน ต่างกันที่ลาย สีตา และสีหน้า
// รถด่วน ปี๊ปปี๊ป และโกโก้วาดมือ แก้ที่ไฟล์ svg ตรง ๆ สคริปต์นี้หยิบลาย หู และจมูกจากไฟล์นั้นไปใช้ต่อ
// face(id, mood) คืน svg ของสีหน้าอื่นหกแบบ ใช้ได้กับทุกตัว ไม่เขียนไฟล์
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const HEAD =
  'M238 520C214 400 194 240 212 136C216 112 242 108 258 126L408 292C474 270 550 270 616 292L766 126C782 108 808 112 812 136C830 240 810 400 786 520C802 562 832 592 860 604C834 616 812 618 798 614C806 640 822 660 842 674C812 682 788 678 770 668C718 790 622 846 512 846C402 846 306 790 254 668C236 678 212 682 182 674C202 660 218 640 226 614C212 618 190 616 164 604C192 592 222 562 238 520Z';
const EYE = 'M274 548C268 470 316 430 368 434C420 438 452 486 448 552C444 616 410 644 366 644C318 644 280 612 274 548Z';
const FLIP = 'transform="matrix(-1 0 0 1 1024 0)"';
const INK = '#2B2422';

const fill = (color, ...paths) => paths.map((d) => `<path fill="${color}" d="${d}"/>`).join('');
const both = (left, right = left) => `<g>${left}</g><g ${FLIP}>${right}</g>`;
const strokes = (color, width, d) => `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" d="${d}"/>`;

const MOUTH = {
  open: (line) =>
    `<path fill="#7E2A2A" d="M462 736C480 748 500 744 512 728C524 744 544 748 562 736C562 786 540 808 512 808C484 808 462 786 462 736Z"/><path fill="#F4908A" d="M480 786C490 772 534 772 544 786C536 802 526 808 512 808C498 808 488 802 480 786Z"/>` +
    strokes(line, 12, 'M438 722C452 752 498 754 512 722C526 754 572 752 586 722M512 722V700'),
  smile: (line) => strokes(line, 12, 'M430 716C446 756 500 758 512 724C524 758 578 756 594 716M512 724V700'),
  flat: (line) => strokes(line, 12, 'M454 740C474 746 502 742 512 726C522 742 550 746 570 740M512 726V700'),
};

/** lid คือสัดส่วนที่เปลือกตาปิดลงมา 0 ตาโต 0.4 ตาปรือ */
function neutralParts({ iris, lash, lid = 0, lidColor, mouth = 'open', line = INK, blush = 0.55, brow }) {
  const y = 434 + 210 * lid;
  const eye =
    `<g clip-path="url(#e)"><rect x="260" y="420" width="200" height="240" fill="url(#iris)"/><ellipse cx="370" cy="540" rx="48" ry="74" fill="#1C1614"/>` +
    `<path fill="${lash}" opacity=".5" d="M260 420H460V486C400 452 330 452 260 500Z"/><ellipse cx="366" cy="626" rx="46" ry="16" fill="#fff" opacity=".7"/>` +
    `<ellipse cx="338" cy="${500 + 60 * lid}" rx="28" ry="32" fill="#fff"/><circle cx="400" cy="586" r="14" fill="#fff"/>` +
    (lid ? `<path fill="${lidColor}" stroke="${line}" stroke-width="13" d="M240 400H480V${y + 14}C420 ${y - 8} 320 ${y - 8} 240 ${y + 20}Z"/>` : '') +
    `</g>`;
  return {
    brow: brow ? both(strokes(INK, 15, brow)) : '',
    eyes: both(eye),
    cheeks: both(`<ellipse cx="338" cy="722" rx="${46 + 20 * (blush > 0.6)}" ry="${22 + 6 * (blush > 0.6)}" fill="#F4908A" opacity="${blush}"/>`),
    mouth: MOUTH[mouth](line),
  };
}

const catCoat = ({ chin, marks, inner = '#E7A79B', fluff = '#FFF4EE' }, brow = '') => `${fill(chin, 'M236 700C330 800 420 820 512 820C604 820 700 800 790 690V860H236Z')}${marks}${brow}
${both(fill(inner, 'M250 184C252 172 262 170 270 180L352 282C312 302 284 332 266 372C250 312 244 244 250 184Z') + fill(fluff, 'M262 380C262 330 270 290 292 246C292 284 298 300 316 270C312 300 320 312 346 288C310 312 284 342 262 380Z'))}`;

function catHead({ base, iris, line = INK, nose = '#EE8A84', collar }, { head = HEAD, coat, eyes, cheeks, mouth, effects = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><path id="hd" d="${head}"/><clipPath id="c"><use href="#hd"/></clipPath><clipPath id="e"><path d="${EYE}"/></clipPath><linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${iris[0]}"/><stop offset=".45" stop-color="${iris[1]}"/><stop offset="1" stop-color="${iris[2]}"/></linearGradient></defs>
${collar ? `<path fill="none" stroke="${INK}" stroke-width="66" stroke-linecap="round" d="M352 806C420 878 604 878 672 806"/><path fill="none" stroke="${collar}" stroke-width="40" stroke-linecap="round" d="M352 806C420 878 604 878 672 806"/>` : ''}
<use href="#hd" fill="${base}"/>
<g clip-path="url(#c)">${coat}</g>
${eyes}
${cheeks}
${mouth}<path fill="${nose}" stroke="${line}" stroke-width="7" stroke-linejoin="round" d="M482 672C486 660 538 660 542 672C544 688 524 702 512 704C500 702 480 688 482 672Z"/>
${both(strokes(line === INK ? INK : '#8B7A74', 9, 'M250 716C206 712 166 716 130 728M262 752C222 756 188 768 160 786'))}
<use href="#hd" fill="none" stroke="${INK}" stroke-width="14" stroke-linejoin="round"/>${collar ? `<circle cx="512" cy="896" r="32" fill="#FFD75E" stroke="${INK}" stroke-width="11"/><path d="M486 896H538M512 902V914" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>` : ''}${effects}</svg>
`;
}

const EAR = 'M140 60H420L404 300C340 320 290 380 262 450L140 520Z';
const M_STRIPES = 'M452 300C456 340 462 372 470 398M512 292V392M572 300C568 340 562 372 554 398';
const BROW_STRIPES = 'M330 356C350 372 368 384 390 392M300 396C320 406 336 412 352 414';
const CHEEK_STRIPES = 'M232 566C252 574 268 584 280 598M236 622C256 626 274 634 290 646';

const BLAZE = 'M512 420C500 490 486 560 448 606C392 640 346 692 354 772C368 836 446 872 512 872C578 872 656 836 670 772C678 692 632 640 576 606C538 560 524 490 512 420Z';

const TUXEDO = ['M440 860C446 806 474 778 512 778C550 778 578 806 584 860Z', 'M526 456C534 456 538 462 540 476C548 540 554 600 560 656L516 668C520 600 522 530 520 468C520 460 522 456 526 456Z', 'M512 668C556 640 636 664 650 726C658 780 622 826 566 846L500 852C482 834 486 806 500 790C510 772 512 752 512 730Z'];

const CHIN_SPOT = 'M542 772C562 760 592 768 600 792C592 816 562 822 542 810C532 798 532 784 542 772Z';
const CHIN_SPOT_ASIDE = 'M618 756C633 747 655 753 661 771C655 789 633 794 618 785C610 776 610 765 618 756Z';

const CATS = {
  // ขาวครีม หูส้มอ่อน ตาฟ้า หน้าเบื่อโลก
  snow: {
    base: '#FFFAF0', chin: '#F6EBDD', iris: ['#2F5E9E', '#5E9BD6', '#BFE3FA'], lash: '#1F3F70', lid: 0.36, lidColor: '#FBE9CF', mouth: 'flat', inner: '#F0B7A4', quirk: 'deadpan',
    marks: both(fill('#F3CB9A', EAR)) + fill('#FBE3C4', 'M462 470C474 540 470 610 446 662H578C554 610 550 540 562 470C548 500 476 500 462 470Z') + strokes('#EBC08A', 13, M_STRIPES) + both(strokes('#F0CD9F', 11, BROW_STRIPES)),
  },
  // ทักซิโด้ ดำ มีเส้นขาวลงสันจมูก ปากขาวครึ่งขวาของภาพต่อกับคางขาว ตาเหลืองอมเขียว
  blackbean: {
    base: '#3A322F', chin: '#3A322F', iris: ['#8C8A1E', '#D3CF4A', '#F6F2A6'], lash: '#4F4E10', line: '#120D0B', mouth: 'smile', inner: '#8F6E69', fluff: '#6B5A55', blush: 0.35, nose: '#3B2E2C', eyeLine: '#F1E4D6', mouthLine: '#F1E4D6', mouthSize: 0.74, white: TUXEDO,
    marks: fill('#FFFFFF', ...TUXEDO) + both(strokes('#5E504B', 10, 'M262 470C256 440 254 410 256 384M420 396C424 380 424 366 420 350M470 340C474 326 474 316 472 304')),
  },
  // ขาว หมวกส้มจบแค่ระดับตา ลิ่มขาวแหลมขึ้นไปถึงกลางหน้าผาก · ขอบหมวกหลังตาโค้งเป็นเปลือกตา เห็นเฉพาะตอนหลับตา
  chokpok: {
    base: '#FFFFFF', chin: '#F3E7DF', iris: ['#A8641C', '#E2A23A', '#FBE6A0'], lash: '#6E3D0C', mouth: 'smile',
    marks: both(fill('#E2A05A', 'M140 60H514V326C502 392 484 440 458 484L448 506L442 533C402 588 306 591 285 550L276 506H274C262 514 250 520 226 524L140 548Z') + strokes('#C67F38', 13, 'M446 300C452 336 450 366 440 394M392 312C400 340 400 362 392 384') + strokes('#C67F38', 11, 'M296 396C316 408 332 414 350 414')),
  },
  // ขาว แต้มส้มเข้มไม่เท่ากัน แก้มแดงสมชื่อ
  soju: {
    base: '#FFFFFF', chin: '#F3E7DF', iris: ['#8A5A1E', '#CF9A3E', '#F8DFA0'], lash: '#5A3408', lid: 0.3, lidColor: '#D9823C', mouth: 'open', blush: 0.85, quirk: 'tipsy',
    marks:
      fill('#D9823C', 'M140 60H430C440 200 470 260 478 320C470 380 484 430 470 500C462 580 430 640 370 660C310 672 270 640 240 600L140 600Z', 'M900 60H600C590 170 560 250 552 330C572 400 566 440 584 500C596 560 640 590 690 588C740 584 770 552 800 520L900 500Z') +
      strokes('#B9642A', 12, 'M420 306C428 340 430 366 424 392M612 306C602 340 600 366 606 392'),
  },
  // หมวกส้มเต็มหัว แก้มขาวป่อง หน้านักสู้
  sumo: {
    base: '#FFFFFF', chin: '#F3E7DF', iris: ['#A05A12', '#DE8F2A', '#FBDC8A'], lash: '#6B3806', mouth: 'open', quirk: 'fighter',
    marks:
      fill('#E08A3E', 'M140 60H884V520C840 560 800 590 760 604C730 636 690 652 650 646C600 640 574 600 562 540C552 500 536 470 512 452C488 470 472 500 462 540C450 600 424 640 374 646C334 652 294 636 264 604C224 590 184 560 140 520Z') +
      strokes('#C06C26', 14, M_STRIPES),
    brow: 'M306 404C344 396 384 402 424 424',
  },
  // ส้มลายเสือทั้งตัว คางครีม ตาเขียวอำพัน
  salmon: {
    base: '#F2AC66', chin: '#FBE3C4', iris: ['#7C8A22', '#C6BF45', '#F6F0A8'], lash: '#4E5410', mouth: 'smile',
    marks:
      fill('#FBE3C4', 'M512 640C420 640 366 690 372 756C380 820 446 860 512 860C578 860 644 820 652 756C658 690 604 640 512 640Z') +
      both(fill('#FBD9AE', 'M268 520C262 440 312 404 372 408C436 412 474 470 466 560C450 480 420 430 366 430C312 430 284 460 268 520Z')) +
      strokes('#CF7B33', 15, M_STRIPES) + both(strokes('#CF7B33', 13, `${BROW_STRIPES}${CHEEK_STRIPES}`)),
  },
  // ส้มทองลายเสือ ปากขาว หน้าดุแต่ใจดี
  fully: {
    base: '#EBA559', chin: '#FFFFFF', iris: ['#6F7F2E', '#AEBB5A', '#EEF0B8'], lash: '#4A4A14', lid: 0.24, lidColor: '#E09A4C', mouth: 'flat',
    marks: fill('#FFFFFF', BLAZE) + strokes('#B9702C', 17, `${M_STRIPES}M412 300C420 326 424 346 426 366M612 300C604 326 600 346 598 366`) + both(strokes('#B9702C', 14, `${BROW_STRIPES}${CHEEK_STRIPES}`)),
  },
  // น้ำตาลลายเสือ ปากขาว มีแต้มน้ำตาลใต้ปาก ตาอำพัน ชอบนอน
  pongpaeng: {
    base: '#B39A7C', chin: '#FFFFFF', iris: ['#8A6A1E', '#C9A545', '#F3E2A0'], lash: '#5A430E', lid: 0.42, lidColor: '#A48B6D', mouth: 'smile', nose: '#CF7F72', quirk: 'sleepyhead', stripesHideBrow: true,
    marks: fill('#FFFFFF', BLAZE) + fill('#C9A27A', CHIN_SPOT) + strokes('#4F443A', 17, `${M_STRIPES}M412 300C420 326 424 346 426 366M612 300C604 326 600 346 598 366`) + both(strokes('#4F443A', 14, `${BROW_STRIPES}${CHEEK_STRIPES}`)),
  },
  // ขาวหูส้ม แก้มชมพูสมชื่อ ตาฟ้าอมเทา ปลอกคอเขียวน้ำทะเล
  chompoo: {
    base: '#FFFDF8', chin: '#F6EBE4', iris: ['#4A7FB0', '#8CBCE0', '#DDF0FA'], lash: '#28507A', mouth: 'open', inner: '#F4B3B3', blush: 0.8, nose: '#F2869B', collar: '#38B7A8',
    marks: both(fill('#F0B27A', EAR)) + fill('#F6CDA0', 'M470 270C466 316 482 352 512 368C542 352 558 316 554 270Z'),
  },
  // ขาว แต้มส้มเหนือตาซ้ายของภาพ ดำจากกลางหัวถึงหูขวาลงมาเหนือหางตา ปลอกคอม่วงมีกระดิ่ง · คิ้วสั้นชิดด้านใน จะได้ไม่จมในแต้มดำ
  kathi: {
    base: '#FFFFFF', chin: '#F3E9E4', iris: ['#A8741C', '#DDAA3C', '#FBEBAE'], lash: '#6E4A0C', mouth: 'smile', collar: '#9A78D3', brows: { up: 'M8 -130C22 -152 50 -156 74 -138', sad: 'M4 -126C24 -134 44 -148 62 -172' },
    marks:
      fill(INK, 'M900 60H516C514 170 522 250 548 296C580 330 600 310 620 340C650 372 668 350 700 392C730 420 752 400 790 430L900 420Z', 'M676 372C726 392 772 438 790 508C772 474 742 448 700 438C676 424 668 394 676 372Z') +
      fill('#E9A45A', 'M420 60H508C508 150 508 230 500 290C484 350 452 336 438 380C422 420 382 410 352 426C322 440 292 440 262 450C290 380 340 320 404 300Z', 'M610 262C596 300 598 330 620 352C642 330 640 296 660 280Z'),
  },
};

const here = (path) => new URL(path, import.meta.url);

// ---------- ตัวที่วาดมือ: หยิบชิ้นส่วนจากไฟล์ svg ของตัวเอง ไม่เก็บลายซ้ำไว้ที่นี่ ----------
const DRAWN = {
  rotduan: { eyeLine: '#F1E4D6' },
  peeppeep: { dog: true, browLine: '#8E5A34' },
  coco: {
    dog: true, browLine: '#A27B48',
    // หมุนรอบมุมล่างด้านนอก โคนหูจะได้ไม่ยื่นพ้นหัว
    earPivot: '286 352',
    // ตอนตกใจหูตั้งขึ้น ปลายยังพับแต่สั้นลง
    earsUp: `<path fill="#FFF8EA" stroke="${INK}" stroke-width="14" stroke-linejoin="round" d="M286 352C244 274 214 170 232 78C312 84 392 146 428 206C384 232 320 284 286 352Z"/>${fill('#E9BFA6', 'M288 318C264 262 246 190 252 120C306 134 356 178 386 220C346 244 312 276 288 318Z')}<path fill="#EBD2A8" stroke="${INK}" stroke-width="14" stroke-linejoin="round" d="M232 78C200 108 178 154 180 206C228 200 288 168 326 116C296 92 262 78 232 78Z"/>`,
  },
};
export const PET_IDS = [...Object.keys(DRAWN), ...Object.keys(CATS)];

function readDrawn(id) {
  const svg = readFileSync(here(`../assets/pets/${id}.svg`), 'utf8');
  const cut = (pattern) => {
    const found = pattern.exec(svg);
    if (!found) throw new Error(`${id}.svg ไม่มีชิ้นส่วน ${pattern}`);
    return found[1];
  };
  const own = {
    ...DRAWN[id],
    base: cut(/<use href="#hd" fill="(#\w+)"/),
    coat: cut(/<g clip-path="url\(#c\)">([\s\S]*?)<\/g>/),
    iris: [...svg.matchAll(/stop-color="(#\w+)"/g)].map((m) => m[1]),
  };
  if (!own.dog) return { ...own, lash: '#8A4B0C' };
  return {
    ...own,
    lash: own.iris[0],
    defs: cut(/<defs>([\s\S]*?)<\/defs>/),
    ears: cut(/<ellipse cx="340"[^>]*>\s*([\s\S]*?)<\/g>\s*<use href="#side"/),
    nose: cut(/(<path fill="[^"]+" stroke="#2B2422" stroke-width="10"[\s\S]*)<\/svg>/),
  };
}

// ---------- หูแมวขยับ: หมุนเฉพาะจุดที่อยู่เหนือโคนหู ยิ่งใกล้ปลายยิ่งขยับมาก ลายบนหูจึงตามไปด้วย ----------
function bendPath(d, left, right) {
  const move = (x, y) => {
    const side = x < 512 ? 1 : -1;
    const px = side > 0 ? x : 1024 - x;
    const lift = Math.min(1, Math.max(0, ((px - 238) * -0.802 + (y - 520) * -0.598) / 250));
    const a = ((side > 0 ? left : right) * lift * Math.PI) / 180;
    const [dx, dy] = [px - 323, y - 406];
    const nx = 323 + dx * Math.cos(a) + dy * Math.sin(a);
    return `${+(side > 0 ? nx : 1024 - nx).toFixed(1)} ${+(406 - dx * Math.sin(a) + dy * Math.cos(a)).toFixed(1)}`;
  };
  let [x, y] = [0, 0];
  return d.replace(/([MCLHVZ])([^MCLHVZ]*)/g, (_, c, rest) => {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (c === 'Z') return 'Z';
    if (c === 'H') return `L${move((x = n[0]), y)}`;
    if (c === 'V') return `L${move(x, (y = n[0]))}`;
    [x, y] = n.slice(-2);
    return c + n.flatMap((v, i) => (i % 2 ? [move(n[i - 1], v)] : [])).join(' ');
  });
}
const bend = (svg, [left, right]) =>
  svg.replace(/<g transform="matrix\(-1[\s\S]*?<\/g>|\bd="[^"]+"/g, (part) =>
    part[0] === '<' ? part.replace(/\bd="([^"]+)"/g, (_, d) => `d="${bendPath(d, right, left)}"`) : `d="${bendPath(part.slice(3, -1), left, right)}"`,
  );

// ---------- ชิ้นส่วนสีหน้า วาดรอบจุด 0,0 ของตาซ้าย (x ติดลบคือด้านนอก) แล้ววางตามโครงของแต่ละชนิด ----------
const at = (x, y, inside, scale = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${inside}</g>`;
const shape = (color, line, width, d) => `<path fill="${color}" stroke="${line}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" d="${d}"/>`;
const pen = (color, width, d) => shape('none', color, width, d);
const oval = (x, y, rx, ry, color, opacity = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${opacity}"/>`;
/** ของตกแต่งมีขอบขาวหนา อ่านออกทั้งบนรูปสว่างและรูปมืด */
const sticker = (color, d, line = 10) => shape('#fff', '#fff', 34, d) + (line ? shape(color, INK, line, d) : fill(color, d));

const CAT_FRAME = { eye: [362, 539, 1], cheek: [338, 722], mouth: [512, 722], stem: -22, wide: 80, deep: 98, gasp: 1 };
const DOG_FRAME = { eye: [390, 488, 0.82], cheek: [340, 626], mouth: [512, 714], stem: -38, wide: 98, deep: 88, gasp: 0.8 };

const HEART = 'M0 84C-36 52 -92 14 -92 -34C-92 -70 -66 -88 -42 -88C-22 -88 -6 -76 0 -58C6 -76 22 -88 42 -88C66 -88 92 -70 92 -34C92 14 36 52 0 84Z';
const DROP = 'M0 -50C16 -18 34 2 34 22C34 44 18 56 0 56C-18 56 -34 44 -34 22C-34 2 -16 -18 0 -50Z';
const BANG = 'M-23 -66C-23 -90 23 -90 23 -66L13 6C11 18 -11 18 -13 6ZM-19 54C-19 29 19 29 19 54C19 79 -19 79 -19 54Z';
const ZED = 'M-28 -32H28L-28 32H28';
const SPARK = 'M0 -60C12 -26 26 -12 60 0C26 12 12 26 0 60C-12 26 -26 12 -60 0C-26 -12 -12 -26 0 -60Z';
const ROUND_EYE = 'M-88 9C-94 -69 -46 -109 6 -105C58 -101 90 -53 86 13C82 77 48 105 4 105C-44 105 -82 73 -88 9Z';
const SAD_EYE = 'M-90 14C-84 -34 -22 -94 40 -102C76 -98 92 -42 86 14C82 76 48 105 4 105C-44 105 -84 78 -90 14Z';

const BROWS = {
  soft: 'M-60 -166C-34 -190 4 -196 32 -184',
  flat: 'M-62 -112C-22 -116 22 -114 62 -106',
  fierce: 'M-56 -135C-18 -143 22 -137 62 -115',
  up: 'M-52 -148C-24 -176 20 -180 52 -158',
  sad: 'M-74 -112C-42 -122 14 -140 46 -166',
};
const brow = (p, name) => (name ? pen(p.browLine ?? p.eyeLine ?? INK, p.quirk === 'fighter' ? 19 : 14, p.brows?.[name] ?? BROWS[name]) : '');

const irisEye = (p, d, pupil, shine) =>
  `<clipPath id="look"><path d="${d}"/></clipPath><g clip-path="url(#look)">${
    // ตาหมาเข้มทั้งดวง ต้องมีตาขาวถึงจะเห็นว่ามองไปทางไหน
    p.dog && pupil.white ? `<path fill="#fff" d="${d}"/>${oval(pupil.x - 4, pupil.y, 60, 72, 'url(#iris)')}` : `<path fill="url(#iris)" d="${d}"/>`
  }${oval(pupil.x, pupil.y, pupil.rx, pupil.ry, '#1C1614')}${p.dog && pupil.white ? '' : `<path fill="${p.lash}" opacity=".5" d="M-110 -130H110V-52C50 -88 -40 -88 -110 -38Z"/>`}${shine}</g>`;

/** ตัวที่คางมีแต้ม (mouthSize) ปากเล็กลงและยกขึ้น แต้มจึงยังเป็นรูปเดิม */
const aboveChin = (p, mouth) => (p.mouthSize ? at(0, -13, mouth) : mouth);
const MOUTHS = {
  /** ยิ้มอ้าปาก size คือความกว้าง */
  grin(p, f, scale = 1) {
    const size = Math.min(scale, p.mouthSize ?? 1);
    const [w, d] = [f.wide * size, f.deep * size];
    const lips = `M${-w} 0C${-0.72 * w} 34 -14 36 0 4C14 36 ${0.72 * w} 34 ${w} 0C${1.04 * w} ${0.66 * d} ${0.56 * w} ${d} 0 ${d}C${-0.56 * w} ${d} ${-1.04 * w} ${0.66 * d} ${-w} 0Z`;
    const fangs = p.quirk === 'fighter' ? fill('#fff', 'M-50 26L-40 56L-24 30Z', 'M50 26L40 56L24 30Z') : '';
    return aboveChin(p,
      `<clipPath id="lips"><path d="${lips}"/></clipPath><path fill="#7E2A2A" d="${lips}"/><g clip-path="url(#lips)">${p.dog ? '' : oval(0, d, w * 0.6, d * 0.46, '#F4908A')}${fangs}</g>` +
      pen(p.mouthLine ?? INK, 12, `${lips}M0 4V${f.stem}`),
    );
  },
  /** ยิ้มปิดปากแบบแมว */
  curl: (p, f, size = 1) => pen(p.mouthLine ?? INK, 12, `M${-f.wide * size} ${-6 * size}C${-0.8 * f.wide * size} ${36 * size} -14 ${38 * size} 0 4C14 ${38 * size} ${0.8 * f.wide * size} ${36 * size} ${f.wide * size} ${-6 * size}M0 4V${f.stem}`),
  gasp(p, f) {
    const s = p.mouthSize ?? f.gasp;
    const lips = `M${-30 * s} ${22 * s}C${-18 * s} ${4 * s} ${18 * s} ${4 * s} ${30 * s} ${22 * s}C${46 * s} ${58 * s} ${34 * s} ${88 * s} 0 ${88 * s}C${-34 * s} ${88 * s} ${-46 * s} ${58 * s} ${-30 * s} ${22 * s}Z`;
    return aboveChin(p, pen(p.mouthLine ?? INK, 12, `M0 ${4 * s}V${f.stem}`) + shape('#7E2A2A', p.mouthLine ?? INK, 12, lips) + oval(0, 72 * s, 18 * s, 10 * s, '#F4908A'));
  },
  frown: (p, f) => pen(p.mouthLine ?? INK, 13, `M-56 62C-40 14 40 14 56 62M0 22V${f.stem}${p.mouthLine ? '' : 'M-12 76C-6 71 6 71 12 76'}`),
};
/** w ครึ่งความกว้าง end ครึ่งความกว้างตรงปลาย */
const tongue = (x, y, turn, long, w, end = w) =>
  at(x, y, shape('#F4908A', INK, 10, `M${-w} 0C${-0.65 * w} -14 ${0.65 * w} -14 ${w} 0C${w} ${long * 0.4} ${end} ${long * 0.6} ${end} ${long}C${end} ${long + 46} ${-end} ${long + 46} ${-end} ${long}C${-end} ${long * 0.6} ${-w} ${long * 0.4} ${-w} 0Z`) + (long > 40 ? pen('#D96F6B', 7, `M0 14V${long * 0.8}`) : ''), 1, turn);

/** oneSide เว้นแก้มซ้ายไว้ให้หยดน้ำตา */
function cheeks(p, f, strong, oneSide) {
  const tipsy = p.quirk === 'tipsy';
  const rosy = (p.blush ?? 0.55) > 0.6;
  const [rx, ry] = [(strong ? 58 : 46) + (rosy ? 14 : 0), (strong ? 30 : 22) + (rosy ? 4 : 0)];
  const color = tipsy ? '#EC5F5C' : strong ? '#F27C80' : '#F4908A';
  const lines = strong === 'lines' || tipsy ? pen('#C9474B', 7, 'M-24 12L-14 -12M-2 12L8 -12M20 12L30 -12') : '';
  const cheek = at(...f.cheek, oval(0, 0, rx, ry, color, strong || rosy ? 0.85 : 0.5) + lines);
  return `<g clip-path="url(#c)">${both(oneSide ? '' : cheek, cheek)}</g>`;
}

/** หนึ่งสีหน้า = ชุดชิ้นส่วนเดียวกันทุกตัว ต่างกันแค่ที่ quirk (นิสัย) และที่ว่างรอบหัวของตัวนั้น */
export const MOODS = {
  happy: (p, f) => {
    const bored = p.quirk === 'deadpan';
    return {
      ears: p.dog ? [12, 12] : [0, 0],
      eye: brow(p, p.dog ? 'soft' : bored ? 'flat' : p.quirk === 'fighter' && 'fierce') + pen(p.eyeLine ?? INK, 20, bored ? 'M-80 16C-52 -28 52 -28 80 16' : 'M-80 34C-60 -58 60 -58 80 34'),
      cheeks: cheeks(p, f, true),
      mouth: MOUTHS.grin(p, f, bored ? 0.72 : 1) + (p.dog ? tongue(0, 52, 0, 78, 40) : ''),
      effects: p.spots.sparks.map(([x, y, s]) => at(x, y, sticker('#FFCE3A', SPARK, 5), s)).join(''),
    };
  },
  shocked: (p, f) => ({
    ears: p.dog ? [18, 18] : [10, 10],
    bristle: true,
    eye:
      brow(p, 'up') +
      shape('#fff', INK, 13, 'M0 -104C54 -104 92 -58 92 0C92 60 54 104 0 104C-54 104 -92 60 -92 0C-92 -58 -54 -104 0 -104Z') +
      oval(4, 4, 34, 36, p.iris[1]) + oval(4, 4, 15, 17, '#1C1614') + oval(-8, -10, 8, 9, '#fff'),
    cheeks: cheeks(p, f),
    mouth: MOUTHS.gasp(p, f),
    effects:
      p.spots.bangs.map(([x, y, s, turn]) => at(x, y, sticker('#F2504B', BANG, 0), s, turn)).join('') +
      p.spots.sweat.map(([x, y, s, turn]) => at(x, y, sticker('#9ED8F5', DROP) + oval(-12, 20, 7, 12, '#fff'), s, turn)).join(''),
  }),
  funny: (p, f) => {
    const tipsy = p.quirk === 'tipsy';
    // ตัวที่ตาปรืออยู่แล้วยังปรือตอนทำตลก
    const y = -105 + 210 * (p.lid ?? 0);
    const lid = p.lid ? shape(p.lidColor, INK, 13, `M-120 -140H120V${y + 14}C58 ${y - 8} -42 ${y - 8} -120 ${y + 20}Z`) : '';
    const silly = (x, half = lid) =>
      irisEye(p, ROUND_EYE, { x, y: 10, rx: p.dog ? 32 : 40, ry: p.dog ? 40 : 56, white: true }, oval(x - 16, -22, 15, 18, '#fff') + oval(x + 14, 32, 8, 8, '#fff') + half) + (p.dog ? pen(INK, 15, 'M-92 -10C-90 -72 -46 -110 6 -107C58 -103 92 -58 92 -6') : '');
    const open = brow(p, p.quirk === 'deadpan' ? 'flat' : p.quirk === 'fighter' ? 'fierce' : 'up') + (tipsy ? silly(40, '') : silly(14));
    return {
      ears: p.dog ? [-4, 16] : [12, -3],
      eye: tipsy ? brow(p, 'flat') + silly(40) : pen(p.eyeLine ?? INK, 20, 'M-66 -54L62 2L-70 54'),
      eyeRight: open,
      cheeks: cheeks(p, f, true),
      mouth: MOUTHS.grin(p, f, 0.9),
      // ลิ้นยาวเลยคาง ต้องอยู่บนเส้นขอบหน้า
      effects: at(...f.mouth, tongue(f.wide * 0.4, f.deep * 0.42, -22, p.dog ? 100 : 88, 36, 48)),
    };
  },
  love: (p, f) => ({
    ears: p.dog ? [8, 8] : [0, 0],
    eye: brow(p, p.dog ? 'soft' : p.quirk === 'deadpan' ? 'flat' : p.quirk === 'fighter' && 'fierce') + shape('#F2486B', p.eyeLine ?? INK, 13, HEART) + `<ellipse cx="-46" cy="-44" rx="20" ry="14" fill="#fff" transform="rotate(-38 -46 -44)"/>` + oval(-58, -10, 7, 8, '#fff'),
    cheeks: cheeks(p, f, 'lines'),
    mouth: p.quirk === 'deadpan' ? MOUTHS.curl(p, f, 0.8) : MOUTHS.grin(p, f, 0.74) + (p.dog ? tongue(0, 40, 0, 66, 34) : ''),
    effects: p.spots.hearts.map(([x, y, s, turn]) => at(x, y, sticker('#F2486B', HEART), s, turn)).join(''),
  }),
  sleepy: (p, f) => {
    const deep = p.quirk === 'sleepyhead';
    return {
      ears: p.dog ? [-3, -3] : [9, 9],
      eye: brow(p, p.dog ? 'soft' : p.quirk === 'fighter' && 'flat') + pen(p.eyeLine ?? INK, 19, 'M-84 14C-62 60 40 56 80 -2'),
      cheeks: cheeks(p, f),
      mouth: (p.dog ? tongue(0, 14, 0, 14, 17) : '') + MOUTHS.curl(p, f, 0.42),
      effects:
        p.spots.zeds.map(([x, y, s, turn]) => at(x, y, pen('#fff', 44, ZED) + pen('#5C6FD0', 20, ZED), s, turn)).join('') +
        (deep ? at(599, 684, `<circle r="60" fill="#fff"/><circle r="50" fill="#CFEBFA" stroke="#4E9CCB" stroke-width="9"/>` + pen('#fff', 10, 'M-26 -12C-22 -26 -12 -32 2 -32')) : ''),
    };
  },
  sad: (p, f) => ({
    ears: p.dog ? [-5, -5] : [17, 17],
    eye:
      brow(p, 'sad') +
      irisEye(p, SAD_EYE, { x: 6, y: 6, rx: 50, ry: 68 }, oval(-24, -20, 34, 36, '#fff') + oval(36, 42, 20, 20, '#fff') + oval(-34, 44, 10, 10, '#fff') + oval(0, 100, 84, 30, '#D3EFFD', 0.95)) +
      pen(p.eyeLine ?? INK, 14, 'M-94 12C-86 -36 -22 -96 44 -104'),
    cheeks: cheeks(p, f, false, !p.dog),
    mouth: MOUTHS.frown(p, f),
    tears: at(-16, 150, shape('#fff', '#fff', 20, DROP) + shape('#8FD3F5', '#2F7FB5', 9, DROP) + oval(-10, 20, 7, 12, '#fff'), 1.05),
  }),
};

// ที่ว่างรอบหัว [x, y, ขนาด, เอียง] แมวว่างสองข้าง หมาหูตกว่างที่มุมบน
const CAT_SPOTS = { bangs: [[454, 136, 1.1, -5], [570, 136, 1.1, 5]], sparks: [[918, 330, 1], [116, 420, 0.9]], sweat: [[912, 380, 0.95, 24], [122, 440, 0.7, -24]], hearts: [[914, 330, 0.62, 14], [112, 430, 0.44, -14]], zeds: [[914, 372, 1.2, -4], [936, 204, 1.45, 4]] };
const SPOTS = {
  peeppeep: { bangs: [[463, 93, 0.8, -5], [561, 93, 0.8, 5]], sparks: [[938, 92, 0.95], [88, 100, 0.9]], sweat: [[890, 560, 0.85, 20], [134, 580, 0.65, -20]], hearts: [[934, 92, 0.6, 14], [92, 112, 0.42, -14]], zeds: [[814, 98, 1.1, -4], [942, 88, 1.3, 4]] },
  coco: { bangs: [[463, 93, 0.8, -5], [561, 93, 0.8, 5]], sparks: [[934, 400, 1], [92, 460, 0.9]], sweat: [[902, 420, 0.95, 22], [122, 470, 0.7, -22]], hearts: [[930, 400, 0.62, 14], [96, 460, 0.44, -14]], zeds: [[908, 386, 1.2, -4], [940, 216, 1.36, 4]] },
};
// ขนกลางหัวชี้ตอนตกใจ
const BRISTLE = 'L408 292C426 284 440 270 448 252C452 270 460 282 474 288C490 280 504 268 510 252C516 270 526 282 542 288C558 280 572 270 580 252C584 272 598 286 616 292';

function dogHead(p, { ears, up, eyes, cheeks, mouth, effects }) {
  const ear = (turn) => `<g transform="rotate(${up ? 0 : turn} ${p.earPivot ?? '366 240'})">${up || p.ears}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>${p.defs}</defs>
<use href="#hd" fill="${p.base}"/><g clip-path="url(#c)">${p.coat}</g><use href="#hd" fill="none" stroke="${INK}" stroke-width="14"/>
${eyes}${cheeks}
${both(ear(ears[0]), ear(ears[1]))}
${mouth}${p.nose}${effects}</svg>
`;
}

/** เส้นปากสีครีมจมหายบนขนขาว ส่วนที่ทับขาวจึงวาดซ้ำด้วยเส้นเข้ม */
const onWhite = (white, mouth) => `<mask id="white">${fill('#fff', ...white)}</mask><g mask="url(#white)">${mouth}</g>`;

/** ไม่ส่ง mood = หน้าปกติ */
export function face(id, mood) {
  const cat = CATS[id];
  if (!mood) return cat ? catHead(cat, { ...neutralParts(cat), coat: catCoat(cat, neutralParts(cat).brow) }) : readFileSync(here(`../assets/pets/${id}.svg`), 'utf8');
  const p = { ...(cat ?? readDrawn(id)), spots: SPOTS[id] ?? CAT_SPOTS };
  const f = p.dog ? DOG_FRAME : CAT_FRAME;
  const m = MOODS[mood](p, f);
  const [x, y, s] = f.eye;
  const parts = {
    eyes: both(at(x, y, m.eye, s), at(x, y, m.eyeRight ?? m.eye, s)),
    cheeks: m.cheeks + (m.tears ? at(x, y, m.tears, s) : ''),
    mouth: at(...f.mouth, m.mouth) + (p.white ? onWhite(p.white, at(...f.mouth, MOODS[mood]({ ...p, mouthLine: INK }, f).mouth)) : ''),
    effects: m.effects ?? '',
  };
  if (p.dog) return dogHead(p, { ...parts, ears: m.ears, up: m.bristle && p.earsUp });
  let coat = p.coat ?? catCoat(p);
  // ลายเหนือตาสีเกือบเท่าคิ้ว วาดซ้อนกันแล้วอ่านคิ้วไม่ออก
  if (p.stripesHideBrow && ['shocked', 'funny', 'sad'].includes(mood)) coat = coat.replaceAll(BROW_STRIPES, '');
  // แต้มใต้ปากหลบไปข้างปากที่อ้ากับลิ้น ตอนหลับปากเล็กจึงอยู่ที่เดิมได้
  if (mood !== 'sleepy') coat = coat.replace(CHIN_SPOT, CHIN_SPOT_ASIDE);
  const head = m.bristle ? HEAD.replace('L408 292C474 270 550 270 616 292', BRISTLE) : HEAD;
  return catHead(p, { ...parts, head: bendPath(head, ...m.ears), coat: bend(coat, m.ears) });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  for (const id of Object.keys(CATS)) writeFileSync(here(`../assets/pets/${id}.svg`), face(id));
  // เงาหัวแมวสำหรับน้องที่ยังไม่มีภาพ
  writeFileSync(
    here('../assets/pets/not-ready.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path d="${HEAD}" fill="#D9D0CB" stroke="#B9ACA5" stroke-width="14" stroke-linejoin="round"/><path d="M420 470C420 380 604 380 604 476C604 548 512 540 512 620" fill="none" stroke="#fff" stroke-width="54" stroke-linecap="round"/><circle cx="512" cy="716" r="34" fill="#fff"/></svg>\n`,
  );
  // หน้าเปิดใช้สำเนา เพราะไฟล์ใน assets ถูกเปลี่ยนชื่อตอน build
  mkdirSync(here('../public/pets'), { recursive: true });
  for (const file of readdirSync(here('../assets/pets'))) if (file.endsWith('.svg') && file !== 'not-ready.svg') copyFileSync(here(`../assets/pets/${file}`), here(`../public/pets/${file}`));
  console.log('วาดแล้ว', Object.keys(CATS).join(' '));
}
