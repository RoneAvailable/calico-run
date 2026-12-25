import { memo, useCallback, useState, type ReactNode } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './back';
import { Button } from './Button';
import { STICKERS } from './StickerLayer';
import { withKcal } from './stickers';
import { cardDetails, type Show } from './cardDetails';
import type { Cutout } from './cardStore';
import { Chip, Chips } from './Chips';
import { Icon } from './Icon';
import { kmLeft, lockText } from './journey';
import { COLUMN, useLayout } from './layout';
import {
  ALL,
  editMine,
  FEW,
  GROUPS,
  inGroup,
  isMine,
  LONGEST_NAME,
  LONGEST_NOTE,
  MOST_MINE,
  nameProblem,
  ordered,
  rate,
  search,
  seasonCard,
  shortList,
  tidyName,
  unrate,
  type Change,
  type Library,
  type Mine,
  type Named,
  type Order,
  type Rating,
} from './library';
import { log } from './log';
import { mood, sound } from './pets';
import type { RecordKind } from './records';
import { TEMPLATES, type Template } from './templates';
import { color, input, radius, space, thai } from './theme';
import { hasRoute, type Run } from './track';

/** แบบหนึ่งอันในรายการ แบบของฉันคือแบบ "จัดเอง" ที่มีการจัดวางติดมาด้วย */
export type Item = Named & { template: Template; mine?: Mine };

const RING = 94; // กรอบรูปย่อรวมขอบ

const Thumb = memo(function Thumb({ item, run, records, when, show, temp, kcal, uri, cutouts, selected, left, fresh, rating, width = RING, onSelect }: {
  item: Item;
  run: Run;
  records: RecordKind[];
  when: string;
  show: Show;
  temp: string;
  kcal: string;
  uri?: string;
  cutouts: Cutout[];
  selected: boolean;
  left: number; // เมตรที่ยังขาด 0 คือใช้ได้แล้ว
  fresh: boolean; // ปลดล็อกจากรอบนี้
  rating?: Rating;
  width?: number; // กว้างกว่ากรอบคืออยู่ในหน้ารวม มีที่ให้ชื่อเต็มกับโน้ต
  onSelect(item: Item): void;
}) {
  const { name, mine, template } = item;
  const roomy = width > RING;
  const stars = rating?.stars ?? 0;
  const togo = `อีก ${kmLeft(left)} กม.`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`แบบ${name}${left ? ` ยังล็อกอยู่ ${togo}` : ''}${stars ? ` ${stars} ดาว` : ''}`}
      accessibilityState={{ selected }}
      aria-pressed={selected}
      onPress={() => onSelect(item)}
      style={({ pressed }) => [styles.thumb, { width }, pressed && styles.dim]}
    >
      <View style={[styles.ring, selected && { borderColor: color.soot }]}>
        <View style={styles.card}>
          <template.Card
            run={run}
            records={records}
            kcal={kcal}
            title=""
            place=""
            {...cardDetails(when, mine?.show ?? show, temp, run.period?.name)}
            layout={template.stickers && { stickers: withKcal(mine?.stickers ?? STICKERS, !!kcal), cutouts }}
            pictured={!!uri}
            photo={uri ? <Image source={{ uri }} style={styles.fill} /> : <View style={[styles.fill, { backgroundColor: color.pad }]} />}
            width={84}
            height={105}
          />
          {left > 0 && (
            <View style={styles.lock}>
              <Text style={styles.lockIcon}>🔒</Text>
            </View>
          )}
        </View>
        {fresh && <Text style={styles.fresh}>ใหม่ 🎁</Text>}
      </View>
      <Text numberOfLines={roomy ? 2 : 1} style={[thai.fine, styles.center, selected && { color: color.soot }]}>
        {left && !roomy ? togo : name}
      </Text>
      {roomy && (left > 0 || stars > 0) && <Text style={thai.fine}>{left ? togo : '⭐'.repeat(stars)}</Text>}
      {roomy && rating?.note.trim() ? (
        <Text numberOfLines={3} style={[thai.fine, styles.center]}>
          {rating.note.trim()}
        </Text>
      ) : null}
    </Pressable>
  );
});

