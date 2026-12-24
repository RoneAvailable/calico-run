// node scripts/draw-cat-faces.mjs  วาดหน้าแมวทุกตัวลง assets/pets จากโครงหน้าเดียวกัน ต่างกันที่ลาย สีตา และสีหน้า
// รถด่วน ปี๊ปปี๊ป และโกโก้วาดมือแยก แก้ที่ไฟล์ svg ตรง ๆ
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';

const HEAD =
  'M238 520C214 400 194 240 212 136C216 112 242 108 258 126L408 292C474 270 550 270 616 292L766 126C782 108 808 112 812 136C830 240 810 400 786 520C802 562 832 592 860 604C834 616 812 618 798 614C806 640 822 660 842 674C812 682 788 678 770 668C718 790 622 846 512 846C402 846 306 790 254 668C236 678 212 682 182 674C202 660 218 640 226 614C212 618 190 616 164 604C192 592 222 562 238 520Z';
const EYE = 'M274 548C268 470 316 430 368 434C420 438 452 486 448 552C444 616 410 644 366 644C318 644 280 612 274 548Z';
const FLIP = 'transform="matrix(-1 0 0 1 1024 0)"';
const INK = '#2B2422';

const fill = (color, ...paths) => paths.map((d) => `<path fill="${color}" d="${d}"/>`).join('');
const both = (inside) => `<g>${inside}</g><g ${FLIP}>${inside}</g>`;
const strokes = (color, width, d) => `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" d="${d}"/>`;

const MOUTH = {
  open: (line) =>
    `<path fill="#7E2A2A" d="M462 736C480 748 500 744 512 728C524 744 544 748 562 736C562 786 540 808 512 808C484 808 462 786 462 736Z"/><path fill="#F4908A" d="M480 786C490 772 534 772 544 786C536 802 526 808 512 808C498 808 488 802 480 786Z"/>` +
    strokes(line, 12, 'M438 722C452 752 498 754 512 722C526 754 572 752 586 722M512 722V700'),
  smile: (line) => strokes(line, 12, 'M430 716C446 756 500 758 512 724C524 758 578 756 594 716M512 724V700'),
  flat: (line) => strokes(line, 12, 'M454 740C474 746 502 742 512 726C522 742 550 746 570 740M512 726V700'),
};

/** lid คือสัดส่วนที่เปลือกตาปิดลงมา 0 ตาโต 0.4 ตาปรือ */
function draw({ base, chin, marks, inner = '#E7A79B', fluff = '#FFF4EE', iris, lash, lid = 0, lidColor, mouth = 'open', line = INK, blush = 0.55, nose = '#EE8A84', collar }) {
  const y = 434 + 210 * lid;
  const eye =
    `<g clip-path="url(#e)"><rect x="260" y="420" width="200" height="240" fill="url(#iris)"/><ellipse cx="370" cy="540" rx="48" ry="74" fill="#1C1614"/>` +
    `<path fill="${lash}" opacity=".5" d="M260 420H460V486C400 452 330 452 260 500Z"/><ellipse cx="366" cy="626" rx="46" ry="16" fill="#fff" opacity=".7"/>` +
    `<ellipse cx="338" cy="${500 + 60 * lid}" rx="28" ry="32" fill="#fff"/><circle cx="400" cy="586" r="14" fill="#fff"/>` +
    (lid ? `<path fill="${lidColor}" stroke="${line}" stroke-width="13" d="M240 400H480V${y + 14}C420 ${y - 8} 320 ${y - 8} 240 ${y + 20}Z"/>` : '') +
    `</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><path id="hd" d="${HEAD}"/><clipPath id="c"><use href="#hd"/></clipPath><clipPath id="e"><path d="${EYE}"/></clipPath><linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${iris[0]}"/><stop offset=".45" stop-color="${iris[1]}"/><stop offset="1" stop-color="${iris[2]}"/></linearGradient></defs>
${collar ? `<path fill="none" stroke="${INK}" stroke-width="66" stroke-linecap="round" d="M352 806C420 878 604 878 672 806"/><path fill="none" stroke="${collar}" stroke-width="40" stroke-linecap="round" d="M352 806C420 878 604 878 672 806"/>` : ''}
<use href="#hd" fill="${base}"/>
<g clip-path="url(#c)">${fill(chin, 'M236 700C330 800 420 820 512 820C604 820 700 800 790 690V860H236Z')}${marks}
${both(fill(inner, 'M250 184C252 172 262 170 270 180L352 282C312 302 284 332 266 372C250 312 244 244 250 184Z') + fill(fluff, 'M262 380C262 330 270 290 292 246C292 284 298 300 316 270C312 300 320 312 346 288C310 312 284 342 262 380Z'))}</g>
${both(eye)}
${both(`<ellipse cx="338" cy="722" rx="${46 + 20 * (blush > 0.6)}" ry="${22 + 6 * (blush > 0.6)}" fill="#F4908A" opacity="${blush}"/>`)}
${MOUTH[mouth](line)}<path fill="${nose}" stroke="${line}" stroke-width="7" stroke-linejoin="round" d="M482 672C486 660 538 660 542 672C544 688 524 702 512 704C500 702 480 688 482 672Z"/>
${both(strokes(line === INK ? INK : '#8B7A74', 9, 'M250 716C206 712 166 716 130 728M262 752C222 756 188 768 160 786'))}
<use href="#hd" fill="none" stroke="${INK}" stroke-width="14" stroke-linejoin="round"/>${collar ? `<circle cx="512" cy="896" r="32" fill="#FFD75E" stroke="${INK}" stroke-width="11"/><path d="M486 896H538M512 902V914" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>` : ''}</svg>
`;
}

