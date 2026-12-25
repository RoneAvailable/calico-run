import { useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useBack } from './back';
import { COLUMN, useLayout } from './layout';
import { MoodFace } from './MoodFace';
import { mood, pet, sound } from './pets';
import { RECORD_NAMES, recordRun, RECORDS, recordValue } from './records';
import { axisTop, periodRun, report, type Bar, type Report, type Span } from './report';
import { clamp } from './stickers';
import { color, font } from './theme';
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
  const [at, setAt] = useState(() => from?.at ?? Math.max(...runs.map((run) => run.startedAt)));
  const [picked, setPicked] = useState<number | null>(null);
  const page = Math.min(width - insets.left - insets.right, COLUMN) - 40;

  function show(nextSpan: Span, nextAt: number) {
    setSpan(nextSpan);
    setAt(nextAt);
    setPicked(null);
  }

  function body() {
    const all = report(runs, span, at);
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
          <>
            <Text style={styles.heading} accessibilityRole="header">
              สถิติดีที่สุด 🏅
            </Text>
            <View style={styles.records}>
              {records.map(({ kind, run, value, unit }) => (
                <Pressable
                  key={kind}
                  onPress={() => onOpen(run, { span, at })}
                  accessibilityRole="button"
                  accessibilityHint="เปิดการ์ดของรอบนี้"
                  style={({ pressed }) => [styles.record, pressed && styles.pressed]}
                >
                  <Text style={styles.small}>{RECORD_NAMES[kind]}</Text>
                  <Text style={styles.rowUnit}>
                    <Text style={styles.km}>{value}</Text> {unit}
                  </Text>
                  <Text style={styles.small}>{new Date(run.startedAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        <View role="tablist" style={styles.tabs}>
          {SPANS.map((tab) => (
            <Pressable
              key={tab.span}
              onPress={() => show(tab.span, bar.runs[0]?.startedAt ?? at)}
              role="tab"
              aria-selected={tab.span === span}
              style={({ pressed }) => [styles.tab, tab.span === span && styles.tabOn, pressed && styles.pressed]}
            >
              <Text style={[styles.tabText, tab.span === span && styles.tabTextOn]}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.period}>
          <Arrow label="ก่อนหน้า" d="M10 2L2 10L10 18" to={all.prev} onGo={(t) => show(span, t)} />
          <Text style={styles.periodText} accessibilityRole="header">
            {all.title}
          </Text>
          <Arrow label="ถัดไป" d="M2 2L10 10L2 18" to={all.next} onGo={(t) => show(span, t)} />
        </View>

        <Text style={styles.unit}>
          <Text style={styles.total}>{formatKm(all.distance)}</Text> กม.
        </Text>
        <View style={styles.stats}>
          <Stat value={String(all.count)} label="รอบ" />
          <Stat value={formatTime(all.activeMs)} label="เวลารวม" />
          <Stat value={formatPace(pace(all.distance, all.activeMs))} label="เฉลี่ย นาที/กม." />
        </View>
        {span !== 'year' && (
          <Pressable
            onPress={() => onOpen(periodRun(runs, span === 'day' ? 'month' : 'year', at), { span, at })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.make, pressed && styles.pressed]}
          >
            <Text style={styles.backText}>ทำการ์ดสรุป{span === 'day' ? 'เดือน' : 'ปี'}นี้ 🎨</Text>
          </Pressable>
        )}

        <View style={styles.picked}>
          <Text style={styles.name}>{bar.name}</Text>
          <Text style={styles.small}>
            {bar.runs.length > 0
              ? `${formatKm(bar.distance)} กม. · เวลา ${formatTime(bar.activeMs)} · ${bar.runs.length} รอบ`
              : `ไม่มีรอยเท้า ${pet.name}นอนอยู่ ${mood.rest}`}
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
    <ScrollView ref={scroll} style={styles.page} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, alignItems: 'center' }}>
      <View style={{ width: page }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="กลับ" style={styles.back}>
          <Text style={styles.backText}>🏠 กลับ</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          รายงานรอยเท้า 🐾
        </Text>
        {runs.length > 0 ? (
          body()
        ) : (
          <View style={styles.empty}>
            <Image source={pet.face!} style={styles.face} accessible={false} />
            {/* ขึ้นบรรทัดเอง เพราะเบราว์เซอร์ตัดกลางชื่อน้อง */}
            <Text style={styles.emptyText}>{`ยังไม่มีรอยเท้าให้นับเลย\nออกไปวิ่งกับ${pet.name}ก่อนนะ${sound} ${mood.love}`}</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function Arrow({ label, d, to, onGo }: { label: string; d: string; to: number | null; onGo(at: number): void }) {
  return (
    <Pressable
      onPress={() => to !== null && onGo(to)}
      disabled={to === null}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.arrow, to === null && styles.off, pressed && styles.pressed]}
    >
      <Svg width={12} height={20}>
        <Path d={d} fill="none" stroke={color.soot} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View accessible style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.small}>{label}</Text>
    </View>
  );
}

function Row({ name, detail, distance, hint, onPress }: { name: string; detail: string; distance: number; hint: string; onPress(): void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityHint={hint} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.flex}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.small}>{detail}</Text>
      </View>
      <Text style={styles.rowUnit}>
        <Text style={styles.km}>{formatKm(distance)}</Text> กม.
      </Text>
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
  // ชื่อเดือนต้องการช่องกว้าง 25 เลขปี 31 ช่องแคบกว่านั้นชื่อชนกัน จึงเว้นบอกเป็นช่วง
  const step = Math.ceil((span === 'year' ? 31 : 25) / slot);
  const labelled = (i: number) => (span === 'day' ? i === 0 || (i + 1) % 5 === 0 : i % step === 0);
  const labelSize = span === 'month' && step === 1 && slot < 30 ? 11 : 12;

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
        <SvgText x={GUTTER - 6} y={12} textAnchor="end" fontFamily={font.text} fontSize={12} fill={color.ash}>
          กม.
        </SvgText>
        {[top, top / 2, 0].map((meters) => {
          const y = floor - (meters / top) * PLOT;
          return (
            <G key={meters}>
              <Line x1={GUTTER} x2={width} y1={y} y2={y} stroke={color.line} strokeWidth={1} />
              <SvgText x={GUTTER - 6} y={y + 4} textAnchor="end" fontFamily={font.num} fontSize={13} fill={color.ash}>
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
                <SvgText x={middle} y={floor + 18} textAnchor="middle" fontFamily={on ? font.textBold : font.text} fontSize={labelSize} fill={on ? color.soot : color.ash}>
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
  pressed: { opacity: 0.7 },
  back: { alignSelf: 'flex-start', minWidth: 44, minHeight: 44, justifyContent: 'center' },
  backText: { fontFamily: font.textBold, fontSize: 17, lineHeight: 27, color: color.soot },
  title: { fontFamily: font.textBold, fontSize: 26, lineHeight: 42, color: color.soot },
  heading: { fontFamily: font.textBold, fontSize: 16, lineHeight: 26, color: color.soot },
  records: { flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 8 },
  record: { flex: 1, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: color.padSoft },
  tabs: { flexDirection: 'row', marginTop: 8, borderRadius: 22, backgroundColor: color.padSoft },
  tab: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: color.ginger },
  tabText: { fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.ash },
  tabTextOn: { fontFamily: font.textBold, color: color.soot },
  period: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  periodText: { fontFamily: font.textBold, fontSize: 19, lineHeight: 31, color: color.soot },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.25 },
  unit: { fontFamily: font.textMed, fontSize: 20, lineHeight: 64, color: color.soot, textAlign: 'center' },
  total: { fontFamily: font.numItalic, fontSize: 64 },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: font.num, fontSize: 24, lineHeight: 30, color: color.soot },
  make: { minHeight: 48, marginTop: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: color.pad },
  small: { fontFamily: font.text, fontSize: 14, lineHeight: 22, color: color.ash },
  picked: { marginTop: 16, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: color.padSoft },
  sleeper: { position: 'absolute', right: 8, top: 4, width: 52, height: 52 },
  name: { fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.soot },
  chart: { marginTop: 8, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 10, borderTopWidth: 1, borderTopColor: color.line },
  rowUnit: { fontFamily: font.textMed, fontSize: 14, lineHeight: 34, color: color.soot },
  km: { fontFamily: font.numItalic, fontSize: 28 },
  empty: { alignItems: 'center', marginTop: 24 },
  face: { width: 200, height: 200 },
  emptyText: { fontFamily: font.text, fontSize: 18, lineHeight: 28, color: color.soot, textAlign: 'center' },
});
