import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import app from '../app.json';
import { packRuns, unpackExtras, unpackOwn, unpackRuns, unpackTrip, type Extras, type Own } from './backup';
import { localInput } from './cardDetails';
import { changeLibrary, loadCutouts, loadLibrary, saveCutout } from './cardStore';
import { describe, device, forDevice } from './device';
import { download } from './download';
import { allRead, askReplies, formBody, newestLines, REPLIES, sendForm, withReplies } from './feedback';
import { COLUMN } from './layout';
import { isFirstTrip, type Trip } from './journey';
import { cutoutsOf, EMPTY, merge, MOST_MINE, type Library } from './library';
import { clearLog, log, readLog, type Entry } from './log';
import { MoodFace } from './MoodFace';
import type { Stride } from './steps';
import { changeFeedback, codeFor, forgetCode, freeRoom, holdRoom, loadFeedback, loadTreadmill, saveTreadmill, triedCode, type Feedback } from './store';
import { EVERYONE, faceIn, keepPet, mood, ownPet, pet, PETS, READY, sound } from './pets';
import { TEMPLATES } from './templates';
import { color, font } from './theme';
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

export function FeedbackScreen({ text, onText, post: { sending, note, sent }, onPost, onSent, runs, best, trip, onRestore, onBest, onTrip, onGuide }: {
  text: string;
  onText(text: string): void;
  post: Post;
  onPost: Dispatch<SetStateAction<Post>>;
  onSent(message: string): void;
  runs: Run[];
  best: number;
  trip: Trip;
  onRestore: Restore;
  onBest(meters: number): void;
  onTrip(trip: Trip): Promise<void>;
  onGuide(): void;
}) {
  const insets = useSafeAreaInsets();
  const [attach, setAttach] = useState(true);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [logNote, setLogNote] = useState('');
  const busy = useRef(false);
  const message = text.trim();
  const setNote = (note: string) => onPost((old) => ({ ...old, note }));
  const setSending = (sending: boolean) => onPost((old) => ({ ...old, sending }));

  // อ่านไว้ก่อน เพราะ Safari ยอมให้แชร์เฉพาะตอนที่เพิ่งแตะปุ่ม จะรออ่านตอนกดส่งไม่ได้
  const refresh = () => readLog().then(setEntries);
  useEffect(() => {
    refresh();
    loadFeedback().then((sent) => onPost((old) => ({ ...old, sent })), () => {});
    return () => setNote(''); // อ่านแล้ว กลับมาครั้งหน้าไม่ต้องขอบคุณซ้ำ
  }, []);

  /** จอเปลี่ยนตามเสมอ ถึงที่เก็บเต็มจนเขียนลงเครื่องไม่ได้ */
  function changeSent(change: (old: Feedback[]) => Feedback[]) {
    onPost((old) => ({ ...old, sent: change(old.sent) }));
    return changeFeedback(change);
  }

  /** ออกจากเครื่องแล้ว ล้างช่องพิมพ์ก่อนเก็บสำเนา ที่เก็บเกือบเต็มจะได้มีที่ว่าง */
  async function keep(letter: Feedback, thanks: string) {
    onSent(letter.text);
    setNote(thanks);
    await forgetCode();
    // กดส่งซ้ำหลังเน็ตช้า รหัสเดียวกันเก็บใบเดียว
    await changeSent((old) => [letter, ...old.filter(({ code }) => !code || code !== letter.code)]).catch(() =>
      setNote(`ส่งแล้ว แต่เก็บสำเนาไว้ในเครื่องไม่ได้ ${mood.cry}`),
    );
  }

  async function send() {
    if (!message || busy.current) return;
    busy.current = true;
    setSending(true);
    setNote('');
    try {
      const code = await codeFor(message);
      const lines = attach ? newestLines((await readLog()).map(line)) : '';
      await sendForm(formBody({ text: message, lines, from, code }));
      log('ส่งความคิดเห็นแล้ว');
      await keep({ t: Date.now(), text: message, code }, `ส่งแล้ว ขอบคุณนะ${sound} ${mood.love}${REPLIES && ' ถ้ามีคำตอบ จะขึ้นในประวัติความคิดเห็นข้างล่างนี้'}`);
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
        setNote('เครื่องนี้เปิดแผ่นแชร์ไม่ได้ เลยคัดลอกไว้ให้แล้ว เอาไปวางใน LINE ได้เลย 🐾');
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

  return (
    <ScrollView
      style={[styles.page, { paddingLeft: insets.left, paddingRight: insets.right }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <Text style={styles.title} accessibilityRole="header">
        บอก{pet.name}หน่อย {mood.hi}
      </Text>
      <Text style={styles.body}>เจออะไรแปลก หรืออยากได้อะไรเพิ่ม กระซิบมาเลย {mood.face}</Text>
      <View style={styles.guide}>
        <Text style={styles.small}>ใช้ตรงไหนไม่เป็น ลองเปิด</Text>
        <Small label="คู่มือ" emoji="📖" onPress={onGuide} />
      </View>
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
        <View style={styles.flex}>
          <Text style={styles.strong}>แนบบันทึกการทำงานไปด้วย 📎</Text>
          <Text style={styles.small}>มีแค่เหตุการณ์ในแอป ไม่มีตำแหน่งและรูป</Text>
        </View>
        <View style={[styles.track, attach && styles.trackOn]}>
          <View style={styles.thumb} />
        </View>
      </Pressable>
      <Pressable
        onPress={send}
        disabled={!message || sending}
        accessibilityRole="button"
        accessibilityLabel={sending ? 'กำลังส่ง' : 'ส่งความคิดเห็น'}
        style={({ pressed }) => [styles.send, (pressed || !message || sending) && styles.dim]}
      >
        <Text style={styles.sendText}>{sending ? 'กำลังส่ง…' : 'ส่งความคิดเห็น 💌'}</Text>
      </Pressable>
      <Text style={[styles.small, styles.told]}>ส่งถึงคนทำแอปผ่าน Google Form มีข้อความนี้ รุ่นแอป {attach ? 'ชนิดเครื่อง และบันทึกการทำงาน' : 'และชนิดเครื่อง'}</Text>
      <Small label="ส่งทาง LINE หรือแอปอื่น" onPress={share} disabled={!message || sending} />
      {note !== '' && (
        <View style={[styles.said, styles.middle]}>
          <MoodFace face={faceIn(note)} style={styles.face} />
          <Text style={styles.note} accessibilityLiveRegion="polite">
            {note}
          </Text>
        </View>
      )}

      <Letters sent={sent} onChange={changeSent} />

      {Platform.OS === 'web' && <Backup runs={runs} best={best} trip={trip} onRestore={onRestore} onBest={onBest} onTrip={onTrip} />}

      <Pressable
        onPress={() => {
          if (!open) refresh();
          setOpen(!open);
          setAsking(false);
          setLogNote('');
        }}
        accessibilityRole="button"
        aria-expanded={open}
        style={({ pressed }) => [styles.section, pressed && styles.dim]}
      >
        <Text style={[styles.heading, styles.flex]}>บันทึกการทำงาน 📒</Text>
        <Text style={styles.small}>{open ? 'ซ่อน' : 'ดู'}</Text>
      </Pressable>
      {open && (
        <View>
          {asking ? (
            <View style={styles.actions}>
              <Text style={[styles.strong, styles.flex]}>ล้างบันทึกทั้งหมดไหม{sound}</Text>
              <Small label="เก็บไว้" onPress={() => setAsking(false)} />
              <Small
                label="ล้างเลย"
                dark
                onPress={() => {
                  clearLog();
                  refresh();
                  setAsking(false);
                  setLogNote('');
                }}
              />
            </View>
          ) : entries.length > 0 ? (
            <View style={styles.actions}>
              <Small
                label="คัดลอก"
                onPress={() =>
                  copy(entries.map(line).join('\n')).then(
                    () => setLogNote('คัดลอกแล้ว 🐾'),
                    () => setLogNote('คัดลอกไม่ได้ ลองอีกครั้งนะ'),
                  )
                }
              />
              <Small label="ล้างบันทึก" onPress={() => setAsking(true)} />
              <Text style={styles.small} accessibilityLiveRegion="polite">
                {logNote}
              </Text>
            </View>
          ) : (
            <Text style={styles.small}>ยังไม่มีบันทึก {pet.name}นอนอยู่ 😴</Text>
          )}
          {[...entries].reverse().map((e, i) => (
            <View key={entries.length - i} style={styles.item}>
              <Text style={styles.small}>{when(e.t)}</Text>
              <Text style={styles.strong}>{e.event}</Text>
              {e.detail !== '' && <Text style={styles.small}>{e.detail}</Text>}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

/** ข้อความที่เคยส่งกับคำตอบ ถามหาคำตอบเมื่อเข้าแท็บนี้และเมื่อกางดู */
function Letters({ sent, onChange }: { sent: Feedback[]; onChange(change: (old: Feedback[]) => Feedback[]): Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState(''); // ประโยคเดียวบอกว่าคำตอบที่เห็นใหม่แค่ไหน
  const busy = useRef(false);
  const fresh = sent.filter((f) => f.unread).length;
  const badge = fresh > 0 && !open;

  async function ask() {
    if (!REPLIES || busy.current) return;
    busy.current = true;
    try {
      if (!(await loadFeedback()).some((f) => f.code)) return;
      setBox(`${pet.name}กำลังไปดูคำตอบ…`);
      const replies = await askReplies();
      setBox('คำตอบที่เพิ่งเขียนอาจช้าราว 5 นาที');
      await onChange((old) => withReplies(old, replies)).catch((error) => log('เก็บคำตอบไม่ได้', error));
    } catch (error) {
      log('ดึงคำตอบไม่ได้', error);
      setBox('ตอนนี้ดึงคำตอบใหม่ไม่ได้ ที่เห็นคือเท่าที่รู้ล่าสุด');
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    ask();
  }, []);

  useEffect(() => {
    // จดลงเครื่องว่าเห็นแล้ว แต่ป้าย "ใหม่" บนจอค้างไว้จนกว่าจะพับ จะได้หาเจอว่าใบไหน
    if (open && fresh) changeFeedback(allRead).catch(() => {});
  }, [open, sent]);

  return (
    <View>
      <Pressable
        onPress={() => {
          if (open) onChange(allRead).catch(() => {});
          else ask();
          setOpen(!open);
        }}
        accessibilityRole="button"
        aria-expanded={open}
        style={({ pressed }) => [styles.section, pressed && styles.dim]}
      >
        {/* จอ 320 ใส่ทั้งอีโมจิกับป้ายแล้วตกบรรทัด */}
        <Text style={[styles.heading, styles.flex]}>ประวัติความคิดเห็น{badge ? '' : ' 💌'}</Text>
        {badge ? <Text style={styles.fresh}>คำตอบใหม่ {fresh}</Text> : <Text style={styles.small}>{open ? 'ซ่อน' : 'ดู'}</Text>}
      </Pressable>
      {open && (
        <View>
          {box !== '' && (
            <Text style={styles.small} accessibilityLiveRegion="polite">
              {box}
            </Text>
          )}
          {!sent.length && <Text style={styles.small}>ยังไม่เคยส่งอะไรมา {pet.name}รออ่านอยู่นะ</Text>}
          {sent.map((f, i) => (
            <View key={sent.length - i} style={styles.item}>
              <Text style={styles.small}>{when(f.t)}</Text>
              <Text style={styles.body}>{f.text}</Text>
              {f.reply ? (
                <View style={styles.reply}>
                  <View style={styles.replyHead}>
                    <Text style={styles.strong}>คำตอบจากคนทำแอป</Text>
                    {f.unread && <Text style={styles.fresh}>ใหม่</Text>}
                  </View>
                  <Text style={styles.body}>{f.reply}</Text>
                </View>
              ) : (
                REPLIES !== '' && <Text style={styles.state}>{stateOf(f)}</Text>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function stateOf({ code, reply, shared, lost }: Feedback) {
  if (reply !== undefined) return `คนทำแอปได้รับแล้ว ยังไม่มีคำตอบ ${mood.rest}`;
  if (!code || shared) return 'ส่งทางแอปอื่น คำตอบจึงไม่ขึ้นที่นี่';
  return lost ? `ยังไม่เห็นในกล่องของคนทำแอป ${mood.cry} อาจไปไม่ถึง คัดลอกข้อความนี้ไปส่งใหม่ได้เลย` : 'ส่งแล้ว ยังไม่เห็นในกล่องของคนทำแอป รอสักครู่';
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
  if (added || more) {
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
    added ? ` · แบบของฉันกลับมา ${added} แบบ` : more ? ' · ดาว โน้ต และรูปสติกเกอร์กลับมาแล้ว' : '',
    left ? ` · อีก ${left} แบบยังไม่เข้า เพราะแบบของฉันครบ ${MOST_MINE} แบบแล้ว` : '',
  ].join('');
}

/** ก้าวบนลู่กับน้องที่เลือก เครื่องที่มีของตัวเองแล้วไม่ไปเปลี่ยนให้ คืนประโยคต่อท้าย */
async function restoreOwn({ step, walk, pet: id }: Own) {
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
  return said;
}

/** รอบวิ่งมีอยู่ในเครื่องนี้ที่เดียว ไฟล์สำรองคือทางเดียวที่จะได้คืนถ้าแอปถูกลบ */
function Backup({ runs, best, trip, onRestore, onBest, onTrip }: { runs: Run[]; best: number; trip: Trip; onRestore: Restore; onBest(meters: number): void; onTrip(trip: Trip): Promise<void> }) {
  const [note, setNote] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  // อ่านไว้ก่อนแตะ Safari ยอมให้แชร์เฉพาะตอนที่เพิ่งแตะ · null คือยังอ่านไม่เสร็จ
  const [extras, setExtras] = useState<Extras | null>(null);
  const [stride, setStride] = useState<Stride>({});
  const [lost, setLost] = useState(false); // อ่านแบบหรือรูปสติกเกอร์ไม่ได้ ต้องบอกว่าไฟล์ไม่ครบ
  const mine = extras?.library.mine.length ?? 0;

  async function read() {
    const fail = (error: unknown) => {
      log('อ่านแบบของฉันไม่ได้', error);
      setLost(true);
      return undefined;
    };
    setLost(false);
    const [library = EMPTY, { cutouts, trouble }, treadmill] = await Promise.all([loadLibrary(PET_IDS).catch(fail), loadCutouts(), loadTreadmill().catch(() => null)]);
    if (trouble) fail(trouble);
    setStride({ step: treadmill?.step, walk: treadmill?.walk });
    setExtras({ library, cutouts });
  }
  useEffect(() => {
    read();
  }, []);

  async function backup() {
    setNote('');
    const now = Date.now();
    const file = new File([packRuns(runs, now, extras!, trip, { best, ...stride, pet: ownPet() ?? undefined })], `calico-run-backup-${localInput(now).slice(0, 10)}.json`, { type: 'application/json' });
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
    // เลือกเส้นไว้ในเครื่องนี้แล้วไม่ไปเปลี่ยนให้
    const saved = unpackTrip(text);
    if (saved && isFirstTrip(trip)) await onTrip(saved);
    if (!fresh.length) setNote(`ไฟล์นี้ไม่มีรอบใหม่ให้กู้ รอบในเครื่องอยู่ครบเหมือนเดิม ${mood.face}${more}`);
    else if (count === fresh.length) setNote(`กู้กลับมาแล้ว ${count} รอบ${sound} ${mood.love}${more}`);
    else setNote(`${mood.cry} ที่เก็บในเครื่องเต็ม กู้ได้ ${count} จาก ${fresh.length} รอบ ไฟล์สำรองยังใช้ได้ เก็บไว้ก่อนนะ${more}`);
  }

  return (
    <View style={styles.backup}>
      <Text style={styles.heading} accessibilityRole="header">
        กันรอบวิ่งหาย 🛟
      </Text>
      <Text style={styles.small}>
        {forDevice({
          ios: 'ลบไอคอนแอปจากหน้าจอโฮม',
          iosChrome: 'ลบไอคอนแอปจากหน้าจอโฮม หรือลบข้อมูลการท่องเว็บใน Chrome ',
          android: 'ลบข้อมูลการท่องเว็บใน Chrome ',
        })}
        แล้วรอบวิ่งจะหายหมด สำรองเป็นไฟล์ไว้ ถึงหายก็กู้กลับมาได้{sound}
      </Text>
      <Text style={styles.small}>ในไฟล์มีเส้นทางที่วิ่ง เส้นทางรถไฟกับน้องที่เลือก ก้าวบนลู่ แบบของฉันพร้อมรูปสติกเกอร์ ดาว และโน้ต ส่งให้เฉพาะคนที่ไว้ใจ ส่วนรูปถ่ายและการ์ดที่แต่งไว้ไม่อยู่ในไฟล์</Text>
      <View style={[styles.actions, styles.backupActions]}>
        <Small label="สำรองรอบวิ่ง" emoji="📦" onPress={backup} disabled={!extras || !(runs.length || mine)} />
        <Small label="กู้รอบวิ่ง" emoji="🛟" onPress={() => picker.current?.click()} disabled={!extras} />
      </View>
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
      {note !== '' && (
        <View style={styles.said}>
          <MoodFace face={faceIn(note)} style={styles.face} />
          <Text style={[styles.strong, styles.shrink]} accessibilityLiveRegion="polite">
            {note}
          </Text>
        </View>
      )}
    </View>
  );
}

function Small({ label, emoji, onPress, dark = false, disabled = false }: {
  label: string;
  emoji?: string;
  onPress(): void;
  dark?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.smallButton, dark && styles.darkButton, (pressed || disabled) && styles.dim]}
    >
      <Text style={[styles.strong, dark && styles.darkText]}>{emoji ? `${label} ${emoji}` : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  content: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 24 },
  flex: { flex: 1 },
  title: { fontFamily: font.textBold, fontSize: 28, lineHeight: 44, color: color.soot },
  body: { fontFamily: font.text, fontSize: 16, lineHeight: 26, color: color.soot },
  small: { fontFamily: font.text, fontSize: 14, lineHeight: 22, color: color.ash },
  strong: { fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.soot },
  // ตัวหนังสือในช่องพิมพ์เล็กกว่า 16 แล้ว Safari จะซูมหน้าเอง
  input: {
    minHeight: 150,
    marginTop: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: color.line,
    borderRadius: 20,
    textAlignVertical: 'top',
    fontFamily: font.text,
    fontSize: 17,
    lineHeight: 26,
    color: color.soot,
  },
  guide: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  attach: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, marginTop: 12 },
  track: { width: 52, height: 32, borderRadius: 16, padding: 3, backgroundColor: color.line, alignItems: 'flex-start' },
  trackOn: { backgroundColor: color.soot, alignItems: 'flex-end' },
  thumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: color.fur },
  send: {
    minHeight: 60,
    marginTop: 12,
    borderRadius: 20,
    backgroundColor: color.ginger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  told: { marginVertical: 8 },
  sendText: { fontFamily: font.textBold, fontSize: 22, lineHeight: 34, color: color.soot },
  dim: { opacity: 0.5 },
  said: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  middle: { marginTop: 8, justifyContent: 'center' },
  face: { width: 72, height: 72 },
  shrink: { flexShrink: 1 },
  note: { flexShrink: 1, textAlign: 'center', fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.soot },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  heading: { fontFamily: font.textBold, fontSize: 20, lineHeight: 32, color: color.soot },
  backup: { gap: 4, marginTop: 24, paddingTop: 12, borderTopWidth: 1, borderTopColor: color.line },
  backupActions: { marginTop: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 },
  smallButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: color.padSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkButton: { backgroundColor: color.soot },
  darkText: { color: color.fur },
  fresh: { paddingHorizontal: 10, borderRadius: 12, overflow: 'hidden', backgroundColor: color.ginger, fontFamily: font.textBold, fontSize: 14, lineHeight: 26, color: color.soot },
  state: { fontFamily: font.textMed, fontSize: 14, lineHeight: 22, color: color.ash },
  reply: { marginTop: 6, padding: 12, borderRadius: 14, backgroundColor: color.padSoft },
  replyHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.line },
});
