import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import app from '../app.json';
import { packRuns, unpackExtras, unpackOwn, unpackRuns, unpackTrip, type Extras, type Own } from './backup';
import { localInput } from './cardDetails';
import { changeLibrary, loadCutouts, loadLibrary, saveCutout } from './cardStore';
import { useBack } from './back';
import { Button } from './Button';
import { describe, device, forDevice } from './device';
import { download } from './download';
import { allRead, formBody, MOST_A_DAY, newestLines, REPLIES, sendForm, sentEnough } from './feedback';
import { Header } from './Header';
import { COLUMN } from './layout';
import { isUnchosen, type Trip } from './journey';
import { cutoutsOf, EMPTY, merge, MOST_MINE, type Library } from './library';
import { clearLog, log, readLog, type Entry } from './log';
import { MoodFace } from './MoodFace';
import { Row } from './Row';
import { codeFor, forgetCode, freeRoom, holdRoom, loadBody, saveBody, loadTreadmill, saveTreadmill, triedCode, type Feedback } from './store';
import { EVERYONE, faceIn, keepPet, mood, ownPet, pet, PETS, READY, sound, withoutFace } from './pets';
import { TEMPLATES } from './templates';
import { color, radius, space, thai } from './theme';
import type { Run } from './track';

const when = (t: number) =>
  new Date(t).toLocaleString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const line = (e: Entry) => `${when(e.t)} ${e.event}${e.detail ? ` · ${e.detail.slice(0, 200)}` : ''}`;

const [version, stage] = app.expo.version.split('-'); // 0.2.0-beta ตัด -beta ออกเมื่อพร้อมใช้จริง คำว่า beta จะหายเอง

const from = `${app.expo.version} · ${Platform.OS === 'web' ? describe(device) : `iOS ${Platform.Version}`}`;

function shareText(message: string, entries: Entry[]) {
  const date = new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
  const lines = entries.slice(-60).map(line);
  return [message, '', `${app.expo.name} ${app.expo.version} · ${date}`, ...(lines.length ? ['', ...lines] : [])].join('\n');
}

// บนเครื่อง iOS ไม่มีคลิปบอร์ดในตัว React Native จึงเปิดแผ่นแชร์ ซึ่งมีปุ่มคัดลอกให้
async function copy(text: string) {
  if (Platform.OS === 'web') await navigator.clipboard.writeText(text);
  else await Share.share({ message: text });
}

type Restore = (fresh: Run[]) => Promise<number>;

/** ส่งถึงไหนแล้ว App ถือไว้ให้ สลับแท็บระหว่างส่งแล้วกลับมาต้องเห็นต่อ และกดส่งซ้ำไม่ได้ */
export type Post = { sending: boolean; note: string; sent: Feedback[] };
export const NO_POST: Post = { sending: false, note: '', sent: [] };

type Change = (change: (old: Feedback[]) => Feedback[]) => Promise<void>;

