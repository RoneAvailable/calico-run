import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './back';
import { cardDetails, type Show } from './cardDetails';
import type { Cutout } from './cardStore';
import { Chip, Chips } from './Chips';
import { kmLeft, STATIONS } from './journey';
import { COLUMN, useLayout } from './layout';
import {
  ALL,
  editMine,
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
import { color, font } from './theme';
import type { Run } from './track';

/** แบบหนึ่งอันในรายการ แบบของฉันคือแบบ "จัดเอง" ที่มีการจัดวางติดมาด้วย */
export type Item = Named & { template: Template; mine?: Mine };

const RING = 94; // กรอบรูปย่อรวมขอบ
const ONLY_HERE = 'ดาวกับโน้ตอยู่ในเครื่องนี้เท่านั้น';

const Thumb = memo(function Thumb({ item, run, records, when, show, temp, uri, cutouts, selected, left, fresh, rating, width = RING, onSelect }: {
  item: Item;
  run: Run;
  records: RecordKind[];
  when: string;
  show: Show;
  temp: string;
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`แบบ${name}${left ? ` ยังล็อกอยู่ อีก ${kmLeft(left)} กม.` : ''}${stars ? ` ${stars} ดาว` : ''}`}
      accessibilityState={{ selected }}
      aria-pressed={selected}
      onPress={() => onSelect(item)}
      style={[styles.thumb, { width }]}
    >
      <View style={[styles.ring, selected && { borderColor: color.soot }]}>
        <View style={styles.card}>
          <template.Card
            run={run}
            records={records}
            title=""
            place=""
            {...cardDetails(when, mine?.show ?? show, temp, run.period?.name)}
            layout={mine && { stickers: mine.stickers, cutouts }}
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
      <Text numberOfLines={roomy ? 2 : 1} style={[styles.small, styles.center, selected && { fontFamily: font.textBold, color: color.soot }]}>
        {name}
      </Text>
      {/* มีบรรทัดนี้เสมอ ให้ดาวแล้วแถวจะได้ไม่สูงขึ้นจนดาวข้างล่างขยับหนีนิ้ว */}
      <Text style={left > 0 ? styles.small : styles.stars}>{left > 0 ? `อีก ${kmLeft(left)} กม.` : '⭐'.repeat(stars) || ' '}</Text>
      {roomy && rating?.note.trim() ? (
        <Text numberOfLines={3} style={[styles.small, styles.center]}>
          {rating.note.trim()}
        </Text>
      ) : null}
    </Pressable>
  );
});

type Props = {
  items: Item[];
  chosen: Item;
  library: Library;
  change(next: Change): Promise<void>;
  onChoose(item: Item): void;
  onAdd(name: string): void;
  onUpdate(): void;
  onRemove(): void;
  onReset(): void;
  onUndo(): void;
  onSend(): void;
  tell(note: { text: string }): void;
  changed: boolean; // ขยับอะไรไปจากแบบของฉันที่ใส่อยู่
  moved: boolean; // ชิ้นบนการ์ดไม่เหมือนแบบเดิม
  undoable: boolean; // กลับเป็นแบบเดิมไปแล้ว ที่จัดไว้ยังเอาคืนได้
  blank: boolean; // การ์ดที่ยังไม่เคยแต่ง
  total: number; // เมตรที่เคยวิ่งมาทั้งหมด รวมรอบที่ลบแล้ว
  before: number; // ก่อนรอบนี้
  onRoute: boolean; // ระยะนี้ตรงกับที่ขบวนรถอยู่ จึงบอกเป็นสถานีได้
  run: Run;
  records: RecordKind[];
  when: string;
  show: Show;
  temp: string;
  uri?: string;
  cutouts: Cutout[];
};