const EAR = 'M140 60H420L404 300C340 320 290 380 262 450L140 520Z';
const M_STRIPES = 'M452 300C456 340 462 372 470 398M512 292V392M572 300C568 340 562 372 554 398';
const BROW_STRIPES = 'M330 356C350 372 368 384 390 392M300 396C320 406 336 412 352 414';
const CHEEK_STRIPES = 'M232 566C252 574 268 584 280 598M236 622C256 626 274 634 290 646';

const BLAZE = 'M512 420C500 490 486 560 448 606C392 640 346 692 354 772C368 836 446 872 512 872C578 872 656 836 670 772C678 692 632 640 576 606C538 560 524 490 512 420Z';

const CATS = {
  // ขาวครีม หูส้มอ่อน ตาฟ้า หน้าเบื่อโลก
  snow: {
    base: '#FFFAF0', chin: '#F6EBDD', iris: ['#2F5E9E', '#5E9BD6', '#BFE3FA'], lash: '#1F3F70', lid: 0.36, lidColor: '#FBE9CF', mouth: 'flat', inner: '#F0B7A4',
    marks: both(fill('#F3CB9A', EAR)) + fill('#FBE3C4', 'M462 470C474 540 470 610 446 662H578C554 610 550 540 562 470C548 500 476 500 462 470Z') + strokes('#EBC08A', 13, M_STRIPES) + both(strokes('#F0CD9F', 11, BROW_STRIPES)),
  },
  // ดำทั้งตัว คางขาว ตาเขียวเหลือง
  blackbean: {
    base: '#3A322F', chin: '#3A322F', iris: ['#6E8A1E', '#B9CF3C', '#F0F6A0'], lash: '#3E4F10', line: '#120D0B', mouth: 'smile', inner: '#8F6E69', fluff: '#6B5A55', blush: 0.35, nose: '#7A5A55',
    marks: fill('#FFFFFF', 'M440 860C446 806 474 778 512 778C550 778 578 806 584 860Z') + both(strokes('#5E504B', 10, 'M262 470C256 440 254 410 256 384M420 396C424 380 424 366 420 350M470 340C474 326 474 316 472 304')),
  },
  // ขาว ครอบส้มสองข้าง มีแถบขาวแหลมกลางหน้าผาก
  chokpok: {
    base: '#FFFFFF', chin: '#F3E7DF', iris: ['#A8641C', '#E2A23A', '#FBE6A0'], lash: '#6E3D0C', mouth: 'smile',
    marks: both(fill('#E2A05A', 'M140 60H500C500 180 508 260 506 300C496 370 486 420 470 470C468 540 452 600 420 632C370 670 300 650 262 610L140 560Z') + strokes('#C67F38', 13, 'M440 300C446 340 446 372 438 402M388 312C396 340 396 362 388 384') + strokes('#C67F38', 11, 'M296 396C316 408 332 414 350 414')),
  },
  // ขาว แต้มส้มเข้มไม่เท่ากัน แก้มแดงสมชื่อ
  soju: {
    base: '#FFFFFF', chin: '#F3E7DF', iris: ['#8A5A1E', '#CF9A3E', '#F8DFA0'], lash: '#5A3408', lid: 0.3, lidColor: '#D9823C', mouth: 'open', blush: 0.85,
    marks:
      fill('#D9823C', 'M140 60H430C440 200 470 260 478 320C470 380 484 430 470 500C462 580 430 640 370 660C310 672 270 640 240 600L140 600Z', 'M900 60H600C590 170 560 250 552 330C572 400 566 440 584 500C596 560 640 590 690 588C740 584 770 552 800 520L900 500Z') +
      strokes('#B9642A', 12, 'M420 306C428 340 430 366 424 392M612 306C602 340 600 366 606 392'),
  },
  // หมวกส้มเต็มหัว แก้มขาวป่อง หน้านักสู้
  sumo: {
    base: '#FFFFFF', chin: '#F3E7DF', iris: ['#A05A12', '#DE8F2A', '#FBDC8A'], lash: '#6B3806', mouth: 'open',
    marks:
      fill('#E08A3E', 'M140 60H884V520C840 560 800 590 760 604C730 636 690 652 650 646C600 640 574 600 562 540C552 500 536 470 512 452C488 470 472 500 462 540C450 600 424 640 374 646C334 652 294 636 264 604C224 590 184 560 140 520Z') +
      strokes('#C06C26', 14, M_STRIPES) + both(strokes(INK, 15, 'M306 404C344 396 384 402 424 424')),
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
  // เทาน้ำตาลลายเสือ ปากขาว ชอบนอน
  pongpaeng: {
    base: '#A3927E', chin: '#FFFFFF', iris: ['#6E7F3A', '#A9B865', '#EAF0BE'], lash: '#3F4218', lid: 0.42, lidColor: '#94836F', mouth: 'smile',
    marks: fill('#FFFFFF', BLAZE) + strokes('#4F443A', 17, `${M_STRIPES}M412 300C420 326 424 346 426 366M612 300C604 326 600 346 598 366`) + both(strokes('#4F443A', 14, `${BROW_STRIPES}${CHEEK_STRIPES}`)),
  },
  // ขาวหูส้ม แก้มชมพูสมชื่อ ปลอกคอเขียวน้ำทะเล
  chompoo: {
    base: '#FFFDF8', chin: '#F6EBE4', iris: ['#2C7F95', '#57B7C8', '#C9F1F3'], lash: '#174F5E', mouth: 'open', inner: '#F4B3B3', blush: 0.8, nose: '#F2869B', collar: '#38B7A8',
    marks: both(fill('#F0B27A', EAR)) + fill('#F6CDA0', 'M470 270C466 316 482 352 512 368C542 352 558 316 554 270Z'),
  },
  // ขาวแต้มดำส้มบนหัว ปลอกคอม่วงมีกระดิ่ง
  kathi: {
    base: '#FFFFFF', chin: '#F3E9E4', iris: ['#A8741C', '#DDAA3C', '#FBEBAE'], lash: '#6E4A0C', mouth: 'smile', collar: '#9A78D3',
    marks:
      fill(INK, 'M900 60H640C612 190 596 260 604 330C640 372 668 350 700 392C730 420 752 400 790 430L900 420Z') +
      fill('#E9A45A', 'M140 60H398C420 200 436 270 420 336C392 380 356 352 326 396C296 424 268 404 236 440L140 440Z', 'M610 262C596 300 598 330 620 352C642 330 640 296 660 280Z') +
      fill(INK, 'M396 262C424 288 438 318 420 344C394 352 372 330 352 338C350 306 368 282 396 262Z'),
  },
};

for (const [id, look] of Object.entries(CATS)) writeFileSync(new URL(`../assets/pets/${id}.svg`, import.meta.url), draw(look));
// เงาหัวแมวสำหรับน้องที่ยังไม่มีภาพ
writeFileSync(
  new URL('../assets/pets/not-ready.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path d="${HEAD}" fill="#D9D0CB" stroke="#B9ACA5" stroke-width="14" stroke-linejoin="round"/><path d="M420 470C420 380 604 380 604 476C604 548 512 540 512 620" fill="none" stroke="#fff" stroke-width="54" stroke-linecap="round"/><circle cx="512" cy="716" r="34" fill="#fff"/></svg>\n`,
);
// หน้าเปิดใช้สำเนา เพราะไฟล์ใน assets ถูกเปลี่ยนชื่อตอน build
const here = (path) => new URL(path, import.meta.url);
mkdirSync(here('../public/pets'), { recursive: true });
for (const file of readdirSync(here('../assets/pets'))) if (file.endsWith('.svg') && file !== 'not-ready.svg') copyFileSync(here(`../assets/pets/${file}`), here(`../public/pets/${file}`));
console.log('วาดแล้ว', Object.keys(CATS).join(' '));