export function FeedbackScreen({ text, onText, post: { sending, note, sent }, onPost, onSent, onLetters, onAsk, runs, best, trip, onRestore, onBest, onTrip, onGuide, taps }: {
  text: string;
  onText(text: string): void;
  post: Post;
  onPost: Dispatch<SetStateAction<Post>>;
  onSent(message: string): void;
  onLetters: Change;
  onAsk(): Promise<void>;
  runs: Run[];
  best: number;
  trip: Trip;
  onRestore: Restore;
  onBest(meters: number): void;
  onTrip(trip: Trip): Promise<void>;
  onGuide(): void;
  taps: number;
}) {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState<'letters' | 'backup' | 'log' | null>(null);
  useEffect(() => setPage(null), [taps]);
  // เปิดหน้าย่อยแล้วแบบฟอร์มถูกถอดออก กลับมาต้องเจอแถวที่เพิ่งแตะอยู่ที่เดิม
  const scroll = useRef<ScrollViewInstance>(null);
  const left = useRef(0);
  useLayoutEffect(() => {
    if (!page) scroll.current?.scrollTo({ y: left.current, animated: false });
  }, [page]);
  const [attach, setAttach] = useState(true);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [box, setBox] = useState(''); // ประโยคเดียวบอกว่าคำตอบที่เห็นใหม่แค่ไหน
  const busy = useRef(false);
  const asking = useRef(false);
  const message = text.trim();
  const fresh = sent.filter((f) => f.unread).length;
  const setNote = (note: string) => onPost((old) => ({ ...old, note }));
  const setSending = (sending: boolean) => onPost((old) => ({ ...old, sending }));

  async function ask() {
    if (!REPLIES || asking.current || !sent.some((f) => f.code)) return;
    asking.current = true;
    setBox(`${pet.name}กำลังไปดูคำตอบ…`);
    try {
      await onAsk();
      setBox('คำตอบที่เพิ่งเขียนอาจช้าราว 5 นาที');
    } catch (error) {
      log('ดึงคำตอบไม่ได้', error);
      setBox('ตอนนี้ดึงคำตอบใหม่ไม่ได้ ที่เห็นคือเท่าที่รู้ล่าสุด');
    } finally {
      asking.current = false;
    }
  }

  // อ่านไว้ก่อน เพราะ Safari ยอมให้แชร์เฉพาะตอนที่เพิ่งแตะปุ่ม จะรออ่านตอนกดส่งไม่ได้
  const refresh = () => readLog().then(setEntries);
  useEffect(() => {
    refresh();
    ask();
    return () => setNote(''); // อ่านแล้ว กลับมาครั้งหน้าไม่ต้องขอบคุณซ้ำ
  }, []);

  /** ออกจากเครื่องแล้ว ล้างช่องพิมพ์ก่อนเก็บสำเนา ที่เก็บเกือบเต็มจะได้มีที่ว่าง */
  async function keep(letter: Feedback, thanks: string) {
    onSent(letter.text);
    setNote(thanks);
    await forgetCode();
    // กดส่งซ้ำหลังเน็ตช้า รหัสเดียวกันเก็บใบเดียว
    await onLetters((old) => [letter, ...old.filter(({ code }) => !code || code !== letter.code)]).catch(() =>
      setNote(`ส่งแล้ว แต่เก็บสำเนาไว้ในเครื่องไม่ได้ ${mood.cry}`),
    );
  }

  async function send() {
    if (!message || busy.current) return;
    if (sentEnough(sent)) {
      setNote(`ส่งครบ ${MOST_A_DAY} ข้อความในหนึ่งวันแล้ว พรุ่งนี้ค่อยส่งใหม่นะ${sound} ข้อความนี้ยังอยู่ครบ`);
      return;
    }
    busy.current = true;
    setSending(true);
    setNote('');
    try {
      const code = await codeFor(message);
      const lines = attach ? newestLines((await readLog()).map(line)) : '';
      await sendForm(formBody({ text: message, lines, from, code }));
      log('ส่งความคิดเห็นแล้ว');
      await keep({ t: Date.now(), text: message, code }, `ส่งแล้ว ขอบคุณนะ${sound} ${mood.love}${REPLIES && ' ถ้ามีคำตอบ จะขึ้นในข้อความที่ส่งไปแล้ว'}`);
    } catch (error) {
      log('ส่งความคิดเห็นไม่ได้', error);
      setNote(`ยังส่งไม่ได้ ${mood.cry} เน็ตอาจหลุดหรือช้ามาก ข้อความยังอยู่ครบ กดส่งอีกครั้งได้เลย`);
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  async function share() {
    if (!message || busy.current) return;
    busy.current = true;
    setNote('');
    const full = shareText(message, attach ? entries : []);
    try {
      if (Platform.OS !== 'web') {
        const result = await Share.share({ message: full });
        if (result.action === Share.dismissedAction) return;
      } else if (typeof navigator.share === 'function') {
        await navigator.share({ text: full });
      } else {
        await copy(full);
        setNote('เครื่องนี้เปิดแผ่นแชร์ไม่ได้ เลยคัดลอกไว้ให้แล้ว เอาไปวางใน LINE ได้เลย');
        return;
      }
    } catch (error) {
      if ((error as Error)?.name !== 'AbortError') setNote(`ส่งไม่สำเร็จ ${mood.cry} ข้อความยังอยู่ ลองอีกครั้งนะ`);
      return;
    } finally {
      busy.current = false;
    }
    const code = await triedCode(message); // ครั้งที่ส่งไม่รู้ผลอาจถึงแล้ว ถ้าตอบมาจะได้เห็น
    await keep({ t: Date.now(), text: message, ...(code && { code, shared: true }) }, `ส่งแล้ว ขอบคุณนะ${sound} ${mood.love}`);
  }

  const back = () => setPage(null);
  if (page === 'letters') return <Letters sent={sent} box={box} onChange={onLetters} onBack={back} />;
  if (page === 'backup') return <Backup runs={runs} best={best} trip={trip} onRestore={onRestore} onBest={onBest} onTrip={onTrip} onBack={back} />;
  if (page === 'log') {
    const clear = () => {
      clearLog();
      refresh();
    };
    return <Log entries={entries} onClear={clear} onBack={back} />;
  }

  return (
    <ScrollView
      ref={scroll}
      onScroll={(e) => void (left.current = e.nativeEvent.contentOffset.y)}
      scrollEventThrottle={16}
      style={[styles.page, { paddingLeft: insets.left, paddingRight: insets.right }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.head}>
        <Text style={thai.title} accessibilityRole="header">
          บอก{pet.name}หน่อย
        </Text>
        <Button rank="link" label="คู่มือ" onPress={onGuide} />
      </View>
      <Text style={thai.body}>เจออะไรแปลก หรืออยากได้อะไรเพิ่ม กระซิบมาเลย{sound}</Text>
      <TextInput
        value={text}
        onChangeText={(value) => {
          onText(value);
          setNote('');
        }}
        editable={!sending}
        multiline
        rows={Math.min(14, text.split('\n').length + 1)} // ข้อความเรื่องดาวยาวหลายบรรทัด ต้องอ่านได้ก่อนส่ง
        maxLength={10_000} // เท่าที่ LINE รับได้ ดาวกับโน้ตของทุกแบบรวมกันอาจยาว
        accessibilityLabel="ข้อความความคิดเห็น"
        placeholder={`เช่น กดตรงไหนแล้วงง หรืออยากให้${pet.name}ทำอะไรได้อีก`}
        placeholderTextColor={color.ash}
        style={styles.input}
      />
      <Pressable
        onPress={() => setAttach(!attach)}
        role="switch"
        aria-checked={attach}
        accessibilityLabel="แนบบันทึกการทำงานไปด้วย"
        style={({ pressed }) => [styles.attach, pressed && styles.dim]}
      >
        <Text style={[thai.label, styles.flex]}>แนบบันทึกการทำงานไปด้วย</Text>
        <View style={[styles.track, attach && styles.trackOn]}>
          <View style={styles.thumb} />
        </View>
      </Pressable>
      <Button label={sending ? 'กำลังส่ง' : 'ส่งความคิดเห็น'} emoji={sending ? undefined : '💌'} disabled={!message || sending} onPress={send} />
      <Said note={note} />
      <Text style={[thai.fine, styles.told]}>
        ส่งถึงคนทำแอปผ่าน Google Form มีข้อความนี้ รุ่นแอป {attach ? 'ชนิดเครื่อง และบันทึกการทำงานซึ่งไม่มีตำแหน่งและรูป' : 'และชนิดเครื่อง'}
      </Text>
      <Button rank="link" label="ส่งทาง LINE หรือแอปอื่น" style={styles.left} onPress={share} disabled={!message || sending} />

      <View style={styles.rows}>
        <Row
          label="ข้อความที่ส่งไปแล้ว"
          onPress={() => {
            ask();
            setPage('letters');
          }}
        >
          {fresh > 0 && <New label={`คำตอบใหม่ ${fresh}`} />}
        </Row>
        {Platform.OS === 'web' && <Row label="สำรองและกู้รอบวิ่ง" onPress={() => setPage('backup')} />}
        <Row
          label="บันทึกการทำงาน"
          onPress={() => {
            refresh();
            setPage('log');
          }}
        />
      </View>
      <Text style={thai.fine}>
        {stage ?? 'รุ่น'} {version}
      </Text>
    </ScrollView>
  );
}

/** หน้าที่เปิดจากแถวข้างล่างของแท็บ */
function Page({ title, onBack, children }: { title: string; onBack(): void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  useBack(onBack);
  return (
    <ScrollView style={[styles.page, { paddingLeft: insets.left, paddingRight: insets.right }]} contentContainerStyle={[styles.content, { paddingTop: insets.top + 4 }]}>
      <Header title={title} onBack={onBack} />
      {children}
    </ScrollView>
  );
}

/** ผลของสิ่งที่เพิ่งกด น้องทำหน้าตามข้อความ */
function Said({ note }: { note: string }) {
  return (
    note !== '' && (
      <View style={styles.said}>
        <MoodFace face={faceIn(note)} style={styles.face} />
        <Text style={[thai.label, styles.shrink]} accessibilityLiveRegion="polite">
          {withoutFace(note)}
        </Text>
      </View>
    )
  );
}

function New({ label }: { label: string }) {
  return (
    <View style={styles.new}>
      <View style={styles.dot} />
      <Text style={[thai.fine, { color: color.soot }]}>{label}</Text>
    </View>
  );
}

function Log({ entries, onClear, onBack }: { entries: Entry[]; onClear(): void; onBack(): void }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  return (
    <Page title="บันทึกการทำงาน" onBack={onBack}>
      {asking ? (
        <View style={styles.actions}>
          <Text style={[thai.label, styles.flex]}>ล้างบันทึกทั้งหมดไหม{sound}</Text>
          <Button rank="link" label="เก็บไว้" onPress={() => setAsking(false)} />
          <Button
            rank="link"
            label="ล้างเลย"
            onPress={() => {
              onClear();
              setAsking(false);
              setNote('');
            }}
          />
        </View>
      ) : entries.length > 0 ? (
        <View style={styles.actions}>
          <Button
            rank="link"
            label="คัดลอก"
            onPress={() =>
              copy(entries.map(line).join('\n')).then(
                () => setNote('คัดลอกแล้ว'),
                () => setNote('คัดลอกไม่ได้ ลองอีกครั้งนะ'),
              )
            }
          />
          <Button rank="link" label="ล้างบันทึก" onPress={() => setAsking(true)} />
          <Text style={thai.fine} accessibilityLiveRegion="polite">
            {note}
          </Text>
        </View>
      ) : (
        <Text style={thai.body}>ยังไม่มีบันทึก {pet.name}นอนอยู่</Text>
      )}
      {[...entries].reverse().map((e, i) => (
        <View key={entries.length - i} style={styles.item}>
          <Text style={thai.fine}>{when(e.t)}</Text>
          <Text style={thai.label}>{e.event}</Text>
          {e.detail !== '' && <Text style={thai.fine}>{e.detail}</Text>}
        </View>
      ))}
    </Page>
  );
}

/** ข้อความที่เคยส่งกับคำตอบ */
function Letters({ sent, box, onChange, onBack }: { sent: Feedback[]; box: string; onChange: Change; onBack(): void }) {
  const [fresh, setFresh] = useState<string[]>([]);
  useEffect(() => {
    // เห็นแล้วจุดที่แท็บต้องหาย แต่คำว่า "ใหม่" ค้างไว้จนออกจากหน้านี้ จะได้หาเจอว่าใบไหน
    const codes = sent.flatMap((f) => (f.unread && f.code ? [f.code] : []));
    if (!codes.length) return;
    setFresh((old) => [...old, ...codes]);
    onChange(allRead).catch(() => {});
  }, [sent]);

  return (
    <Page title="ข้อความที่ส่งไปแล้ว" onBack={onBack}>
      {box !== '' && (
        <Text style={thai.fine} accessibilityLiveRegion="polite">
          {box}
        </Text>
      )}
      {!sent.length && <Text style={thai.body}>ยังไม่เคยส่งอะไรมา {pet.name}รออ่านอยู่นะ</Text>}
      {sent.map((f, i) => (
        <View key={sent.length - i} style={styles.item}>
          <Text style={thai.fine}>{when(f.t)}</Text>
          <Text style={thai.body}>{f.text}</Text>
          {f.reply ? (
            <View style={styles.reply}>
              <View style={styles.replyHead}>
                <Text style={thai.label}>คำตอบจากคนทำแอป</Text>
                {fresh.includes(f.code ?? '') && <New label="ใหม่" />}
              </View>
              <Text style={thai.body}>{f.reply}</Text>
            </View>
          ) : (
            REPLIES !== '' && <Text style={thai.fine}>{stateOf(f)}</Text>
          )}
        </View>
      ))}
    </Page>
  );
}

function stateOf({ code, reply, shared, lost }: Feedback) {
  if (reply !== undefined) return 'คนทำแอปได้รับแล้ว ยังไม่มีคำตอบ';
  if (!code || shared) return 'ส่งทางแอปอื่น คำตอบจึงไม่ขึ้นที่นี่';
  return lost ? 'ยังไม่เห็นในกล่องของคนทำแอป อาจไปไม่ถึง คัดลอกข้อความนี้ไปส่งใหม่ได้เลย' : 'ส่งแล้ว ยังไม่เห็นในกล่องของคนทำแอป รอสักครู่';
}

const PET_IDS = READY.map((p) => p.id);
const NAMES = TEMPLATES.map((t) => t.name);

/** เก็บแบบของฉัน ดาว และโน้ตจากไฟล์สำรอง คืนประโยคต่อท้าย ไม่มีอะไรใหม่คืน '' */
async function restoreExtras(file: Extras, have: Extras) {
  const next = merge(have.library, file.library, NAMES);
  const cutouts = cutoutsOf(next, file.cutouts).filter(({ id }) => !have.cutouts.some((c) => c.id === id));
  const added = next.mine.length - have.library.mine.length;
  const left = file.library.mine.filter(({ id }) => !next.mine.some((m) => m.id === id)).length;
  const facts = ({ ratings, uses }: Library) => JSON.stringify([ratings, uses].map((all) => Object.entries(all).sort()));
  const more = cutouts.length > 0 || facts(next) !== facts(have.library);
  const recent = next.recentDecor.length > have.library.recentDecor.length;
  if (added || more || recent) {
    try {
      await holdRoom(); // ต้องเหลือที่ให้รอบวิ่งถัดไปเสมอ
      await changeLibrary((old) => merge(old, file.library, NAMES), PET_IDS);
      for (const cutout of cutouts) await saveCutout(cutout);
      log('กู้แบบของฉัน', `${added} แบบ`);
    } catch (error) {
      log('กู้แบบของฉันได้ไม่ครบ', error);
      return ` · ${mood.cry} แบบของฉันกับดาวกู้ได้ไม่ครบ ที่ว่างอาจเต็ม`;
    } finally {
      await freeRoom().catch(() => {});
    }
  }
  return [
    added ? ` · แบบของฉันกลับมา ${added} แบบ` : more ? ' · ดาว โน้ต และรูปสติกเกอร์กลับมาแล้ว' : recent ? ' · ของแต่งล่าสุดกลับมาแล้ว' : '',
    left ? ` · อีก ${left} แบบยังไม่เข้า เพราะแบบของฉันครบ ${MOST_MINE} แบบแล้ว` : '',
  ].join('');
}

/** ก้าวบนลู่กับน้องที่เลือก เครื่องที่มีของตัวเองแล้วไม่ไปเปลี่ยนให้ คืนประโยคต่อท้าย */
async function restoreOwn({ step, walk, pet: id, body }: Own) {
  let said = '';
  try {
    if (id && ownPet() === null) {
      keepPet(id);
      if (id !== pet.id) said = ` · เปิดแอปครั้งหน้า ${id === EVERYONE ? 'น้องทุกตัว' : PETS.find((p) => p.id === id)!.name}จะมาวิ่งด้วย`;
    }
    const treadmill = await loadTreadmill();
    if (step || walk) await saveTreadmill({ ...treadmill, step: treadmill.step ?? step, walk: treadmill.walk ?? walk });
  } catch (error) {
    log('กู้น้องกับก้าวบนลู่ไม่ได้', error);
    said = ` · ${mood.cry} น้องที่เลือกกับก้าวบนลู่กู้ได้ไม่ครบ ที่ว่างอาจเต็ม`;
  }
  try {
    if (body && !(await loadBody())) await saveBody(body);
  } catch {
    said += ' · กู้ข้อมูลคิดแคลไม่ได้ ลองอีกครั้งนะ';
  }
  return said;
}

/** รอบวิ่งมีอยู่ในเครื่องนี้ที่เดียว ไฟล์สำรองคือทางเดียวที่จะได้คืนถ้าแอปถูกลบ */
function Backup({ runs, best, trip, onRestore, onBest, onTrip, onBack }: { runs: Run[]; best: number; trip: Trip; onRestore: Restore; onBest(meters: number): void; onTrip(trip: Trip): Promise<void>; onBack(): void }) {
  const [note, setNote] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  // อ่านไว้ก่อนแตะ Safari ยอมให้แชร์เฉพาะตอนที่เพิ่งแตะ · null คือยังอ่านไม่เสร็จ
  const [extras, setExtras] = useState<Extras | null>(null);
  const [settings, setSettings] = useState<Own>({});
  const [lost, setLost] = useState(false); // อ่านแบบหรือรูปสติกเกอร์ไม่ได้ ต้องบอกว่าไฟล์ไม่ครบ
  const mine = extras?.library.mine.length ?? 0;

  async function read() {
    const fail = (error: unknown) => {
      log('อ่านแบบของฉันไม่ได้', error);
      setLost(true);
      return undefined;
    };
    setLost(false);
    const [library = EMPTY, { cutouts, trouble }, treadmill, body] = await Promise.all([loadLibrary(PET_IDS).catch(fail), loadCutouts(), loadTreadmill().catch(() => null), loadBody().catch(() => null)]);
    if (trouble) fail(trouble);
    setSettings({ step: treadmill?.step, walk: treadmill?.walk, body: body ?? undefined });
    setExtras({ library, cutouts });
  }
  useEffect(() => {
    read();
  }, []);

  async function backup() {
    setNote('');
    const now = Date.now();
    const file = new File([packRuns(runs, now, extras!, trip, { best, ...settings, pet: ownPet() ?? undefined })], `calico-run-backup-${localInput(now).slice(0, 10)}.json`, { type: 'application/json' });
    const sheet = navigator.canShare?.({ files: [file] });
    // Chrome ไม่ยอมแชร์ไฟล์ .json จึงดาวน์โหลดแทน ซึ่งบน Android ไม่ถามว่าจะเก็บที่ไหน
    const kept = !sheet && device.system === 'android' ? 'ไฟล์อยู่ในโฟลเดอร์ดาวน์โหลดของเครื่อง ส่งขึ้น Google Drive ไว้ด้วย เครื่องหายจะได้ยังอยู่นะ' : 'เก็บไฟล์ไว้ในที่ที่หาเจอนะ';
    try {
      if (sheet) await navigator.share({ files: [file] });
      else download(file);
      log('สำรองรอบวิ่ง', `${runs.length} รอบ`);
      setNote(`สำรองแล้ว ${runs.length} รอบ${mine ? ` กับแบบของฉัน ${mine} แบบ` : ''} ${mood.love} ${kept}${lost ? ` · ${mood.shock} แต่แบบของฉันหรือรูปสติกเกอร์อ่านไม่ได้ ในไฟล์จึงไม่ครบ` : ''}`);
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') return;
      log('สำรองรอบวิ่งไม่ได้', error);
      setNote(`สำรองไม่ได้ ${mood.cry} รอบวิ่งยังอยู่ครบ ลองอีกครั้งนะ`);
    }
  }

  async function restore(file: File) {
    const text = await file.text().catch(() => '');
    const fresh = unpackRuns(text, runs);
    if (!fresh) return setNote(`${mood.shock} ไฟล์นี้ไม่ใช่ไฟล์สำรองรอบวิ่ง เลือกไฟล์ที่ชื่อขึ้นต้นด้วย calico-run-backup นะ`);
    const count = fresh.length && (await onRestore(fresh));
    if (fresh.length) log('กู้รอบวิ่ง', `${count} จาก ${fresh.length} รอบ`);
    const own = unpackOwn(text, [EVERYONE, ...PET_IDS]);
    onBest(own.best ?? 0);
    const more = (await restoreExtras(unpackExtras(text, PET_IDS), extras!)) + (await restoreOwn(own));
    read();
    // เลือกทริปไว้ในเครื่องนี้แล้วไม่ไปเปลี่ยนให้
    const saved = unpackTrip(text);
    if (saved && isUnchosen(trip)) await onTrip(saved);
    if (!fresh.length) setNote(`ไฟล์นี้ไม่มีรอบใหม่ให้กู้ รอบในเครื่องอยู่ครบเหมือนเดิม${more}`);
    else if (count === fresh.length) setNote(`กู้กลับมาแล้ว ${count} รอบ${sound} ${mood.love}${more}`);
    else setNote(`${mood.cry} ที่เก็บในเครื่องเต็ม กู้ได้ ${count} จาก ${fresh.length} รอบ ไฟล์สำรองยังใช้ได้ เก็บไว้ก่อนนะ${more}`);
  }

  return (
    <Page title="สำรองและกู้รอบวิ่ง" onBack={onBack}>
      <Text style={thai.body}>
        {forDevice({
          ios: 'ลบไอคอนแอปจากหน้าจอโฮม',
          iosChrome: 'ลบไอคอนแอปจากหน้าจอโฮม หรือลบข้อมูลการท่องเว็บใน Chrome ',
          android: 'ลบข้อมูลการท่องเว็บใน Chrome ',
        })}
        แล้วรอบวิ่งจะหายหมด สำรองเป็นไฟล์ไว้ ถึงหายก็กู้กลับมาได้{sound}
      </Text>
      {settings.body && <Text style={thai.fine}>ไฟล์นี้มีน้ำหนักและข้อมูลที่ใส่ไว้คิดแคลด้วยนะ</Text>}
      <Button label="สำรองรอบวิ่ง" emoji="📦" style={styles.first} onPress={backup} disabled={!extras || !(runs.length || mine || settings.body)} />
      <Button rank="secondary" label="กู้รอบวิ่ง" style={styles.next} onPress={() => picker.current?.click()} disabled={!extras} />
      <input
        ref={picker}
        type="file"
        // ไฟล์ที่ผ่าน LINE หรือ Drive มา Android อาจไม่รู้ว่าเป็น json แล้วทำเป็นสีเทากดไม่ได้ ไฟล์ผิดมี restore บอกเอง
        accept={forDevice({ ios: '.json,application/json', android: '.json,application/json,text/plain,application/octet-stream' })}
        aria-label="ไฟล์สำรองรอบวิ่ง"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // เลือกไฟล์เดิมซ้ำได้
          if (file) restore(file);
        }}
      />
      <Said note={note} />
      <Text style={[thai.fine, styles.told]}>ในไฟล์มีเส้นทางที่วิ่ง ทริปรถด่วนกับน้องที่เลือก ก้าวบนลู่ แบบของฉันพร้อมรูปสติกเกอร์ ดาว และโน้ต ส่งให้เฉพาะคนที่ไว้ใจ ส่วนรูปถ่ายและการ์ดที่แต่งไว้ไม่อยู่ในไฟล์</Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  content: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: space.edge, paddingBottom: space.edge },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  left: { alignSelf: 'flex-start' },
  dim: { opacity: 0.5 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  input: {
    ...thai.body, // เล็กกว่า 16 แล้ว Safari จะซูมหน้าเอง
    minHeight: 112,
    marginTop: space.control,
    padding: 14,
    borderWidth: 1.5,
    borderColor: color.ash,
    borderRadius: radius.box,
    textAlignVertical: 'top',
  },
  attach: { flexDirection: 'row', alignItems: 'center', gap: space.control, minHeight: 56, marginVertical: space.inside },
  track: { width: 52, height: 32, borderRadius: 16, padding: 3, backgroundColor: color.ash, alignItems: 'flex-start' },
  trackOn: { backgroundColor: color.soot, alignItems: 'flex-end' },
  thumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: color.fur },
  told: { marginTop: space.control },
  rows: { marginVertical: space.control, borderTopWidth: 1, borderTopColor: color.line },
  first: { marginTop: space.control },
  next: { marginTop: space.inside },
  said: { flexDirection: 'row', alignItems: 'center', gap: space.inside, marginTop: space.control },
  face: { width: 72, height: 72 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.edge },
  new: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: color.soot, backgroundColor: color.ginger }, // จุดเดียวกับที่แท็บ
  reply: { marginTop: space.inside, paddingLeft: space.edge },
  replyHead: { flexDirection: 'row', alignItems: 'center', gap: space.inside },
  item: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.line },
});