/** เลือกแบบการ์ด ให้ดาว และจัดการแบบของฉัน */
export function TemplatePicker({ items, chosen, library, change, onChoose, onAdd, onUpdate, onRemove, onReset, onUndo, onSend, tell, changed, moved, undoable, blank, total, before, onRoute, run, records, when, show, temp, uri, cutouts }: Props) {
  const has = (name: string) => inGroup(items, name, library).some(({ key }) => key === chosen.key);
  // การ์ดที่แต่งไว้แล้วต้องเห็นแบบที่ใช้อยู่ ส่วนการ์ดใหม่เปิดที่ชิปเดิมที่เคยแตะ
  const [wanted, setWanted] = useState(blank || has(library.group) ? library.group : ALL);
  const [open, setOpen] = useState(false);
  const group = inGroup(items, wanted, library).length ? wanted : ALL;
  const shown = inGroup(items, group, library);
  const groups = GROUPS.filter((name) => inGroup(items, name, library).length);

  const opened = useRef(false);
  useEffect(() => {
    if (opened.current && !has(group)) setWanted(ALL); // เลือกจากหน้ารวม หรือเพิ่งเก็บแบบใหม่
    opened.current = true;
  }, [chosen.key]);

  const left = ({ template }: Item) => Math.max(0, (template.unlockAt ?? 0) * 1000 - total);
  const lockText = (item: Item) => {
    // ของที่ปลดล็อกรออยู่ตามสถานีเฉพาะเส้นแรก เส้นอื่นบอกแค่ระยะรวม
    const station = onRoute && STATIONS.find(({ km }) => km === item.template.unlockAt);
    return station
      ? `🔒 แบบ${item.name}รออยู่ที่สถานี${station.name} วิ่งอีก ${kmLeft(left(item))} กม. ก็ถึงแล้ว${sound}`
      : `🔒 แบบ${item.name}ยังล็อกอยู่ วิ่งอีก ${kmLeft(left(item))} กม. ก็ได้แล้ว${sound}`;
  };
  const pick = useCallback((item: Item) => (left(item) ? tell({ text: lockText(item) }) : onChoose(item)), [onChoose, total, onRoute]);

  const thumb = (item: Item, onSelect: (item: Item) => void, width?: number) => {
    const at = (item.template.unlockAt ?? 0) * 1000;
    return (
      <Thumb
        key={item.key}
        item={item}
        run={run}
        records={records}
        when={when}
        show={show}
        temp={temp}
        uri={uri}
        cutouts={cutouts}
        selected={item.key === chosen.key}
        left={left(item)}
        fresh={!run.period && at > before && at <= before + run.distance}
        rating={library.ratings[item.key]}
        width={width}
        onSelect={onSelect}
      />
    );
  };

  return (
    // ตัวทำรูปโคลนทั้งหน้าก่อนวาด ข้ามรูปย่อไปเลย มีแบบของฉันเต็ม Safari เคยช้าลงสี่เท่า
    <View {...({ dataSet: { html2canvasIgnore: true } } as object)} style={styles.group}>
      <Chips name="หมวด" shown={[group, ...groups].join()}>
        <Chip label="🔎" name="ดูทั้งหมด" selected={false} onPress={() => setOpen(true)} />
        {groups.map((name) => (
          <Chip
            key={name}
            label={name}
            selected={name === group}
            onPress={() => {
              setWanted(name);
              change((old) => ({ ...old, group: name })).catch(() => {}); // จำชิปไม่ได้ก็ใช้ต่อได้
            }}
          />
        ))}
      </Chips>
      <Chips name={group} shown={[chosen.key, ...shown.map(({ key }) => key)].join()} style={styles.thumbs}>
        {shown.map((item) => thumb(item, pick))}
      </Chips>
      <Actions
        key={chosen.key}
        item={chosen}
        items={items}
        rating={library.ratings[chosen.key]}
        inSight={has(group)}
        changed={changed}
        moved={moved}
        undoable={undoable}
        change={change}
        tell={tell}
        onAdd={onAdd}
        onUpdate={onUpdate}
        onRemove={onRemove}
        onReset={onReset}
        onUndo={onUndo}
      />
      {open && (
        <Everything items={items} library={library} lockText={(item) => (left(item) ? lockText(item) : '')} thumb={thumb} onChoose={onChoose} onSend={onSend} onClose={() => setOpen(false)} />
      )}
    </View>
  );
}