type Tell = (note: { text: string }) => void;

/** แถวแบบใต้การ์ด ท้ายแถวเปิดหน้ารวมทุกแบบ */
export function TemplatePicker({ items, chosen, library, onChoose, onSend, tell, total, before, run, records, when, show, temp, kcal, uri, cutouts }: {
  items: Item[];
  chosen: Item;
  library: Library;
  onChoose(item: Item): void;
  onSend(): void;
  tell: Tell;
  total: number; // เมตรที่เคยวิ่งมาทั้งหมด รวมรอบที่ลบแล้ว
  before: number; // ก่อนรอบนี้
  run: Run;
  records: RecordKind[];
  when: string;
  show: Show;
  temp: string;
  kcal: string;
  uri?: string;
  cutouts: Cutout[];
}) {
  const [open, setOpen] = useState(false);
  const left = ({ template }: Item) => Math.max(0, (template.unlockAt ?? 0) * 1000 - total);
  const fresh = ({ template }: Item) => {
    const at = (template.unlockAt ?? 0) * 1000;
    return !run.period && at > before && at <= before + run.distance;
  };
  // เรียงครั้งเดียวตอนเปิดการ์ด แถวจะได้ไม่สลับที่ใต้นิ้ว
  const [row, setRow] = useState(() => shortList(items.filter((item) => !left(item)), library, hasRoute(run), [...items.filter(fresh).map(({ key }) => key), seasonCard() ?? '']).map(({ key }) => key));
  if (!row.includes(chosen.key)) setRow([chosen.key, ...row].slice(0, FEW)); // แบบที่ใส่อยู่ต้องเห็นเสมอ
  const shown = row.flatMap((key) => items.find((item) => item.key === key) ?? []);
  const [next] = items.filter((item) => left(item) && item !== chosen).sort((a, b) => left(a) - left(b));

  const why = (item: Item) => (left(item) ? lockText({ km: item.template.unlockAt!, name: item.name }, total) + sound : '');
  const pick = useCallback((item: Item) => (left(item) ? tell({ text: why(item) }) : onChoose(item)), [onChoose, total]);

  const thumb = (item: Item, onSelect: (item: Item) => void, width?: number) => (
    <Thumb
      key={item.key}
      item={item}
      run={run}
      records={records}
      when={when}
      show={show}
      temp={temp}
      kcal={kcal}
      uri={uri}
      cutouts={cutouts}
      selected={item.key === chosen.key}
      left={left(item)}
      fresh={fresh(item)}
      rating={library.ratings[item.key]}
      width={width}
      onSelect={onSelect}
    />
  );

  return (
    // ตัวทำรูปโคลนทั้งหน้าก่อนวาด ข้ามรูปย่อไปเลย มีแบบของฉันเต็ม Safari เคยช้าลงสี่เท่า
    <View {...({ dataSet: { html2canvasIgnore: true } } as object)}>
      <Chips name="แบบการ์ด" shown={[chosen.key, ...row].join()} style={styles.thumbs}>
        {shown.map((item) => thumb(item, pick))}
        {next && thumb(next, pick)}
        <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={({ pressed }) => [styles.thumb, { width: RING }, pressed && styles.dim]}>
          <View style={[styles.ring, styles.all]}>
            <Icon name="search" />
          </View>
          <Text style={[thai.fine, { color: color.soot }]}>ดูทั้งหมด</Text>
        </Pressable>
      </Chips>
      {open && <Everything items={items} library={library} why={why} thumb={thumb} onChoose={onChoose} onSend={onSend} onClose={() => setOpen(false)} />}
    </View>
  );
}

const CANNOT_KEEP = `${mood.shock} เก็บลงเครื่องไม่ได้ ที่ว่างอาจเต็ม ยังใช้ต่อได้จนกว่าจะปิดแอป`;

type Care = { item: Item; change(next: Change): Promise<void>; tell: Tell };

