import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import app from '../app.json';
import { packRuns, unpackRuns } from './backup';
import { localInput } from './cardDetails';
import { download } from './download';
import { COLUMN } from './layout';
import { clearLog, log, readLog, type Entry } from './log';
import { loadFeedback, saveFeedback, type Feedback } from './store';
import { mood, pet, sound } from './pets';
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

export function FeedbackScreen({ text, onText, runs, onRestore, onGuide }: {
  text: string;
  onText(text: string): void;
  runs: Run[];
  onRestore: Restore;
  onGuide(): void;
}) {
  const insets = useSafeAreaInsets();
  const [attach, setAttach] = useState(true);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState<Feedback[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [logNote, setLogNote] = useState('');
  const busy = useRef(false);
  const message = text.trim();

  // อ่านไว้ก่อน เพราะ Safari ยอมให้แชร์เฉพาะตอนที่เพิ่งแตะปุ่ม จะรออ่านตอนกดส่งไม่ได้
  const refresh = () => readLog().then(setEntries);
  useEffect(() => {
    refresh();
    loadFeedback().then(setSent, () => {});
  }, []);

  async function send() {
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
    onText('');
    setNote(`ส่งแล้ว ขอบคุณนะ${sound} ${mood.love}`);
    try {
      const list = [{ t: Date.now(), text: message }, ...(await loadFeedback())];
      await saveFeedback(list);
      setSent(list.slice(0, 50));
    } catch {
      setNote('ส่งแล้ว แต่เก็บสำเนาไว้ในเครื่องไม่ได้');
    }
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
        multiline
        maxLength={1000}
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
        disabled={!message}
        accessibilityRole="button"
        accessibilityLabel="ส่งความคิดเห็น"
        style={({ pressed }) => [styles.send, (pressed || !message) && styles.dim]}
      >
        <Text style={styles.sendText}>ส่งความคิดเห็น 💌</Text>
      </Pressable>
      {note !== '' && (
        <Text style={styles.note} accessibilityLiveRegion="polite">
          {note}
        </Text>
      )}

      {Platform.OS === 'web' && <Backup runs={runs} onRestore={onRestore} />}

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

      {sent.length > 0 && (
        <>
          <Text style={[styles.heading, styles.sentHeading]} accessibilityRole="header">
            จดหมายที่เคยส่ง 💌
          </Text>
          {sent.map((f, i) => (
            <View key={sent.length - i} style={styles.item}>
              <Text style={styles.small}>{when(f.t)}</Text>
              <Text style={styles.body}>{f.text}</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

/** รอบวิ่งมีอยู่ในเครื่องนี้ที่เดียว ไฟล์สำรองคือทางเดียวที่จะได้คืนถ้าแอปถูกลบ */
function Backup({ runs, onRestore }: { runs: Run[]; onRestore: Restore }) {
  const [note, setNote] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  async function backup() {
    setNote('');
    const now = Date.now();
    const file = new File([packRuns(runs, now)], `calico-run-backup-${localInput(now).slice(0, 10)}.json`, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else download(file);
      log('สำรองรอบวิ่ง', `${runs.length} รอบ`);
      setNote(`สำรองแล้ว ${runs.length} รอบ ${mood.love} เก็บไฟล์ไว้ในที่ที่หาเจอนะ`);
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') return;
      log('สำรองรอบวิ่งไม่ได้', error);
      setNote(`สำรองไม่ได้ ${mood.cry} รอบวิ่งยังอยู่ครบ ลองอีกครั้งนะ`);
    }
  }

  async function restore(file: File) {
    const fresh = unpackRuns(await file.text().catch(() => ''), runs);
    if (!fresh) return setNote(`${mood.shock} ไฟล์นี้ไม่ใช่ไฟล์สำรองรอบวิ่ง เลือกไฟล์ที่ชื่อขึ้นต้นด้วย calico-run-backup นะ`);
    if (!fresh.length) return setNote(`ไฟล์นี้ไม่มีรอบใหม่ให้กู้ รอบในเครื่องอยู่ครบเหมือนเดิม ${mood.face}`);
    const count = await onRestore(fresh);
    log('กู้รอบวิ่ง', `${count} จาก ${fresh.length} รอบ`);
    if (count === fresh.length) setNote(`กู้กลับมาแล้ว ${count} รอบ${sound} ${mood.love}`);
    else setNote(`${mood.cry} ที่เก็บในเครื่องเต็ม กู้ได้ ${count} จาก ${fresh.length} รอบ ไฟล์สำรองยังใช้ได้ เก็บไว้ก่อนนะ`);
  }

  return (
    <View style={styles.backup}>
      <Text style={styles.heading} accessibilityRole="header">
        กันรอบวิ่งหาย 🛟
      </Text>
      <Text style={styles.small}>ลบไอคอนแอปจากหน้าจอโฮมแล้วรอบวิ่งจะหายหมด สำรองเป็นไฟล์ไว้ ถึงหายก็กู้กลับมาได้{sound}</Text>
      <Text style={styles.small}>ในไฟล์มีเส้นทางที่วิ่ง ส่งให้เฉพาะคนที่ไว้ใจ ส่วนรูปและการ์ดที่แต่งไว้ไม่อยู่ในไฟล์</Text>
      <View style={[styles.actions, styles.backupActions]}>
        <Small label="สำรองรอบวิ่ง" emoji="📦" onPress={backup} disabled={!runs.length} />
        <Small label="กู้รอบวิ่ง" emoji="🛟" onPress={() => picker.current?.click()} />
      </View>
      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        aria-label="ไฟล์สำรองรอบวิ่ง"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // เลือกไฟล์เดิมซ้ำได้
          if (file) restore(file);
        }}
      />
      {note !== '' && (
        <Text style={styles.strong} accessibilityLiveRegion="polite">
          {note}
        </Text>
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
  sendText: { fontFamily: font.textBold, fontSize: 22, lineHeight: 34, color: color.soot },
  dim: { opacity: 0.5 },
  note: { marginTop: 8, textAlign: 'center', fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.soot },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  heading: { fontFamily: font.textBold, fontSize: 20, lineHeight: 32, color: color.soot },
  sentHeading: { marginTop: 24 },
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
  item: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.line },
});
