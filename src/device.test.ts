import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readDevice } from './device.ts';

const read = (agent: string, fingers = 5, home = false) => {
  const { system, chrome, version } = readDevice(agent, fingers, home);
  return [system, chrome, version];
};

test('แยก Safari กับ Chrome บน iPhone และ Chrome บน Android', () => {
  assert.deepEqual(read('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'), ['ios', false, '18.7']);
  assert.deepEqual(read('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1'), ['ios', true, '18.7']);
  assert.deepEqual(read('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'), ['android', true, '10']);
});

test('iPad ที่บอกว่าเป็น Mac คือ iOS แต่ Mac จริงไม่ใช่', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15';
  assert.deepEqual(read(mac, 5), ['ios', false, '']);
  assert.deepEqual(read(mac, 0), ['other', false, '']);
});
