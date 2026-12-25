import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useBack } from './back';
import { BodyScreen } from './BodyScreen';
import { formatKcal, totalKcal, type Body } from './kcal';
import { loadBody } from './store';
import { Button } from './Button';
import { Chip } from './Chips';
import { Header } from './Header';
import { Icon } from './Icon';
import { COLUMN, useLayout } from './layout';
import { MoodFace } from './MoodFace';
import { pet, sound } from './pets';
import { RECORD_NAMES, recordRun, RECORDS, recordValue } from './records';
import { axisTop, periodRun, report, type Bar, type Report, type Span } from './report';
import { clamp } from './stickers';
import { barlow, color, font, space, thai } from './theme';
import { formatKm, formatPace, formatTime, pace, type Run } from './track';

const SPANS: { span: Span; label: string }[] = [
  { span: 'day', label: 'รายวัน' },
  { span: 'month', label: 'รายเดือน' },
  { span: 'year', label: 'รายปี' },
];

// ลากแนวนอนเป็นของกราฟ แนวตั้งยังเป็นของ Safari หน้าจึงเลื่อนได้แม้นิ้วเริ่มบนกราฟ
const PAN_Y = Platform.OS === 'web' ? ({ touchAction: 'pan-y', userSelect: 'none', WebkitTouchCallout: 'none' } as object) : undefined;

/** ช่วงที่ดูอยู่ ฝากไว้ตอนเปิดการ์ด กดกลับแล้วจะได้เจอที่เดิม */
export type Shown = { span: Span; at: number };

