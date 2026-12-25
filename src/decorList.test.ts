import assert from 'node:assert/strict';
import { test } from 'node:test';
import { letters } from './cardDetails.ts';
import {
  BUBBLE_SIZE,
  BUBBLES,
  bubbleTextSize,
  cleanWords,
  DECOR_GROUPS,
  DECOR_IDS,
  DECOR_SIZE,
  decorPalette,
  decorGroups,
  nextBubble,
  SAYINGS,
  DECORS,
  decorSize,
  INK,
  isBubble,
  isDecor,
  MAX_WORDS,
  PHRASES,
  ribbonTextSize,
  SAFE_BOXES,
} from './decorList.ts';

test('หมวดเทศกาลขึ้นก่อนเฉพาะ 1 ธ.ค. ถึง 7 ม.ค. และคำพูดวนครบหกทรง', () => {
  for (const [month, day, first] of [[10, 30, 0], [11, 1, 1], [0, 7, 1], [0, 8, 0]]) {
    const groups = decorGroups(new Date(2026, month, day).getTime());
    assert.deepEqual(groups, first ? ['เทศกาล', 'คำพูด', ...DECOR_GROUPS.slice(2)] : DECOR_GROUPS);
  }
  assert.deepEqual(SAYINGS.map((p) => p.words), PHRASES);
  assert.deepEqual(SAYINGS.slice(0, 6).map((p) => p.decor), BUBBLES);
  SAYINGS.slice(1).forEach((p, i) => assert.equal(p.decor, nextBubble(SAYINGS[i].decor)));
});

test('กลุ่ม เรียงลำดับ และรายการสติกเกอร์ตรงตามคำตัดสิน', () => {
  assert.deepEqual(DECOR_GROUPS, ['คำพูด', 'เทศกาล', 'ของนักวิ่ง', 'ฟ้าวันนี้', 'รถไฟกับแมว']);
  assert.equal(new Set(DECOR_IDS).size, 34);
  assert.equal(DECORS.length, 34);
  assert.deepEqual(DECORS.filter((d) => d.group === 'เทศกาล').map((d) => d.id), [
    'xmas-tree',
    'gift-box',
    'santa-hat-sticker',
    'reindeer-antlers',
    'snowman-cat',
    'candy-cane',
    'fireworks',
    'party-popper',
    'party-hat-sticker',
    'sparkler',
  ]);
  const trainGroup = DECORS.filter((d) => d.group === 'รถไฟกับแมว');
  assert.equal(trainGroup[0].id, 'little-train', 'รถไฟอยู่หน้าสุดของกลุ่มรถไฟกับแมว');
  for (const dropped of ['sweat-towel', 'wind-swirl', 'cat-tail', 'paw-stamp', 'heart-route']) {
    assert.equal(isDecor(dropped), false, dropped);
  }
  for (const id of ['water-bottle', 'sport-watch', 'running-cap', 'cheer-tired', 'railway-crossing', 'medal', 'iced-coffee', 'finish-ribbon']) {
    assert.equal(isDecor(id), true, id);
  }
  assert.equal(PHRASES.length, 16);
  assert.deepEqual(PHRASES, [
    'สู้ ๆ นะ!',
    'ทำได้แล้ว!',
    'ช้า ๆ ก็ถึง',
    'กินไรดี',
    'เหนื่อยยย',
    'พรุ่งนี้มาอีก',
    'เก่งมากเรา',
    'วันนี้ก็รอด',
    'ออกมาก็ชนะแล้ว',
    'ขาสั่นแล้วจ้า',
    'หิวแล้วอะ',
    'ไปต่อไม่รอแล้วนะ',
    'เมอร์รี่คริสต์มาส',
    'สวัสดีปีใหม่',
    'วิ่งข้ามปี',
    'ปีหน้าวิ่งด้วยกันอีกนะ',
  ]);
  for (const id of BUBBLES) {
    assert.equal(isBubble(id), true);
    assert.equal(decorSize(id), BUBBLE_SIZE);
  }
  assert.equal(decorSize('running-shoe'), DECOR_SIZE);
  assert.equal(decorSize('finish-ribbon'), DECOR_SIZE);
});