/** ให้ดาวกับเขียนโน้ตถึงแบบที่ใส่อยู่ */
export function Rate({ item, rating, change, tell }: Care & { rating?: Rating }) {
  const [noting, setNoting] = useState(false);
  const save = (next: Change) => change(next).catch(() => tell({ text: CANNOT_KEEP }));
  function give(stars: number) {
    log('ให้ดาว', `${item.mine ? 'แบบของฉัน' : `แบบ${item.name}`} · ${stars} ดาว`); // ชื่อที่ผู้ใช้ตั้งเองห้ามลง log
    save(rate(item.key, { stars }));
  }
  return (
    <View>
      <Text style={thai.label}>ให้ดาวแบบนี้</Text>
      <View style={styles.rate}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`ให้ ${n} ดาว`} aria-pressed={n === rating?.stars} onPress={() => give(n)} style={({ pressed }) => [styles.star, pressed && styles.dim]}>
            <Text style={styles.starText}>{n <= (rating?.stars ?? 0) ? '⭐' : '☆'}</Text>
          </Pressable>
        ))}
      </View>
      {rating && (
        <View style={styles.links}>
          <Button rank="link" label={rating.note ? 'แก้โน้ต' : 'เขียนโน้ต'} onPress={() => setNoting(!noting)} />
          <Button
            rank="link"
            label={rating.note ? 'เอาดาวกับโน้ตออก' : 'เอาดาวออก'}
            onPress={() => {
              setNoting(false);
              log('เอาดาวออก', item.mine ? 'แบบของฉัน' : `แบบ${item.name}`);
              save(unrate(item.key));
            }}
          />
        </View>
      )}
      {rating && noting && (
        <>
          <TextInput
            autoFocus
            accessibilityLabel="โน้ตของแบบนี้"
            value={rating.note}
            onChangeText={(note) => save(rate(item.key, { note }))}
            multiline
            maxLength={LONGEST_NOTE}
            placeholder={`ชอบตรงไหน อยากให้แก้อะไร จดไว้เลย${sound}`}
            placeholderTextColor={color.ash}
            style={[input, styles.note]}
          />
          <Text style={[thai.fine, { textAlign: 'right' }]}>
            {rating.note.length}/{LONGEST_NOTE}
          </Text>
        </>
      )}
    </View>
  );
}