/** สรุประยะเป็นกราฟ รายวันของเดือน รายเดือนของปี และทุกปี */
export function ReportScreen({ runs, from, onBack, onOpen }: { runs: Run[]; from?: Shown; onBack(): void; onOpen(run: Run, from: Shown): void }) {
  const insets = useSafeAreaInsets();
  useBack(onBack);
  const { width } = useLayout();
  const scroll = useRef<ScrollViewInstance>(null);
  const [span, setSpan] = useState<Span>(from?.span ?? 'day');
  // เป็นเวลาของรอบวิ่งจริงเสมอ สลับช่วงแล้วจะได้ไม่เจอหน้าว่าง
  const [at, setAt] = useState(() => from?.at ?? (runs.length ? Math.max(...runs.map((run) => run.startedAt)) : Date.now()));
  const [picked, setPicked] = useState<number | null>(null);
  const page = Math.min(width - insets.left - insets.right, COLUMN) - space.edge * 2;

  const [profile, setProfile] = useState<Body | null>();
  const [editing, setEditing] = useState(false);
  useEffect(() => { loadBody().then(setProfile, () => setProfile(null)); }, []);
  const all = useMemo(() => report(runs, span, at), [runs, span, at]);
  const calories = useMemo(() => profile && formatKcal(totalKcal(all.bars.flatMap((b) => b.runs), profile)), [all, profile]);
  if (editing) {
    return <BodyScreen body={profile ?? null} width={page} onBack={() => setEditing(false)} onSaved={(next) => { setProfile(next); setEditing(false); }} />;
  }
  const edit = profile !== undefined && (
    <Button rank="link" style={styles.link} label={profile ? 'แก้น้ำหนัก ส่วนสูง อายุ' : 'ใส่น้ำหนัก ดูแคลที่ใช้'} onPress={() => setEditing(true)} />
  );

  function show(nextSpan: Span, nextAt: number) {
    setSpan(nextSpan);
    setAt(nextAt);
    setPicked(null);
  }

  function body() {
    const bar = all.bars.find(({ start }) => start === picked) ?? all.bars.findLast(({ start }) => start <= at)!;
    const filled = all.bars.filter((b) => b.runs.length > 0).reverse();
    const records = RECORDS.flatMap((kind) => {
      const run = recordRun(kind, runs);
      return run ? [{ kind, run, ...recordValue(kind, run) }] : [];
    });

    function dive(into: Bar) {
      show(span === 'year' ? 'month' : 'day', into.runs[0].startedAt);
      scroll.current?.scrollTo({ y: 0, animated: false });
    }

    return (
      <>
        {records.length > 0 && (
          <View role="group" aria-label="สถิติดีที่สุด" style={styles.records}>
            {records.map(({ kind, run, value, unit }) => (
              <Pressable
                key={kind}
                onPress={() => onOpen(run, { span, at })}
                accessibilityRole="button"
                accessibilityHint="เปิดการ์ดของรอบนี้"
                style={({ pressed }) => [styles.record, pressed && styles.pressed]}
              >
                <Text style={thai.fine}>{RECORD_NAMES[kind]}</Text>
                <Text style={styles.unit}>
                  <Text style={barlow.medium}>{value}</Text> {unit}
                </Text>
                <View style={styles.date}>
                  <Text style={thai.fine}>{new Date(run.startedAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                  <Icon name="next" size={16} color={color.ash} />
                </View>
              </Pressable>
            ))}
          </View>
        )}
        <View role="group" aria-label="ดูเป็น" style={styles.spans}>
          {SPANS.map((tab) => (
            <Chip key={tab.span} label={tab.label} selected={tab.span === span} onPress={() => show(tab.span, bar.runs[0]?.startedAt ?? at)} />
          ))}
        </View>
        <View style={styles.period}>
          <Text style={[thai.heading, styles.flex]} accessibilityRole="header">
            {all.title}
          </Text>
          <Arrow label="ก่อนหน้า" icon="back" to={all.prev} onGo={(t) => show(span, t)} />
          <Arrow label="ถัดไป" icon="next" to={all.next} onGo={(t) => show(span, t)} />
        </View>

        <Text style={styles.total}>
          <Text style={barlow.large}>{formatKm(all.distance)}</Text> กม.
        </Text>
        <View style={styles.stats}>
          {[
            ['รอบ', String(all.count)],
            ['เวลารวม', formatTime(all.activeMs)],
            ['เพซเฉลี่ย', formatPace(pace(all.distance, all.activeMs))],
            ...(calories ? [['แคล', calories]] : []),
          ].map(([label, value]) => (
            <View key={label} accessible style={calories && page < 360 ? styles.half : styles.flex}>
              <Text style={barlow.small}>{value}</Text>
              <Text style={thai.fine}>{label}</Text>
            </View>
          ))}
        </View>
        {edit}
        {span !== 'year' && (
          <Button
            rank="secondary"
            label={`ทำการ์ดสรุป${span === 'day' ? 'เดือน' : 'ปี'}นี้`}
            style={styles.make}
            onPress={() => onOpen(periodRun(runs, span === 'day' ? 'month' : 'year', at), { span, at })}
          />
        )}

        <View style={styles.picked}>
          <Text style={thai.label}>{bar.name}</Text>
          <Text style={thai.fine}>
            {bar.runs.length > 0 ? `${formatKm(bar.distance)} กม. · เวลา ${formatTime(bar.activeMs)} · ${bar.runs.length} รอบ` : `ไม่มีรอยเท้า ${pet.name}นอนอยู่`}
          </Text>
          {bar.runs.length === 0 && <MoodFace face="sleepy" style={styles.sleeper} />}
        </View>
        <Chart all={all} span={span} picked={bar} width={page} onPick={(next) => setPicked(next.start)} />

        {span === 'day'
          ? filled
              .flatMap((b) => b.runs)
              .map((run) => (
                <Row
                  key={run.id}
                  name={new Date(run.startedAt).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  detail={`เวลา ${formatTime(run.activeMs)} · ${formatPace(pace(run.distance, run.activeMs))} นาที/กม.`}
                  distance={run.distance}
                  hint="เปิดการ์ดของรอบนี้"
                  onPress={() => onOpen(run, { span, at })}
                />
              ))
          : filled.map((b) => (
              <Row
                key={b.key}
                name={b.name}
                detail={`${b.runs.length} รอบ · เวลา ${formatTime(b.activeMs)}`}
                distance={b.distance}
                hint={span === 'year' ? 'ดูรายเดือนของปีนี้' : 'ดูรายวันของเดือนนี้'}
                onPress={() => dive(b)}
              />
            ))}
      </>
    );
  }

  return (
    <ScrollView ref={scroll} style={styles.page} contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: insets.bottom + 24, alignItems: 'center' }}>
      <View style={{ width: page }}>
        <Header title="สถิติ" onBack={onBack} />
        {runs.length > 0 ? (
          body()
        ) : (
          <View style={styles.empty}>
            <Image source={pet.face!} style={styles.face} accessible={false} />
            {/* ขึ้นบรรทัดเอง เพราะเบราว์เซอร์ตัดกลางชื่อน้อง */}
            <Text style={styles.emptyText}>{`ยังไม่มีรอยเท้าให้นับเลย\nออกไปวิ่งกับ${pet.name}ก่อนนะ${sound}`}</Text>
            {edit}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function Arrow({ label, icon, to, onGo }: { label: string; icon: 'back' | 'next'; to: number | null; onGo(at: number): void }) {
  return (
    <Pressable
      onPress={() => to !== null && onGo(to)}
      disabled={to === null}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.arrow, to === null && styles.off, pressed && styles.pressed]}
    >
      <Icon name={icon} />
    </Pressable>
  );
}

function Row({ name, detail, distance, hint, onPress }: { name: string; detail: string; distance: number; hint: string; onPress(): void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityHint={hint} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.flex}>
        <Text style={thai.label}>{name}</Text>
        <Text style={thai.fine}>{detail}</Text>
      </View>
      <Text style={styles.unit}>
        <Text style={barlow.medium}>{formatKm(distance)}</Text> กม.
      </Text>
      <Icon name="next" size={20} color={color.ash} />
    </Pressable>
  );
}

const PLOT = 170; // สูงของพื้นที่แท่ง
const TOP = 24; // ที่ของคำว่า กม. เหนือเลขบนสุด
const GUTTER = 32; // ที่ของเลขกิโลด้านซ้าย

function Chart({ all, span, picked, width, onPick }: { all: Report; span: Span; picked: Bar; width: number; onPick(bar: Bar): void }) {
  const before = useRef(picked);
  const { bars } = all;
  const best = bars.reduce((a, b) => (b.distance > a.distance ? b : a));
  const top = axisTop(best.distance);
  const slot = (width - GUTTER) / bars.length;
  const thick = Math.min(24, slot * 0.68);
  const floor = TOP + PLOT;
  // ชื่อเดือนต้องการช่องกว้าง 32 เลขปี 36 ช่องแคบกว่านั้นชื่อชนกัน จึงเว้นบอกเป็นช่วง
  const step = Math.ceil((span === 'year' ? 36 : 32) / slot);
  const labelled = (i: number) => (span === 'day' ? i === 0 || (i + 1) % 5 === 0 : i % step === 0);

  function pickAt(x: number) {
    const bar = bars[clamp(Math.floor((x - GUTTER) / slot), 0, bars.length - 1)];
    if (bar !== picked) onPick(bar);
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`กราฟระยะวิ่ง ${all.title} รวม ${formatKm(all.distance)} กม. ${all.count} รอบ${best.distance > 0 ? ` มากสุด ${best.name} ${formatKm(best.distance)} กม.` : ''}`}
      style={[styles.chart, PAN_Y]}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => {
        before.current = picked;
        pickAt(e.nativeEvent.locationX);
      }}
      onResponderMove={(e) => pickAt(e.nativeEvent.locationX)}
      // นิ้วนี้กลายเป็นการเลื่อนหน้า ไม่ใช่การเลือก คืนแท่งเดิมให้
      onResponderTerminate={() => onPick(before.current)}
    >
      <Svg width={width} height={floor + 24} style={{ pointerEvents: 'none', overflow: 'visible' }}>
        <Rect x={GUTTER + bars.indexOf(picked) * slot} y={TOP} width={slot} height={PLOT} fill={color.padSoft} />
        <Rect x={GUTTER + bars.indexOf(picked) * slot} y={floor} width={slot} height={3} fill={color.soot} />
        <SvgText x={GUTTER - 6} y={12} textAnchor="end" fontFamily={font.text} fontSize={14} fill={color.ash}>
          กม.
        </SvgText>
        {[top, top / 2, 0].map((meters) => {
          const y = floor - (meters / top) * PLOT;
          return (
            <G key={meters}>
              <Line x1={GUTTER} x2={width} y1={y} y2={y} stroke={color.line} strokeWidth={1} />
              <SvgText x={GUTTER - 6} y={y + 4} textAnchor="end" fontFamily={font.num} fontSize={14} fill={color.ash}>
                {meters / 1000}
              </SvgText>
            </G>
          );
        })}
        {bars.map((bar, i) => {
          const middle = GUTTER + (i + 0.5) * slot;
          const tall = Math.max(3, (bar.distance / top) * PLOT);
          const r = Math.min(4, thick / 2, tall);
          const on = bar === picked;
          return (
            <G key={bar.key}>
              {bar.distance > 0 && (
                <Path
                  d={`M${middle - thick / 2} ${floor}v${r - tall}q0 ${-r} ${r} ${-r}h${thick - 2 * r}q${r} 0 ${r} ${r}v${tall - r}z`}
                  fill={on ? color.soot : color.ginger}
                  stroke={color.soot}
                  strokeWidth={1}
                />
              )}
              {labelled(i) && (
                <SvgText x={middle} y={floor + 18} textAnchor="middle" fontFamily={on ? font.textBold : font.text} fontSize={14} fill={on ? color.soot : color.ash}>
                  {bar.label}
                </SvgText>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  flex: { flex: 1 },
  pressed: { opacity: 0.5 },
  records: { flexDirection: 'row', gap: space.edge, marginTop: space.inside, marginBottom: space.inside },
  record: { flex: 1 },
  unit: { ...thai.body, lineHeight: barlow.medium.lineHeight },
  date: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  spans: { flexDirection: 'row', gap: space.inside, marginTop: space.control },
  period: { flexDirection: 'row', alignItems: 'center', marginTop: space.inside, marginRight: -10 }, // ลูกศรอยู่กลางที่แตะ ปลายจะได้ตรงขอบขวา
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.25 },
  total: { ...thai.body, lineHeight: barlow.large.lineHeight },
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.inside },
  half: { width: '50%' },
  link: { alignSelf: 'flex-start', marginTop: space.inside },
  make: { marginTop: space.control },
  picked: { marginTop: space.between },
  sleeper: { position: 'absolute', right: 0, top: 0, width: 52, height: 52 },
  chart: { marginTop: space.inside, marginBottom: space.control },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.inside, minHeight: 56, paddingVertical: space.inside, borderTopWidth: 1, borderTopColor: color.line },
  empty: { alignItems: 'center', marginTop: space.between },
  face: { width: 200, height: 200 },
  emptyText: { ...thai.body, textAlign: 'center' },
});
