import { activateKeepAwakeAsync, addListener, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { memo, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './back';
import { Button } from './Button';
import { Chip } from './Chips';
import { device, forDevice, LOCATION_SETTING } from './device';
import { DistanceQuestion } from './DistanceQuestion';
import { Header } from './Header';
import { Icon } from './Icon';
import { COLUMN, useLayout } from './layout';
import { log } from './log';
import { MoodSpot } from './MoodFace';
import { Pocket } from './Pocket';
import { Patch } from './Patches';
import { loadTreadmill, loadVoice, saveDraft, saveTreadmill, saveVoice, type Draft, type Treadmill } from './store';
import { faceIn, mood, pet, sound, withoutFace } from './pets';
import { isWalk, learnStride, strideAt } from './steps';
import type { Face } from './stickers';
import { barlow, color, font, space, thai } from './theme';
import {
  addFix,
  formatKm,
  formatPace,
  formatTime,
  LOST_AFTER_MS,
  missingMeters,
  pace,
  pauseTrack,
  recentPace,
  resumeTrack,
  startTrack,
  type Fix,
  type Run,
} from './track';
import { useStepSensor } from './useStepSensor';
import { canChime, chime, chimeOnTap, closeVoice } from './voice';

// resumedAt เป็น null ตอนพัก
type Gap = { meters: number; ms: number; until?: number; filled?: true };
type Session = Draft & { resumedAt: number | null; gap?: Gap };

const SIDE = 264; // ช่องข้อความกับปุ่ม ตอนวางจอแนวนอน
const UNIT = thai.heading.lineHeight; // บรรทัดคำว่ากิโลเมตร
const MINUTE = 60_000;
const WHERE = forDevice(LOCATION_SETTING);
// Chrome บน Android ไม่ถาม อนุญาตไว้ให้เอง ยกเว้นเคยปิดไว้ในการตั้งค่าเว็บไซต์
const SENSOR_HELP = forDevice({
  ios: 'ปิดแอปแล้วเปิดใหม่',
  android: 'เปิดเซ็นเซอร์ที่ไอคอนหน้าที่อยู่เว็บ แล้วเปิดแอปใหม่',
  androidHome: 'เปิดเซ็นเซอร์ที่การตั้งค่าเว็บไซต์ของ Chrome แล้วเปิดแอปใหม่',
});

const IOS = device.system === 'ios';

const elapsed = (s: Session, now: number) =>
  s.activeMs + (s.resumedAt === null ? 0 : Math.max(0, now - s.resumedAt));

function counted(s: Session, track: Draft['track']): Session {
  const ms = track.seenAt - s.track.seenAt;
  if (ms <= LOST_AFTER_MS) return { ...s, track };
  const meters = missingMeters(s.track, elapsed(s, s.track.seenAt), track, !!s.indoor);
  return { ...s, track, gap: meters ? { meters, ms } : undefined };
}

function keepDraft(s: Session) {
  const { startedAt, track, indoor, steps, walked } = s;
  return saveDraft({ startedAt, activeMs: elapsed(s, Date.now()), track, indoor, steps, walked });
}

export function RunScreen({
  draft,
  onFinish,
  onExit,
}: {
  draft: Draft | null;
  onFinish(run: Run): Promise<void>;
  onExit(): void;
}) {
  const { width, height, wide, short } = useLayout();
  const [heroRoom, setHeroRoom] = useState(Infinity);
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<Session | null>(draft && { ...draft, resumedAt: null });
  const [treadmill, setTreadmill] = useState<Treadmill | null>(null);
  const [chosen, setChosen] = useState(false); // แตะเลือกที่วิ่งเองแล้ว ไม่ใช่ค่าที่จำมาจากครั้งก่อน
  // undefined คือยังอ่านไม่เสร็จว่าครั้งก่อนเลือกอะไร ห้ามถามตำแหน่งก่อนรู้
  const indoor = session ? session.indoor === true : treadmill?.indoor;
  const outdoor = indoor === false;
  const [permission, askPermission] = Location.useForegroundPermissions({ get: outdoor, request: outdoor });
  // เพิ่มค่านี้เพื่อเปิด GPS และขอไม่ให้จอดับใหม่ทั้งคู่
  const [watchRound, setWatchRound] = useState(0);
  // Safari เลิกล็อกจอทุกครั้งที่สลับแอป และไม่ขอคืนให้ จึงเปลี่ยน tag เพื่อขอใหม่
  const [maySleep, setMaySleep] = useState(false);
  useEffect(() => {
    const tag = `run${watchRound}`;
    let closed = false;
    let release: ReturnType<typeof addListener> | undefined;
    const stop = () => deactivateKeepAwake(tag).catch(() => {});
    activateKeepAwakeAsync(tag).then(() => {
      if (closed) return stop();
      setMaySleep(false);
      if (Platform.OS === 'web') release = addListener(tag, () => setMaySleep(true));
    }).catch(() => {
      if (!closed) setMaySleep(true);
    });
    return () => {
      closed = true;
      release?.remove();
      stop();
    };
  }, [watchRound]);
  // Safari จำการปฏิเสธไว้จนกว่าจะโหลดหน้าใหม่ ทั้งที่ permission อาจบอกว่าอนุญาตแล้ว
  const [blocked, setBlocked] = useState(false);
  const [gps, setGps] = useState<{ accuracy: number | null; usable: boolean } | null>(null);
  const [now, setNow] = useState(Date.now);
  const [notice, setNotice] = useState<'empty' | 'discard' | 'distance' | 'done' | null>(null);
  const [pocket, setPocket] = useState(false);
  // ปุ่มกลับของเครื่องระหว่างรอบ อยู่หน้านี้ต่อแล้วบอกว่าจบยังไง
  const [staying, setStaying] = useState(false);
  useBack(() => {
    if (pocket) setPocket(false);
    else if (!session) onExit();
    else if (notice === 'distance' || notice === 'discard') setNotice(null);
    else if (notice !== 'done') setStaying(true);
    // shortcut: กดกลับสิบครั้งติดโดยไม่แตะจอเลย ครั้งถัดไปออกจากแอป รอบยังอยู่ในเครื่อง เพิ่มเลขนี้ถ้ามีคนเจอจริง
  }, session ? 10 : 1);
  useEffect(() => {
    if (!staying) return;
    const timer = setTimeout(() => setStaying(false), 8000);
    return () => clearTimeout(timer);
  }, [staying]);
  const [unkept, setUnkept] = useState(false); // ร่างครั้งล่าสุดลงเครื่องไม่ได้
  const [cadence, setCadence] = useState(0);
  const [voice, setVoice] = useState<boolean | null>(null); // null คือยังอ่านไม่เสร็จว่าเคยเลือกอะไร
  const [voiceNote, setVoiceNote] = useState('');
  const sensor = useStepSensor((beat) => {
    const t = Date.now();
    const meters = beat.steps * strideAt(beat.cadence, treadmill ?? {});
    setCadence(beat.cadence);
    setSession((s) => {
      if (!s || s.resumedAt === null) return s;
      const track = pauseTrack(s.track, t); // เงียบไปนานแค่ไหนก่อนก้าวนี้
      const walked = (s.walked ?? 0) + (isWalk(beat.cadence) ? beat.steps : 0);
      return counted({ ...s, steps: (s.steps ?? 0) + beat.steps, walked }, { ...track, distance: track.distance + meters, seenAt: t });
    });
  });

  const granted = permission?.status === Location.PermissionStatus.GRANTED;
  const denied = outdoor && (blocked || permission?.status === Location.PermissionStatus.DENIED);
  const running = session !== null && session.resumedAt !== null;

  const attention = !running || denied || unkept;
  if (pocket && attention) setPocket(false);
  useEffect(() => {
    if (!pocket) return;
    log('พักจอ');
    return () => log('เปิดจอ');
  }, [pocket]);

  useEffect(() => {
    loadTreadmill().then(setTreadmill, () => setTreadmill({ indoor: false }));
  }, []);

  useEffect(() => {
    if (!canChime) return;
    loadVoice().catch(() => null).then((saved) => setVoice((old) => old ?? saved ?? !IOS));
    return closeVoice;
  }, []);

  useEffect(() => {
    if (!voiceNote) return;
    const hide = setTimeout(() => setVoiceNote(''), 10_000);
    return () => clearTimeout(hide);
  }, [voiceNote]);

  useEffect(() => {
    if (denied) log('ไม่ได้รับอนุญาตตำแหน่ง');
  }, [denied]);

  useEffect(() => {
    if (unkept) log('เก็บร่างระหว่างวิ่งไม่ได้');
  }, [unkept]);

  // null คือไม่ได้กำลังวิ่ง จดเฉพาะตอนสถานะเปลี่ยน
  const silent = session && running ? now - session.track.seenAt > LOST_AFTER_MS : null;
  const gap = session?.gap;
  useEffect(() => {
    if (!gap || gap.until || pocket) return;
    const until = Date.now() + MINUTE;
    setSession((s) => s?.gap === gap ? { ...s, gap: { ...gap, until } } : s);
  }, [gap, pocket]);

  function fillGap() {
    const t = Date.now();
    if (!gap?.until || gap.filled || t >= gap.until) return;
    setSession((s) => s?.gap === gap ? {
      ...s, gap: { ...gap, filled: true, until: t + 5000 },
      track: { ...s.track, distance: s.track.distance + gap.meters },
    } : s);
    log('เติมระยะช่วงที่หาย', `${Math.round(gap.meters)} ม. · ${Math.round(gap.ms / 1000)} วินาที`);
  }
  const wasSilent = useRef(false);
  useEffect(() => {
    if (silent === true && !wasSilent.current) log(indoor ? 'ไม่ได้ยินก้าว' : 'สัญญาณ GPS หาย');
    if (silent === false && wasSilent.current) log(indoor ? 'ได้ยินก้าวอีกครั้ง' : 'สัญญาณ GPS กลับมา');
    wasSilent.current = silent === true;
  }, [silent, indoor]);

  useEffect(() => {
    // ผู้ใช้อาจเพิ่งกลับมาจากการเปิดสิทธิ์ในการตั้งค่า
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (outdoor) askPermission();
      setNow(Date.now()); // ตอนพักนาฬิกาหยุด กลับมาอีกทีอาจข้ามวันแล้ว
      setWatchRound((n) => n + 1);
    });
    return () => sub.remove();
  }, [askPermission, outdoor]);

  useEffect(() => {
    if (!granted || !outdoor) return;
    let closed = false;
    let watch: Location.LocationSubscription | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    // iOS เลิกส่งตำแหน่งถาวรหลังแจ้ง error ถ้าไม่เปิดใหม่ ระยะจะหยุดนิ่งทั้งที่ยังวิ่งอยู่
    const reopen = () => {
      if (!closed) retry = setTimeout(() => setWatchRound((n) => n + 1), 3000);
    };
    const receive = ({ coords, timestamp }: Location.LocationObject | GeolocationPosition) => {
      const fix: Fix = {
        lat: coords.latitude,
        lng: coords.longitude,
        t: timestamp,
        accuracy: coords.accuracy,
        speed: coords.speed,
      };
      // ถาม addFix เอง คำว่าพร้อมจะได้ตรงกับเกณฑ์นับระยะจริง และตัดตำแหน่งเก่าเกิน 10 วินาทีทิ้ง
      const usable = addFix(startTrack(Date.now() - 10_000), fix).points.length > 0;
      setGps({ accuracy: fix.accuracy, usable });
      setSession((s) => (s && s.resumedAt !== null ? counted(s, addFix(s.track, fix)) : s));
    };
    if (Platform.OS === 'web') {
      // expo-location บนเว็บไม่ส่ง enableHighAccuracy ให้ Safari จึงได้แค่ตำแหน่งคร่าว ๆ
      const id = navigator.geolocation.watchPosition(
        receive,
        (error) => (error.code === error.PERMISSION_DENIED ? setBlocked(true) : reopen()),
        { enableHighAccuracy: true, maximumAge: 0 },
      );
      return () => {
        closed = true;
        clearTimeout(retry);
        navigator.geolocation.clearWatch(id);
      };
    }
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000 },
      receive,
      reopen,
    ).then((w) => {
      if (closed) w.remove();
      else watch = w;
    }, reopen);
    return () => {
      closed = true;
      clearTimeout(retry);
      watch?.remove();
    };
  }, [granted, outdoor, watchRound]);

  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  });

  useEffect(() => {
    const keep = () => {
      // เก็บร่างไม่ได้ก็ยังวิ่งต่อได้ รอบถัดไปลองใหม่เอง และตอนจบยังบันทึกจากในหน้านี้
      if (latest.current) keepDraft(latest.current).then(() => setUnkept(false), () => setUnkept(true));
    };
    keep(); // running เปลี่ยนตอนเริ่ม พัก และวิ่งต่อ
    if (!running) return;
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const saver = setInterval(keep, 15_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') keep();
    });
    return () => {
      clearInterval(clock);
      clearInterval(saver);
      sub.remove();
    };
  }, [running]);

  function choose(next: boolean) {
    const choice = { ...treadmill, indoor: next };
    setChosen(true);
    setTreadmill(choice);
    setGps(null);
    saveTreadmill(choice).catch(() => {}); // จำไม่ได้ก็แค่ต้องเลือกใหม่รอบหน้า
  }

  function go() {
    const t = Date.now();
    log(session ? 'วิ่งต่อ' : 'เริ่มวิ่ง', indoor ? 'ลู่วิ่ง' : '');
    if (indoor) sensor.start();
    if (voice) chimeOnTap();
    setCadence(0);
    setNow(t);
    setNotice(null);
    setStaying(false);
    // ถ้าพักนาน iOS อาจหยุดส่งตำแหน่งไปเอง จึงเปิดใหม่ทุกครั้งที่ออกวิ่ง
    setWatchRound((n) => n + 1);
    setSession((s) =>
      s
        ? { ...s, resumedAt: t, track: resumeTrack(s.track, t) }
        : { startedAt: t, activeMs: 0, resumedAt: t, track: startTrack(t), ...(indoor && { indoor, steps: 0 }) },
    );
  }

  function switchVoice() {
    const on = !voice;
    log(on ? 'เปิดเสียงบอกกิโล' : 'ปิดเสียงบอกกิโล');
    if (on) chimeOnTap();
    else closeVoice();
    setVoice(on);
    setVoiceNote(
      on
        ? `${pet.name}จะติ๊งต่องทุกกิโลนะ${sound}\n${IOS ? 'ตอนเสียงดัง เพลงจากแอปอื่นอาจหยุด' : 'ตามด้วยเสียงสั้นเท่าจำนวนกิโล'}`
        : `เงียบแล้ว ${pet.name}จะไม่บอกกิโล`,
    );
    saveVoice(on).catch(() => {}); // จำไม่ได้ก็แค่ต้องแตะใหม่รอบหน้า
  }

  function pause() {
    const t = Date.now();
    log('พัก');
    setStaying(false);
    sensor.stop();
    setSession((s) => s && { ...s, gap: undefined, activeMs: elapsed(s, t), resumedAt: null, track: pauseTrack(s.track, t) });
  }

  function finish() {
    if (!session) return;
    if (session.indoor) {
      setNotice('distance');
      return;
    }
    const { startedAt, activeMs, track } = session;
    if (track.distance === 0) {
      setNotice('empty');
      return;
    }
    const { distance, lostMs, points } = track;
    setNotice('done');
    // ยังอยู่หน้านี้แปลว่าเก็บไม่ลง ปุ่มต้องกลับมาให้กดจบใหม่
    onFinish({ id: String(startedAt), startedAt, distance, activeMs, lostMs, points }).then(() => setNotice(null));
  }

  function finishIndoor(meters: number) {
    if (!session) return;
    const { startedAt, activeMs, track } = session;
    const { distance, lostMs } = track;
    const steps = Math.round(session.steps ?? 0);
    const walked = Math.round(session.walked ?? 0);
    // คนทำแอปใช้เทียบว่ากะระยะตรงลู่แค่ไหน เห็นเมื่อผู้ใช้กดส่งบันทึกมาเองเท่านั้น
    log('ผลลู่วิ่ง', `${steps} ก้าว เป็นเดิน ${walked} · กะ ${Math.round(distance)} ม. บันทึก ${Math.round(meters)} ม.${treadmill?.step || treadmill?.walk ? ' · กะจากก้าวที่จำไว้' : ''}`);
    if (meters !== distance) saveTreadmill({ ...learnStride(meters, distance, steps, session.walked ?? 0, activeMs, lostMs, treadmill ?? {}), indoor: true }).catch(() => {});
    onFinish({ id: String(startedAt), startedAt, distance: meters, activeMs, lostMs, points: [], indoor: true, ...(steps > 0 && { steps }) });
  }

  function discard() {
    if (session) log('ทิ้งรอบ', `${Math.round(session.track.distance)} ม.`);
    onExit();
  }

  const distance = session?.track.distance ?? 0;
  const lostMs = session?.track.lostMs ?? 0;
  const activeMs = session ? elapsed(session, now) : 0;
  const km = Math.floor(distance / 1000);
  // รอบที่กู้กลับมาเริ่มจากกิโลที่ค้างไว้ จึงไม่ดีใจซ้ำ
  const [cheer, setCheer] = useState({ km, until: 0 });
  if (km !== cheer.km) setCheer({ km, until: now + 5000 });
  useEffect(() => {
    if (voice && cheer.until) chime(cheer.km > 10 ? 0 : cheer.km); // เกินสิบนับไม่ทัน
  }, [cheer]); // ครั้งเดียวต่อกิโล เปิดเสียงทีหลังไม่ย้อนบอก
  const kmText = formatKm(distance);
  const steps = Math.round(session?.steps ?? 0);
  const stepping = running && cadence > 0 && now - session.track.seenAt < 3000;
  const labels = ['เวลา', ...(indoor ? ['ก้าว', 'ก้าว/นาที'] : ['เพซตอนนี้', 'เพซเฉลี่ย'])];
  const values = [
    formatTime(activeMs),
    ...(indoor
      ? [steps.toLocaleString('th-TH'), stepping ? String(Math.round(cadence)) : '--']
      : [formatPace(running ? recentPace(session.track.points, now) : null), formatPace(pace(distance, activeMs))]),
  ];
  const room = short ? width - insets.left - insets.right - SIDE : width;
  // วัดแล้ว 99.99 กว้าง 2.25 เท่าของขนาดตัวอักษร ครบร้อยโลกว้างขึ้นอีกครึ่งเท่า
  const heroMax = Math.min((room - 32) / (kmText.length > 5 ? 2.78 : 2.25), short ? height : height * (wide ? 0.36 : 0.26));
  // ตัวเลขได้ที่ก่อนรอยเปรอะเสมอ และหดเองเมื่อข้อความข้างล่างยาว ปุ่มหลักจึงไม่ถูกดันตกจอ
  const heroSize = Math.min(heroMax, heroRoom);
  // เผื่อจังหวะก้าวไว้สามหลักเสมอ ตอนยังเป็น -- ตัวเลขข้าง ๆ จะได้ไม่ล้นช่องและไม่เปลี่ยนขนาด
  const letters = indoor ? values[0].length + values[1].length + 3 : values.join('').length;
  const statSize = Math.min(barlow.medium.fontSize, (room - space.edge * 2 - space.inside * 2) / (0.46 * letters));

  const paused = session !== null && !running;
  // หายไปหลายชั่วโมงแล้วกลับมา มักจะมาวิ่งรอบใหม่ แต่ปุ่มใหญ่จะนับต่อเข้ารอบเก่า
  const stale = paused && now - session.track.seenAt > 180 * MINUTE;
  // เว็บไม่บอกว่าปิดตำแหน่งแบบแม่นยำไว้ แต่ค่าที่ได้จะคลาดเป็นกิโล
  const coarse = outdoor && (permission?.ios?.accuracy === 'reduced' || (gps?.accuracy ?? 0) > 1000);
  // อีโมจิสีหน้าในข้อความเลือกหน้าน้องให้ ไม่ขึ้นจอ (withoutFace)
  let status = `${pet.name}กำลังดมหาสัญญาณ GPS`;
  if (notice === 'done') status = `ถึงแล้ว เก่งมาก${sound} 🎉`;
  else if (indoor === undefined || notice === 'discard') status = '';
  else if (staying) status = running ? `ยังวิ่งกันอยู่เลย จะจบรอบ แตะ "พัก" แล้วแตะ "จบการวิ่ง" นะ${sound}` : `รอบนี้ยังไม่จบ แตะ "จบการวิ่ง" เก็บไว้ หรือ "ทิ้งรอบนี้" ก่อนออกนะ${sound}`;
  else if (denied && Platform.OS === 'web') status = `${mood.shock} แอปยังดูตำแหน่งไม่ได้ เปิดที่ ${WHERE} แล้วกดโหลดใหม่`;
  else if (denied) status = `${mood.shock} แอปยังดูตำแหน่งไม่ได้ เลยวัดระยะให้ไม่ได้ ช่วยอนุญาตตำแหน่งให้แอปนี้ก่อนนะ${sound}`;
  else if (notice === 'empty')
    // มีสัญญาณตลอดแต่ไม่ได้ขยับ ไม่ใช่ความผิดของ GPS
    status =
      activeMs > MINUTE && (lostMs > 0 || !session?.track.points.length)
        ? `${mood.cry} ยังไม่ได้ระยะเลย เพราะ GPS หาตำแหน่งไม่เจอ รอบนี้จึงเก็บไม่ได้ จะวิ่งต่อหรือทิ้งก็ได้`
        : 'ยังไม่ได้ออกก้าวเลย จะวิ่งต่อหรือทิ้งรอบนี้ก็ได้';
  else if (stale) status = `จะวิ่งรอบใหม่ แตะ "จบการวิ่ง" เก็บรอบเก่าก่อนนะ${sound}`;
  else if (coarse && (!running || silent))
    status = `${mood.shock} เห็นแค่ตำแหน่งคร่าว ๆ เลยไม่นับระยะ ${
      device.system === 'android'
        ? 'ให้ Chrome ใช้ตำแหน่งที่แน่นอน ที่การตั้งค่าของเครื่อง > แอป > Chrome > สิทธิ์ > ตำแหน่ง'
        : `เปิด "ตำแหน่งที่ตั้งจริง" ที่ ${Platform.OS === 'web' ? WHERE : 'การตั้งค่า'}`
    }`;
  else if (paused) status = `พักอยู่ ยังไม่นับ แตะ "วิ่งต่อ" ก่อนออกตัวนะ${sound}`;
  else if (indoor && !running)
    status = `${chosen ? '' : `ครั้งก่อนวิ่งบนลู่ ถ้าวันนี้วิ่งข้างนอก แตะ "วิ่งข้างนอก" ก่อนนะ${sound}\n`}แตะ "เริ่มวิ่ง" แล้วถือหรือใส่กระเป๋าไว้ ${pet.name}จะนับก้าวให้${device.system === 'android' ? '' : `\nถ้าเครื่องถาม กดอนุญาตนะ${sound}`}`;
  else if (indoor && sensor.state === 'blocked')
    status = `${mood.shock} ยังไม่ได้อนุญาต เลยนับก้าวไม่ได้\nจับเวลาให้ก่อน จบแล้วพิมพ์ระยะจากลู่นะ\nอยากให้นับก้าว ${SENSOR_HELP}`;
  else if (indoor && sensor.state === 'missing')
    status = `${mood.shock} เครื่องยังไม่ส่งแรงสั่นมาให้\nจับเวลาให้ก่อน จบแล้วพิมพ์ระยะจากลู่นะ${sound}`;
  else if (indoor) status = silent ? `${mood.shock} ไม่ได้ยินก้าวเลย วางบนลู่แล้วนับไม่ได้\nถือไว้หรือใส่กระเป๋าติดตัวนะ${sound}` : '';
  else if (running) status = silent ? `${mood.shock} สัญญาณ GPS หาย ตอนนี้ยังไม่นับระยะ` : '';
  else if (gps?.usable) status = `GPS พร้อมแล้ว ±${Math.round(gps.accuracy ?? 0)} เมตร แตะ "เริ่มวิ่ง" แล้วออกตัวได้เลย${sound}`;
  else if (gps?.accuracy && gps.accuracy > 0)
    status = `${pet.name}กำลังดมหาสัญญาณ GPS ตอนนี้ ±${Math.round(gps.accuracy)} เมตร ออกไปที่โล่งจะเจอไวขึ้น`;
  const showGap = gap?.until !== undefined && now < gap.until && !status && !unkept;
  if (showGap) status = gap.filled
    ? `เติมแล้ว ${formatKm(gap.meters)} กม.`
    : short
      ? `หายไป ${formatTime(gap.ms)} เติมได้ราว ${formatKm(gap.meters)} กม.`
      : `หายไป ${formatTime(gap.ms)} นาที เติมตามเพซเฉลี่ยได้ ${formatKm(gap.meters)} กม.`;
  const face: Face | undefined =
    faceIn(status) ?? (notice === 'done' || (running && now < cheer.until) ? 'happy' : paused ? 'sleepy' : undefined);
  const unfinished =
    draft && session?.track === draft.track
      ? `รอบนี้ค้างไว้ตั้งแต่ ${new Date(draft.startedAt).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
      : '';
  const lost = `${indoor ? 'ไม่ได้ยินก้าว' : 'สัญญาณหายไป'}รวม ${formatTime(lostMs)} ระยะอาจน้อยกว่าจริง`;

  const full = unkept && notice !== 'done' && 'เก็บลงเครื่องไม่ได้ อย่าเพิ่งปิดแอปนะ';
  // เรื่องเสียงแทนได้แค่วิธีเริ่มบนลู่ ซึ่งยาวและยังไม่ได้วิ่ง ข้อความอื่นต้องเห็นเสมอ
  const told = [!short && unfinished, !(voiceNote && indoor && !session && !short) && status, full, !showGap && lostMs > 0 && (outdoor ? distance > 0 && !coarse && !denied : steps > 0 && !silent) && lost].filter(Boolean);
  // มือถือแนวนอนช่องข้อความเตี้ย แถวบนข้างลำโพงว่างอยู่แล้ว เรื่องเสียงกับรอบที่ค้างจึงไปอยู่ตรงนั้น
  const heard = height < 620 && !wide ? voiceNote.split('\n')[0] : voiceNote;
  const aside = short && notice !== 'done' ? heard.replaceAll('\n', ' ') || unfinished : '';
  // จอเตี้ยไม่เตือนตอนที่ยังไม่ได้นับระยะอยู่แล้ว และตอนมีเรื่องอื่นต้องอ่าน เหลือที่ให้ข้อความสถานะ ตัวเลขจะได้ไม่หด
  const counting = running ? sensor.state !== 'blocked' && sensor.state !== 'missing' : !session && !denied && !(short && indoor);
  const busy = short ? running && told.length > 0 : voiceNote !== '';
  const keepOn = (height >= 620 || (counting && !busy)) && (
    <Text style={[styles.keepOn, short ? styles.statusShort : styles.column]}>
      เปิดหน้าจอค้างไว้นะ{sound} ล็อกจอแล้วจะไม่นับ{indoor ? 'ก้าว' : 'ระยะ'}
      {running && `${short || wide ? ' ' : '\n'}ใส่กระเป๋า แตะ "พักจอ"`}
    </Text>
  );
  const message = width < 450 ? heard.replace(' ถ้าเครื่อง', '\nถ้าเครื่อง').replace(' แต่เพลงจาก', '\nแต่เพลงจาก') : heard;
  const notes = [...told, !short && notice !== 'done' && message].filter(Boolean).join('\n');
  // เบราว์เซอร์ไม่รู้ว่าชื่อปุ่มเป็นคำเดียว ตัดบรรทัดกลางชื่อ จึงกันไว้ทุกชื่อในเครื่องหมายคำพูด
  const noteText = withoutFace(notes).split('"').map((part, i) => (i % 2 ? <Text key={i} numberOfLines={1}>{`"${part}"`}</Text> : part));

  if (notice === 'distance') return <DistanceQuestion meters={distance} steps={steps} onSave={finishIndoor} onBack={() => setNotice(null)} />;

  const corner = (
    <>
      {aside !== '' && <Text style={[thai.fine, styles.fill]}>{aside}</Text>}
      {canChime && notice !== 'done' && <SoundButton on={voice === true} onPress={switchVoice} />}
    </>
  );

  return (
    <View
      style={[
        styles.page,
        { paddingTop: insets.top + 4, paddingBottom: insets.bottom + (short ? 12 : 16), paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      {/* ระหว่างรอบไม่มีปุ่มกลับ ต้องพักแล้วจบหรือทิ้งก่อน */}
      <View style={[styles.top, !short && styles.column]}>{session ? <View style={styles.corner}>{corner}</View> : <Header onBack={onExit}>{corner}</Header>}</View>
      <View style={[styles.fill, short && styles.row]}>
        <ScrollView contentContainerStyle={[styles.numbers, short && styles.middle]} alwaysBounceVertical={false}>
          {!short && keepOn}
          {!short && <Smudges km={km} band={0} />}
          <View
            accessible
            style={[styles.distance, { maxHeight: heroMax + UNIT }]}
            onLayout={(e) => setHeroRoom(e.nativeEvent.layout.height - UNIT)}
          >
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.hero, { fontSize: heroSize, lineHeight: heroSize }]}
            >
              {kmText}
            </Text>
            <Text allowFontScaling={false} style={styles.heroUnit}>
              กิโลเมตร{indoor && 'โดยประมาณ'}
            </Text>
          </View>
          <View style={styles.stats}>
            {labels.map((label, i) => (
              <Stat key={label} value={values[i]} size={statSize} label={label} />
            ))}
          </View>
          {!short && <Smudges km={km} band={1} face={face} />}
        </ScrollView>

        <View style={short ? styles.beside : styles.column}>
          {short ? (
            <>
              <Smudges km={km} face={face} />
              <ScrollView style={styles.notes} alwaysBounceVertical={false}>
                {notes !== '' && <Text style={[styles.status, styles.statusShort]}>{noteText}</Text>}
                {keepOn}
              </ScrollView>
            </>
          ) : (
            <Text style={styles.status}>{noteText}</Text>
          )}
          {/* ปุ่มหลักอยู่ที่เดิมทุกจังหวะ แตะเบิ้ลตอนพักจึงไม่ไปโดนปุ่มจบหรือทิ้ง */}
          <View style={[styles.side, short && styles.sideShort, showGap && !gap.filled && styles.row, notice === 'discard' && styles.asking]}>
            {showGap && !gap.filled && <Button rank="link" label="เติมให้" style={styles.fill} onPress={fillGap} />}
            {running && <Button rank="link" label="พักจอ" disabled={attention || now - session.track.seenAt > MINUTE} style={(short || (showGap && !gap.filled)) && styles.fill} onPress={() => setPocket(true)} />}
            {!session && indoor !== undefined && (
              <View role="group" aria-label="วิ่งที่ไหน" style={styles.places}>
                <Chip label="วิ่งข้างนอก" selected={!indoor} onPress={() => choose(false)} />
                <Chip label="ลู่วิ่ง" selected={indoor} onPress={() => choose(true)} />
              </View>
            )}
            {paused && notice !== 'discard' && notice !== 'done' && (
              <>
                <Button rank="secondary" label="จบการวิ่ง" style={short && styles.fill} onPress={finish} />
                <Button rank="link" label="ทิ้งรอบนี้" onPress={() => (distance > 0 || indoor || activeMs > MINUTE ? setNotice('discard') : discard())} />
              </>
            )}
            {notice === 'discard' && (
              <>
                <View style={styles.question}>
                  <Text style={thai.label}>
                    ทิ้ง{indoor || distance === 0 ? `รอบ ${formatTime(activeMs)} ` : ` ${formatKm(distance)} กม. `}เลยไหม เอากลับไม่ได้นะ{sound}
                  </Text>
                </View>
                <Button rank="secondary" label="ทิ้งเลย" onPress={discard} />
              </>
            )}
          </View>
          <View style={[styles.bottom, short && styles.bottomShort]}>
            {notice === 'done' ? null : running ? (
              <Button label="พัก" emoji={mood.rest} onPress={pause} />
            ) : notice === 'discard' ? (
              <Button label="เก็บไว้" emoji={mood.love} onPress={() => setNotice(null)} />
            ) : denied && Platform.OS === 'web' ? (
              <Button label="โหลดใหม่" onPress={() => window.location.reload()} />
            ) : denied ? (
              <Button label="เปิดการตั้งค่า" onPress={() => Linking.openSettings()} />
            ) : (
              <Button label={session ? 'วิ่งต่อ' : 'เริ่มวิ่ง'} emoji="🐾" onPress={go} disabled={!indoor && !granted} />
            )}
          </View>
        </View>
      </View>
      {pocket && <Pocket distance={kmText} time={values[0]} size={heroMax / 2} maySleep={maySleep} onClose={() => setPocket(false)} />}
    </View>
  );
}

function Stat({ value, size, label }: { value: string; size: number; label: string }) {
  return (
    <View accessible style={styles.stat}>
      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.statValue, { fontSize: size }]}>
        {value}
      </Text>
      <Text style={thai.fine}>{label}</Text>
    </View>
  );
}

/** ชื่อปุ่มคือแตะแล้วเกิดอะไร รูปคือตอนนี้เป็นอย่างไร */
function SoundButton({ on, onPress }: { on: boolean; onPress(): void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={on ? 'ปิดเสียงบอกกิโล' : 'เปิดเสียงบอกกิโล'}
      style={({ pressed }) => [styles.sound, pressed && { opacity: 0.5 }]}
    >
      <Icon name={on ? 'soundOn' : 'soundOff'} size={26} />
    </Pressable>
  );
}

/** แถบรอยเปรอะ แนวตั้งแบ่งครึ่งไว้เหนือและใต้ตัวเลข แนวนอนรวมเป็นแถบเดียวเหนือปุ่ม ในแถบไม่มีตัวหนังสือ รอยจึงไม่มีทางไปอยู่หลังข้อความ */
const Smudges = memo(function Smudges({ km, band, face }: { km: number; band?: 0 | 1; face?: Face }) {
  const [{ width, height }, setBox] = useState({ width: 0, height: 0 });
  const big = Math.min(height, 170);
  const small = big * 0.55;
  const marks = Array.from({ length: km }, (_, i) => i).filter((i) => band === undefined || Math.floor(i / 2) % 2 === band);
  return (
    <View style={styles.band} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      {height >= 24 &&
        marks.map((index, n) => {
          // สองรอยแรกเกาะขอบจอคนละข้าง รอยต่อไปเล็กลงและกระจายทั่วแถบโดยไม่ซ้ำที่เดิม
          const edge = n < 2;
          const left = edge
            ? (n + (band ?? 0)) % 2
              ? width - big * 0.75
              : band === undefined
                ? 0 // ซ้ายมือของแถบแนวนอนคือตัวเลข ล้ำออกไปไม่ได้
                : -big * 0.25
            : ((n * 0.618) % 1) * (width - small);
          const top = edge ? (height - big) / 2 : ((n * 0.755) % 1) * (height - small);
          return (
            <View key={index} style={[styles.smudge, { left, top }]}>
              <Patch index={index} size={edge ? big : small} />
            </View>
          );
        })}
      <MoodSpot face={face} />
    </View>
  );
});

const styles = StyleSheet.create({
  // รอยเปรอะยื่นพ้นขอบจอ ถ้าไม่ตัดทิ้ง เบราว์เซอร์มือถือจะย่อทั้งหน้า
  page: { flex: 1, backgroundColor: color.fur, overflow: 'hidden' },
  top: { minHeight: 44, paddingHorizontal: space.edge },
  corner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  sound: { width: 44, height: 44, marginRight: -9, alignItems: 'center', justifyContent: 'center' }, // ขอบรูปจะได้ตรงกับขอบปุ่มข้างล่าง
  fill: { flex: 1 },
  row: { flexDirection: 'row' },
  numbers: { flexGrow: 1 },
  middle: { justifyContent: 'center' },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center' },
  beside: { width: SIDE },
  notes: { flexGrow: 0 },
  keepOn: { ...thai.fine, paddingHorizontal: space.edge },
  band: { flex: 1, minHeight: 8 },
  smudge: { position: 'absolute' },
  // โตก่อนแถบรอยเปรอะจนถึง maxHeight แล้วที่เหลือค่อยแบ่งให้แถบ
  distance: { flexGrow: 1000, flexBasis: 48 + UNIT, justifyContent: 'center' },
  hero: {
    fontFamily: font.numItalic,
    fontVariant: ['tabular-nums'],
    color: color.soot,
    textAlign: 'center',
  },
  heroUnit: { ...thai.heading, textAlign: 'center' },
  stats: { flexDirection: 'row', width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: space.edge, marginTop: space.control, gap: space.inside },
  stat: { flexGrow: 1, flexShrink: 1, alignItems: 'center' },
  statValue: { ...barlow.medium, fontFamily: font.num, fontVariant: ['tabular-nums'] },
  status: { ...thai.label, flexShrink: 0, minHeight: 52, paddingHorizontal: space.edge },
  statusShort: { minHeight: 0, paddingHorizontal: 12 },
  side: { gap: space.inside, minHeight: 44, marginTop: space.inside, paddingHorizontal: space.edge },
  // มือถือแนวนอนไม่มีที่ให้ซ้อนกันสองชั้น และไม่มีที่ให้กันไว้ตอนที่ยังว่าง
  sideShort: { flexDirection: 'row', alignItems: 'center', gap: space.control, minHeight: 0, paddingHorizontal: 12 },
  // คำถามขึ้นตรงที่ลิงก์ "ทิ้งรอบนี้" เคยอยู่ แตะเบิ้ลที่ลิงก์จึงไม่โดน "ทิ้งเลย"
  asking: { flexDirection: 'column-reverse', alignItems: 'stretch', gap: space.inside },
  question: { minHeight: 44, justifyContent: 'center' },
  places: { flexDirection: 'row', gap: space.inside },
  bottom: { minHeight: 56, marginTop: space.inside, paddingHorizontal: space.edge },
  bottomShort: { paddingHorizontal: 12 },
});
