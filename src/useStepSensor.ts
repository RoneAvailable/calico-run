import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { log } from './log';
import { stepCounter, type Beat } from './steps';

const SILENT_MS = 5000; // ยังไม่ตอบคำขอ หรืออนุญาตแล้วแต่ไม่มีค่ามาเลย

/** blocked: ไม่อนุญาต · missing: เครื่องไม่มีหรือยังไม่ส่งค่ามา ถ้ามาทีหลังจะกลับเป็น on เอง */
export type StepSensor = 'off' | 'on' | 'blocked' | 'missing';

/** นับก้าวจากเซ็นเซอร์แรงสั่น start ต้องถูกเรียกตรง ๆ ตอนแตะปุ่ม ไม่งั้น iPhone ไม่ยอมถามขออนุญาต */
export function useStepSensor(onBeat: (beat: Beat) => void) {
  const [state, setState] = useState<StepSensor>('off');
  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);

  function start() {
    stop.current();
    let closed = false;
    const report = (next: Exclude<StepSensor, 'off'>) => {
      if (closed) return;
      if (next === 'on') log('เซ็นเซอร์นับก้าวพร้อม');
      else log('นับก้าวไม่ได้', next === 'blocked' ? 'ไม่ได้รับอนุญาต' : 'ไม่มีค่าจากเซ็นเซอร์');
      setState(next);
    };
    // shortcut: บนแอป iOS จริงนับก้าวไม่ได้ เป็นนาฬิกาอย่างเดียว ต้องลง expo-sensors เมื่อออกแอป iOS
    if (Platform.OS !== 'web' || typeof DeviceMotionEvent === 'undefined') {
      report('missing');
      return;
    }
    const add = stepCounter();
    let heard = false;
    const receive = ({ accelerationIncludingGravity: force, timeStamp }: DeviceMotionEvent) => {
      // คอมที่ไม่มีเซ็นเซอร์ส่งค่าว่างมาครั้งเดียว
      if (typeof force?.x !== 'number' || typeof force.y !== 'number' || typeof force.z !== 'number') return;
      if (!heard) {
        heard = true;
        clearTimeout(wait);
        report('on');
      }
      const beat = add(timeStamp, force.x, force.y, force.z);
      if (beat) onBeat(beat);
    };
    const wait = setTimeout(() => report('missing'), SILENT_MS);
    stop.current = () => {
      closed = true;
      clearTimeout(wait);
      window.removeEventListener('devicemotion', receive);
    };
    const listen = () => {
      if (!closed) window.addEventListener('devicemotion', receive);
    };
    const refuse = () => {
      clearTimeout(wait);
      report('blocked');
    };
    const { requestPermission } = DeviceMotionEvent as { requestPermission?(): Promise<string> };
    if (requestPermission) requestPermission.call(DeviceMotionEvent).then((answer) => (answer === 'granted' ? listen() : refuse()), refuse);
    else listen();
  }

  return { state, start, stop: () => stop.current() };
}