/** ปุ่มของแบบ "จัดเอง" และแบบของฉันที่ใส่อยู่ */
export function Arrange({ item, items, changed, moved, undoable, change, tell, onAdd, onUpdate, onRemove, onReset, onUndo }: Care & {
  items: Item[];
  changed: boolean; // ขยับอะไรไปจากแบบของฉันที่ใส่อยู่
  moved: boolean; // ชิ้นบนการ์ดไม่เหมือนแบบเดิม
  undoable: boolean; // กลับเป็นแบบเดิมไปแล้ว ที่จัดไว้ยังเอาคืนได้
  onAdd(name: string): void;
  onUpdate(): void;
  onRemove(): void;
  onReset(): void;
  onUndo(): void;
}) {
  const [ask, setAsk] = useState<'new' | 'rename' | 'remove' | 'update' | null>(null);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const start = (what: 'new' | 'rename') => {
    if (what === 'new' && items.filter(({ key }) => isMine(key)).length >= MOST_MINE) return tell({ text: `แบบของฉันครบ ${MOST_MINE} แบบแล้ว ลบอันที่ไม่ใช้สักอันก่อนนะ${sound}` });
    setAsk(what);
    setName(what === 'rename' ? item.name : '');
    setProblem('');
  };
  function submit() {
    // แบบของการ์ดสรุปไม่อยู่ใน items ของรอบธรรมดา ชื่อก็ยังซ้ำไม่ได้
    const others = [...TEMPLATES, ...items.filter((other) => ask === 'new' || other !== item)];
    const bad = nameProblem(name, others.map((other) => other.name));
    if (bad) return setProblem(bad);
    setAsk(null);
    const kept = tidyName(name);
    if (ask === 'new') return onAdd(kept);
    change(editMine(item.key, { name: kept })).then(
      () => tell({ text: `เปลี่ยนชื่อเป็น "${kept}" แล้ว ${mood.love}` }),
      () => tell({ text: CANNOT_KEEP }),
    );
  }
  if (ask === 'remove' || ask === 'update') {
    const [question, yes, go] =
      ask === 'remove'
        ? ([`ลบแบบ "${item.name}" เลยไหม${sound} ดาวกับโน้ตของแบบนี้จะหายไปด้วย ส่วนการ์ดที่ทำไว้แล้วยังเหมือนเดิม`, 'ลบเลย', onRemove] as const)
        : ([`บันทึกทับแบบ "${item.name}" เลยไหม${sound} หน้าตาเดิมของแบบนี้จะหายไป`, 'บันทึกทับ', onUpdate] as const);
    return (
      <View>
        <Text style={thai.body}>{question}</Text>
        <View style={styles.links}>
          <Button rank="link" label="เก็บไว้" onPress={() => setAsk(null)} />
          <Button
            rank="link"
            label={yes}
            onPress={() => {
              setAsk(null);
              go();
            }}
          />
        </View>
      </View>
    );
  }
  if (ask) {
    return (
      <View>
        <TextInput
          autoFocus
          accessibilityLabel="ชื่อแบบของฉัน"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setProblem('');
          }}
          onSubmitEditing={submit}
          maxLength={LONGEST_NAME}
          placeholder="ตั้งชื่อ เช่น วิ่งเช้ากับน้อง"
          placeholderTextColor={color.ash}
          returnKeyType="done"
          style={input}
        />
        {/* บรรทัดเดียวกันเสมอ ปุ่มข้างล่างจึงไม่ขยับ */}
        <Text accessibilityLiveRegion="polite" style={[thai.fine, problem !== '' && { color: color.soot }]}>
          {problem || 'เก็บแค่การจัดวางกับสติกเกอร์ ไม่เก็บรูปถ่ายและข้อความ'}
        </Text>
        <View style={styles.links}>
          <Button rank="link" label="ไม่เอา" onPress={() => setAsk(null)} />
          <Button rank="link" label="เก็บเลย" onPress={submit} />
        </View>
      </View>
    );
  }
  return (
    <View style={styles.links}>
      {/* อยู่หน้าสุดเสมอ ปุ่มอื่นหายไปตอนกลับเป็นแบบเดิม ที่เดิมใต้นิ้วจึงยังเป็นปุ่มเอาคืน */}
      {undoable && <Button rank="link" label="เอาที่จัดไว้คืน" onPress={onUndo} />}
      {moved && <Button rank="link" label="กลับเป็นแบบเดิม" onPress={onReset} />}
      {item.mine && changed && <Button rank="link" label="บันทึกทับแบบนี้" onPress={() => setAsk('update')} />}
      <Button rank="link" label="เก็บเป็นแบบของฉัน" onPress={() => start('new')} />
      {item.mine && <Button rank="link" label="เปลี่ยนชื่อ" onPress={() => start('rename')} />}
      {item.mine && <Button rank="link" label="ลบแบบนี้" onPress={() => setAsk('remove')} />}
    </View>
  );
}