const CANNOT_KEEP = `${mood.shock} เก็บลงเครื่องไม่ได้ ที่ว่างอาจเต็ม ยังใช้ต่อได้จนกว่าจะปิดแอป`;

function Rate({ item, rating, change, tell }: { item: Item; rating?: Rating } & Pick<Props, 'change' | 'tell'>) {
  const [noting, setNoting] = useState(false);
  const save = (next: Change) => change(next).catch(() => tell({ text: CANNOT_KEEP }));
  function give(stars: number) {
    log('ให้ดาว', `${item.mine ? 'แบบของฉัน' : `แบบ${item.name}`} · ${stars} ดาว`); // ชื่อที่ผู้ใช้ตั้งเองห้ามลง log
    save(rate(item.key, { stars }));
  }
  return (
    <View style={styles.group}>
      <View style={[styles.inset, styles.rate]}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`ให้ ${n} ดาว`} aria-pressed={n === rating?.stars} onPress={() => give(n)} style={({ pressed }) => [styles.star, pressed && { opacity: 0.5 }]}>
            <Text style={styles.starText}>{n <= (rating?.stars ?? 0) ? '⭐' : '☆'}</Text>
          </Pressable>
        ))}
        {rating && <Text style={[styles.small, styles.fill, { minWidth: 100 }]}>{ONLY_HERE}</Text>}
      </View>
      {rating && (
        <Chips>
          <Chip label={rating.note ? 'แก้โน้ต 📝' : 'เขียนโน้ต 📝'} selected={noting} onPress={() => setNoting(!noting)} />
          <Chip
            label={rating.note ? 'เอาดาวกับโน้ตออก 🧽' : 'เอาดาวออก 🧽'}
            selected={false}
            onPress={() => {
              setNoting(false);
              log('เอาดาวออก', item.mine ? 'แบบของฉัน' : `แบบ${item.name}`);
              save(unrate(item.key));
            }}
          />
        </Chips>
      )}
      {rating && noting && (
        <View style={styles.inset}>
          <TextInput
            autoFocus
            accessibilityLabel="โน้ตของแบบนี้"
            value={rating.note}
            onChangeText={(note) => save(rate(item.key, { note }))}
            multiline
            maxLength={LONGEST_NOTE}
            placeholder={`ชอบตรงไหน อยากให้แก้อะไร จดไว้เลย${sound}`}
            placeholderTextColor={color.ash}
            style={[styles.input, styles.note]}
          />
          <Text style={[styles.small, { textAlign: 'right' }]}>
            {rating.note.length}/{LONGEST_NOTE}
          </Text>
        </View>
      )}
    </View>
  );
}