test('patch2 เท่ากับสีหมึกแล้วเปลี่ยนเป็น pad', () => {
  const rotduan = decorPalette({ main: '#E97F2E', patch: ['#E97F2E', INK], pad: '#F4B8AE', eye: '#FFD75E' });
  assert.equal(rotduan.patch2, '#F4B8AE');
  const lower = decorPalette({ main: '#B79BE0', patch: ['#E9A45A', INK.toLowerCase()], pad: '#DDCDF3', eye: '#FBDC8A' });
  assert.equal(lower.patch2, '#DDCDF3');
  const snow = decorPalette({ main: '#9CCBF0', patch: ['#F3CB9A', '#5E9BD6'], pad: '#CFE4F5', eye: '#FBE3C4' });
  assert.equal(snow.patch2, '#5E9BD6');
});

test('ตัดช่องว่างและจำกัดคำพูดไม่เกิน 24 ตัวฐานโดยไม่ตัดสระบนล่างทิ้ง', () => {
  assert.equal(cleanWords('   สู้ ๆ นะ!   '), 'สู้ ๆ นะ!');
  assert.equal(cleanWords('สู้   ๆ\nนะ!'), 'สู้ ๆ นะ!');
  assert.equal(cleanWords('   '), '');
  const repeated = 'กู้'.repeat(30); // แต่ละตัวมีสระอูและไม้โทซ้อนบนพยัญชนะ
  const trimmed = cleanWords(repeated);
  assert.equal(letters(trimmed), MAX_WORDS);
  assert.equal(trimmed, 'กู้'.repeat(MAX_WORDS), 'สระและวรรณยุกต์ของตัวที่ 24 ต้องยังอยู่ครบ');
});

test('ทุกวลีและข้อความยาว 24 ตัวพอดีในกรอบปลอดภัยของบอลลูนทุกทรง', () => {
  const samples = [...PHRASES, 'พ'.repeat(24), 'กู้'.repeat(24)];
  for (const id of BUBBLES) {
    const box = SAFE_BOXES[id];
    for (const phrase of samples) {
      const fs = bubbleTextSize(phrase, box);
      const n = letters(phrase);
      assert.ok(n <= MAX_WORDS, phrase);
      assert.ok(fs >= 11 && fs <= 30, `${id} "${phrase}" -> ${fs}`);
      if (n > 8) assert.ok(fs <= 22, `${id} "${phrase}" เกิน 8 ตัวต้องไม่เกิน 22 ได้ ${fs}`);
      // เทียบกับความกว้าง 2 บรรทัดโดยประมาณ และความสูงรวมสระบนล่าง
      const lines = n * 0.62 * fs <= box.width * 0.94 ? 1 : 2;
      const lineWidth = (n / lines) * 0.6 * fs;
      assert.ok(lineWidth <= box.width, `${id} "${phrase}" กว้างเกิน ${lineWidth.toFixed(1)} > ${box.width} (fs=${fs})`);
      assert.ok(lines * 1.3 * fs <= box.height + 2, `${id} "${phrase}" สูงเกิน ${(lines * 1.3 * fs).toFixed(1)} > ${box.height} (fs=${fs})`);
    }
  }
});

test('ตัวเลขบนริบบิ้นพอดีกรอบปลอดภัยทั้งระยะสั้นและยาว', () => {
  const box = SAFE_BOXES['finish-ribbon'];
  for (const km of ['0.40', '5.23', '42.20', '123.45', '1234.56']) {
    const fs = ribbonTextSize(km);
    const estWidth = (km.length * 0.48 + 1.5) * fs;
    assert.ok(estWidth <= box.width, `${km} กว้างเกิน ${estWidth.toFixed(1)} > ${box.width}`);
    assert.ok(fs * 1.1 <= box.height, `${km} สูงเกิน ${(fs * 1.1).toFixed(1)} > ${box.height}`);
  }
});