/** ทุกแบบในหน้าเดียว แยกหมวด ค้น และเรียงได้ */
function Everything({ items, library, why, thumb, onChoose, onSend, onClose }: {
  items: Item[];
  library: Library;
  why(item: Item): string; // เหตุที่ยังล็อก ใช้ได้แล้วคืน ''
  thumb(item: Item, onSelect: (item: Item) => void, width: number): ReactNode;
  onChoose(item: Item): void;
  onSend(): void;
  onClose(): void;
}) {
  const insets = useSafeAreaInsets();
  useBack(onClose);
  const { width, wide } = useLayout();
  const [words, setWords] = useState('');
  const [group, setGroup] = useState(ALL);
  const [by, setBy] = useState<Order | null>(null);
  const [locked, setLocked] = useState('');
  const page = Math.min(width - insets.left - insets.right, wide ? 900 : COLUMN) - 32;
  const cell = Math.floor(page / Math.floor(page / (RING + 1)));
  const found = ordered(inGroup(search(items, words), group, library), by, library);
  // ยังไม่มีอะไรให้เรียง ก็ไม่ต้องมีชิปเรียง
  const rated = Object.keys(library.ratings).length > 0;
  const used = Object.keys(library.uses).length > 0;
  const pick = useCallback(
    (item: Item) => {
      setLocked(why(item));
      if (why(item)) return;
      onChoose(item);
      onClose();
    },
    [onChoose],
  );
  return (
    <Modal onRequestClose={onClose}>
      <View style={[styles.page, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
        <View style={[styles.head, styles.column, { width: page }]}>
          <Text accessibilityRole="header" style={[thai.title, styles.fill]}>แบบการ์ดทั้งหมด</Text>
          <Button rank="link" label="ปิด" onPress={onClose} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[styles.column, { width: page, gap: space.control, paddingBottom: insets.bottom + 24 }]}>
          <View>
            <TextInput
              accessibilityLabel="ค้นหาแบบการ์ด"
              value={words}
              onChangeText={setWords}
              placeholder="ค้นหา เช่น ตั๋ว หรือ ticket"
              placeholderTextColor={color.ash}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              style={[input, { paddingLeft: 44 }]}
            />
            <View style={styles.glass}>
              <Icon name="search" size={20} color={color.ash} />
            </View>
          </View>
          <View style={styles.chips}>
            {GROUPS.filter((name) => inGroup(items, name, library).length).map((name) => (
              <Chip key={name} label={name} selected={name === group} onPress={() => setGroup(name)} />
            ))}
          </View>
          {(rated || used) && (
            <View style={styles.sorts}>
              {rated && <Chip label="ดาวเยอะก่อน" selected={by === 'stars'} onPress={() => setBy(by === 'stars' ? null : 'stars')} />}
              {used && <Chip label="ใช้ล่าสุดก่อน" selected={by === 'recent'} onPress={() => setBy(by === 'recent' ? null : 'recent')} />}
            </View>
          )}
          <View style={styles.grid}>{found.map((item) => thumb(item, pick, cell))}</View>
          {!found.length && <Text style={thai.body}>ไม่เจอแบบนี้ {mood.cry} ลองคำอื่นดูนะ{sound}</Text>}
          {rated && (
            <View>
              <Text style={thai.fine}>ดาวกับโน้ตอยู่ในเครื่องนี้เท่านั้น จะส่งก็อ่านก่อนได้{sound}</Text>
              <Button rank="link" label="ส่งให้คนทำแอป" onPress={onSend} style={styles.start} />
            </View>
          )}
        </ScrollView>
        {/* อยู่นอกส่วนที่เลื่อน แตะแบบล่างสุดก็ยังเห็น */}
        {locked !== '' && (
          <Text role="alert" style={[thai.label, styles.foot, { paddingBottom: insets.bottom + 10 }]}>
            {locked}
          </Text>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  dim: { opacity: 0.5 },
  center: { textAlign: 'center' },
  start: { alignSelf: 'flex-start' },
  head: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.inside },
  thumbs: { paddingTop: 6 },
  thumb: { alignItems: 'center' },
  ring: { padding: 3, borderWidth: 2, borderRadius: radius.box, borderColor: color.line },
  all: { width: RING, height: 115, alignItems: 'center', justifyContent: 'center' },
  card: { width: 84, height: 105, borderRadius: 7, overflow: 'hidden', backgroundColor: color.fur },
  lock: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color.fur}B3` },
  lockIcon: { fontSize: 28, lineHeight: 40 },
  fresh: { ...thai.fine, position: 'absolute', top: -6, right: -6, overflow: 'hidden', paddingHorizontal: space.inside, borderRadius: 11, backgroundColor: color.ginger, color: color.soot },
  rate: { flexDirection: 'row', marginLeft: -9 }, // ดาวดวงแรกตรงกับขอบข้อความ
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  starText: { fontSize: 26, lineHeight: 36, color: color.ash },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  note: { height: 104, paddingVertical: 12, lineHeight: 26, textAlignVertical: 'top' },
  page: { flex: 1, backgroundColor: color.fur },
  column: { alignSelf: 'center' },
  glass: { position: 'absolute', left: 14, top: 14, pointerEvents: 'none' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.inside },
  sorts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.inside, marginTop: -space.inside },
  foot: { paddingHorizontal: space.edge, paddingTop: 10, borderTopWidth: 1, borderColor: color.line },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
});