/** ปุ่มของแบบที่ใส่อยู่ พับดาวกับช่องชื่อไว้ แถวแบบจะได้อยู่ใกล้การ์ด */
function Actions({ item, items, rating, inSight, changed, moved, undoable, change, tell, onAdd, onUpdate, onRemove, onReset, onUndo }: {
  item: Item;
  rating?: Rating;
  inSight: boolean; // แบบที่ใส่อยู่อยู่ในหมวดที่กำลังดู ไม่งั้นจะดูเหมือนให้ดาวแบบอื่น
} & Pick<Props, 'items' | 'changed' | 'moved' | 'undoable' | 'change' | 'tell' | 'onAdd' | 'onUpdate' | 'onRemove' | 'onReset' | 'onUndo'>) {
  const [ask, setAsk] = useState<'stars' | 'new' | 'rename' | 'remove' | 'update' | null>(null);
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
        ? ([`ลบแบบ "${item.name}" เลยไหม${sound} ดาวกับโน้ตของแบบนี้จะหายไปด้วย ส่วนการ์ดที่ทำไว้แล้วยังเหมือนเดิม`, 'ลบเลย 🗑️', onRemove] as const)
        : ([`บันทึกทับแบบ "${item.name}" เลยไหม${sound} หน้าตาเดิมของแบบนี้จะหายไป`, 'บันทึกทับ 💾', onUpdate] as const);
    return (
      <View style={styles.group}>
        <Text style={[styles.small, styles.inset, { color: color.soot }]}>{question}</Text>
        <Chips>
          <Chip label="เก็บไว้ 🐾" selected={false} onPress={() => setAsk(null)} />
          <Chip
            label={yes}
            selected={false}
            onPress={() => {
              setAsk(null);
              go();
            }}
          />
        </Chips>
      </View>
    );
  }
  if (ask === 'new' || ask === 'rename') {
    return (
      <View style={styles.group}>
        <View style={styles.inset}>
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
            style={styles.input}
          />
          {/* บรรทัดเดียวกันเสมอ ปุ่มข้างล่างจึงไม่ขยับ */}
          <Text accessibilityLiveRegion="polite" style={[styles.small, problem !== '' && { color: color.soot }]}>
            {problem || 'เก็บแค่การจัดวางกับสติกเกอร์ ไม่เก็บรูปถ่ายและข้อความ'}
          </Text>
        </View>
        <Chips>
          <Chip label="ไม่เอา" selected={false} onPress={() => setAsk(null)} />
          <Chip label="เก็บเลย 💾" selected onPress={submit} />
        </Chips>
      </View>
    );
  }
  const starring = ask === 'stars' && inSight;
  return (
    <>
      <Chips>
        {/* อยู่หน้าสุดเสมอ ชิปอื่นหายไปตอนกลับเป็นแบบเดิม ที่เดิมใต้นิ้วจึงยังเป็นปุ่มเอาคืน */}
        {undoable && <Chip label="เอาที่จัดไว้คืน" selected={false} onPress={onUndo} />}
        {moved && <Chip label="กลับเป็นแบบเดิม ↩️" selected={false} onPress={onReset} />}
        {item.mine && changed && <Chip label="บันทึกทับแบบนี้ 💾" selected={false} onPress={() => setAsk('update')} />}
        {inSight && <Chip label={`ให้ดาวแบบ${item.name} ⭐`} selected={starring} onPress={() => setAsk(starring ? null : 'stars')} />}
        {item.template.stickers && <Chip label="เก็บเป็นแบบของฉัน 💾" selected={false} onPress={() => start('new')} />}
        {item.mine && <Chip label="เปลี่ยนชื่อ ✏️" selected={false} onPress={() => start('rename')} />}
        {item.mine && <Chip label="ลบแบบนี้ 🗑️" selected={false} onPress={() => setAsk('remove')} />}
      </Chips>
      {starring && <Rate item={item} rating={rating} change={change} tell={tell} />}
    </>
  );
}

/** ทุกแบบในหน้าเดียว ค้นและเรียงได้ */
function Everything({ items, library, lockText, thumb, onChoose, onSend, onClose }: Pick<Props, 'items' | 'library' | 'onChoose' | 'onSend'> & {
  lockText(item: Item): string;
  thumb(item: Item, onSelect: (item: Item) => void, width: number): ReactNode;
  onClose(): void;
}) {
  const insets = useSafeAreaInsets();
  useBack(onClose);
  const { width, wide } = useLayout();
  const [words, setWords] = useState('');
  const [by, setBy] = useState<Order | null>(null);
  const [locked, setLocked] = useState('');
  const page = Math.min(width - insets.left - insets.right, wide ? 900 : COLUMN) - 32;
  const cell = Math.floor(page / Math.floor(page / (RING + 1)));
  const found = ordered(search(items, words), by, library);
  const pick = useCallback(
    (item: Item) => {
      setLocked(lockText(item));
      if (lockText(item)) return;
      onChoose(item);
      onClose();
    },
    [onChoose],
  );
  return (
    <Modal onRequestClose={onClose}>
      <View style={[styles.page, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
        <View style={[styles.head, styles.column, { width: page }]}>
          <Text accessibilityRole="header" style={styles.title}>แบบการ์ดทั้งหมด</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="ปิด" onPress={onClose} style={styles.link}>
            <Text style={styles.strong}>ปิด ✖️</Text>
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[styles.column, { width: page, gap: 12, paddingBottom: insets.bottom + 24 }]}>
          <TextInput
            accessibilityLabel="ค้นหาแบบการ์ด"
            value={words}
            onChangeText={setWords}
            placeholder="ค้นหา เช่น ตั๋ว หรือ ticket"
            placeholderTextColor={color.ash}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            style={styles.input}
          />
          <View style={styles.sorts}>
            <Chip label="ดาวเยอะก่อน ⭐" selected={by === 'stars'} onPress={() => setBy(by === 'stars' ? null : 'stars')} />
            <Chip label="ใช้ล่าสุดก่อน 🕘" selected={by === 'recent'} onPress={() => setBy(by === 'recent' ? null : 'recent')} />
          </View>
          <View style={styles.grid}>{found.map((item) => thumb(item, pick, cell))}</View>
          {!found.length && <Text style={styles.strong}>ไม่เจอแบบนี้ {mood.cry} ลองคำอื่นดูนะ{sound}</Text>}
          <Text style={styles.small}>{ONLY_HERE} จนกว่าจะแตะส่งเอง</Text>
          {Object.keys(library.ratings).length > 0 && (
            <>
              <View style={styles.sorts}>
                <Chip label="ส่งให้คนทำแอป 💌" selected={false} onPress={onSend} />
              </View>
              <Text style={styles.small}>แตะแล้วไปที่หน้าความคิดเห็น อ่านหรือแก้ข้อความก่อนส่งได้{sound}</Text>
            </>
          )}
        </ScrollView>
        {/* อยู่นอกส่วนที่เลื่อน แตะแบบล่างสุดก็ยังเห็น */}
        {locked !== '' && (
          <Text role="alert" style={[styles.strong, styles.foot, { paddingBottom: insets.bottom + 10 }]}>
            {locked}
          </Text>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  group: { gap: 8 },
  inset: { marginHorizontal: 20 },
  center: { textAlign: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  strong: { fontFamily: font.textBold, fontSize: 16, lineHeight: 26, color: color.soot },
  small: { fontFamily: font.textMed, fontSize: 14, lineHeight: 22, color: color.ash },
  thumbs: { gap: 12, paddingTop: 6 },
  thumb: { alignItems: 'center', gap: 2 },
  ring: { padding: 3, borderWidth: 2, borderRadius: 14, borderColor: color.line },
  card: { width: 84, height: 105, borderRadius: 9, overflow: 'hidden', backgroundColor: color.fur },
  lock: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color.fur}B3` },
  lockIcon: { fontSize: 28, lineHeight: 40 },
  fresh: {
    position: 'absolute',
    top: -6,
    right: -6,
    overflow: 'hidden',
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: color.ginger,
    fontFamily: font.textBold,
    fontSize: 13,
    lineHeight: 22,
    color: color.soot,
  },
  stars: { fontSize: 12, lineHeight: 22 },
  rate: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  starText: { fontSize: 26, lineHeight: 36, color: color.ash },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: color.ash,
    borderRadius: 14,
    fontFamily: font.text,
    fontSize: 17,
    color: color.soot,
  },
  note: { height: 104, paddingVertical: 12, lineHeight: 26, textAlignVertical: 'top' },
  page: { flex: 1, backgroundColor: color.fur },
  column: { alignSelf: 'center' },
  title: { flex: 1, fontFamily: font.textBold, fontSize: 22, lineHeight: 36, color: color.soot },
  foot: { paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderColor: color.line },
  sorts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
});
