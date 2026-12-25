import type { ComponentProps } from 'react';
import { inline, letters, squeeze } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import type { Template } from './templates';
import { font } from './theme';
import { formatKm, formatTime, formatPace, pace } from './track';
import { Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { pet } from './pets';
import { Picture } from './Picture';
import type { Season } from './season';

const { main, pad } = pet.palette;

function SantaHat() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 300 260" stroke="#2B2422" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M70 178C78 111 105 41 164 34C213 28 252 65 259 118L225 130Q212 93 186 91Q213 126 226 178Z" fill="#C8453B"/>
      <Path d="M186 91Q166 91 155 106" fill="none"/>
      <Path d="M103 136Q112 105 128 89" fill="none" stroke="#FFFFFF" strokeWidth="9"/>
      <Path d="M230 108Q244 93 258 104Q277 101 280 120Q293 135 278 148Q275 166 256 163Q239 174 227 158Q207 155 211 137Q204 119 230 108Z" fill="#FFFFFF"/>
      <Path d="M65 163Q145 139 229 168Q246 174 242 194L238 211Q235 229 215 225Q150 215 85 225Q63 230 58 211L54 188Q50 170 65 163Z" fill="#FFFFFF"/>
      <Path d="M87 182L90 195M211 185L208 198" fill="none" stroke={pad} strokeWidth="8"/>
    </Svg>
  );
}

function PartyHat() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 300 260" stroke="#2B2422" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round">
      <Path d="M65 216L129 40Q135 24 146 40L235 216Q150 224 65 216Z" fill="#FFFFFF"/>
      <Path d="M109 95L161 70L176 100L95 134Z" fill={main} stroke="none"/>
      <Path d="M83 167L190 127L205 157L71 200Z" fill={main} stroke="none"/>
      <Path d="M65 216L129 40Q135 24 146 40L235 216Q150 224 65 216Z" fill="none"/>
      <Path d="M117 20Q127 8 139 16Q153 7 163 21Q179 26 173 41Q179 56 163 61Q153 74 140 65Q125 74 116 60Q100 56 105 41Q99 26 117 20Z" fill="#F6D36B"/>
      <Path d="M126 32L139 44L152 31" fill="none" stroke="#FFFFFF" strokeWidth="7"/>
      <Path d="M65 216Q150 194 235 216Q150 224 65 216Z" fill={pad}/>
    </Svg>
  );
}

export function GlobeFrame() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1080 1000" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M0 0H1080V1000H0ZM930 420A390 390 0 1 0 150 420A390 390 0 1 0 930 420Z" fill="#2F6B4F" fillRule="evenodd"/>
      <Path d="M299 727Q369 706 432 731Q494 751 557 731Q635 707 698 737Q742 751 773 733A390 390 0 0 1 299 727Z" fill="#FFFFFF"/>
      <Circle cx="540" cy="420" r="390" fill="none" stroke="#2B2422" strokeWidth="30"/>
      <Circle cx="540" cy="420" r="390" fill="none" stroke="#FFFFFF" strokeWidth="12"/>
      <Path d="M229 259Q255 205 307 164M332 146L354 132" fill="none" stroke="#FFFFFF" strokeWidth="21"/>
      <Path d="M290 790Q290 768 316 768H764Q790 768 790 790L839 920H241Z" fill={main} stroke="#2B2422" strokeWidth="11"/>
      <Path d="M240 810Q239 791 261 791H819Q841 791 840 810L868 954Q872 977 845 977H235Q208 977 212 954Z" fill={main} stroke="#2B2422" strokeWidth="11"/>
      <Path d="M245 817H835M223 950H254M826 950H857" fill="none" stroke="#2B2422" strokeWidth="8"/>
      <Rect x="260" y="840" width="560" height="120" rx="30" fill="#FFFFFF" stroke="#2B2422" strokeWidth="10"/>
      <Path d="M238 857Q225 877 230 902M842 857Q855 877 850 902" fill="none" stroke="#F6D36B" strokeWidth="9"/>
    </Svg>
  );
}

export function GlobeScene() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 780 780" stroke="#2B2422" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M0 0H780V780H0Z" fill="#2F6B4F" stroke="none"/>
      <Circle cx="521" cy="154" r="64" fill="#F6D36B" stroke="none"/>
      <Path d="M136 184h1M236 107h1M348 173h1M413 78h1M624 239h1M692 330h1M85 309h1M309 277h1M443 249h1M579 318h1M185 259h1" stroke="#FFFFFF" strokeWidth="15"/>
      <Path d="M0 449Q126 318 278 410Q430 498 552 391Q676 306 780 389V780H0Z" fill="#FFFFFF"/>
      <Path d="M177 367V492M604 395V486" fill="none" strokeWidth="28"/>
      <Path d="M177 172L105 296H138L78 390H276L216 296H249Z" fill="#2F6B4F"/>
      <Path d="M177 172L132 250Q158 268 179 246Q196 267 222 250Z" fill="#FFFFFF"/>
      <Path d="M604 240L551 326H574L529 404H679L634 326H657Z" fill="#2F6B4F"/>
      <Path d="M604 240L572 292Q590 307 605 293Q619 307 636 292Z" fill="#FFFFFF"/>
      <Path d="M0 535Q161 473 353 525T780 491V780H0Z" fill="#FFFFFF"/>
      <Path d="M65 564Q390 594 715 564M75 587Q390 617 705 587" fill="none"/>
      <Path d="M130 566L127 591M196 570L194 596M262 575L261 600M327 577V602M392 579V604M457 577V602M522 575L524 600M587 570L590 596M652 566L656 591" fill="none" strokeWidth="8"/>
      <Path d="M200 466Q200 452 215 452H348Q363 452 363 466V542H200Z" fill={main}/>
      <Path d="M221 473H270V509H221ZM291 473H340V509H291Z" fill="#FFFFFF" strokeWidth="7"/>
      <Path d="M363 528H393M392 541V433H464V478H527Q553 478 553 505V541Z" fill="#C8453B"/>
      <Path d="M382 431H474V413H382ZM496 478V441H488V426H532V441H524V478Z" fill="#F6D36B"/>
      <Path d="M409 452H445V486H409Z" fill="#FFFFFF" strokeWidth="7"/>
      <Path d="M547 514H565V535H547Z" fill="#F6D36B" strokeWidth="7"/>
      <Path d="M240 537a20 20 0 1 0 0 40a20 20 0 1 0 0-40M324 537a20 20 0 1 0 0 40a20 20 0 1 0 0-40M427 537a20 20 0 1 0 0 40a20 20 0 1 0 0-40M514 537a20 20 0 1 0 0 40a20 20 0 1 0 0-40" fill="#F6D36B"/>
      <Path d="M507 391Q485 382 492 365Q472 362 476 344Q481 324 505 334Q520 318 535 333Q555 337 546 356Q556 373 537 382Q524 396 507 391Z" fill="#FFFFFF" stroke="none"/>
      <Path d="M0 640Q164 591 320 649T780 617V780H0Z" fill="#FFFFFF"/>
      <Path d="M237 669Q271 657 301 668M484 693Q531 681 564 696" fill="none" stroke={pad} strokeWidth="12"/>
    </Svg>
  );
}

export function SnowFlakes() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1080 1920" fill="none" stroke="#FFFFFF" strokeLinecap="round">
      <Path d="M64 201h1M272 92h1M390 190h1M798 98h1M1005 244h1M117 412h1M953 466h1M49 608h1M1007 731h1M106 895h1M957 995h1M75 1190h1M1017 1258h1" strokeWidth="13"/>
      <Path d="M193 274h1M682 186h1M1012 376h1M65 782h1M984 854h1M42 1052h1M889 1180h1M63 1393h1M1021 1495h1M81 1653h1M1005 1752h1M269 1861h1M815 1870h1" strokeWidth="21"/>
      <Path d="M135 92V144M112 105L158 131M112 131L158 105" strokeWidth="8"/>
      <Path d="M906 267V319M883 280L929 306M883 306L929 280" strokeWidth="8"/>
      <Path d="M64 471V523M41 484L87 510M41 510L87 484" strokeWidth="8"/>
      <Path d="M1008 575V627M985 588L1031 614M985 614L1031 588" strokeWidth="8"/>
      <Path d="M542 1830V1882M519 1843L565 1869M519 1869L565 1843" strokeWidth="8"/>
    </Svg>
  );
}

export function FairyLights() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1080 170" stroke="#2B2422" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round">
      <Path d="M0 9Q540 151 1080 9" fill="none"/>
      <Path d="M74 27V46M190 50V69M306 67V86M422 77V96M540 80V99M658 77V96M774 67V86M890 50V69M1006 27V46" fill="none" strokeWidth="16"/>
      <Path d="M74 43C42 43 48 94 74 102C100 94 106 43 74 43Z" fill="#C8453B"/>
      <Path d="M190 66C158 66 164 117 190 125C216 117 222 66 190 66Z" fill="#F6D36B"/>
      <Path d="M306 83C274 83 280 134 306 142C332 134 338 83 306 83Z" fill={main}/>
      <Path d="M422 93C390 93 396 144 422 152C448 144 454 93 422 93Z" fill="#FFFFFF"/>
      <Path d="M540 96C508 96 514 147 540 155C566 147 572 96 540 96Z" fill="#C8453B"/>
      <Path d="M658 93C626 93 632 144 658 152C684 144 690 93 658 93Z" fill="#F6D36B"/>
      <Path d="M774 83C742 83 748 134 774 142C800 134 806 83 774 83Z" fill={main}/>
      <Path d="M890 66C858 66 864 117 890 125C916 117 922 66 890 66Z" fill="#FFFFFF"/>
      <Path d="M1006 43C974 43 980 94 1006 102C1032 94 1038 43 1006 43Z" fill="#C8453B"/>
      <Path d="M65 61V70M181 84V93M297 101V110M531 114V123M649 111V120M765 101V110M997 61V70" fill="none" stroke="#FFFFFF" strokeWidth="7"/>
    </Svg>
  );
}

export function FireworkBig() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 400" fill="none" strokeLinecap="round">
      <Path d="M200 120V60M257 143L300 100M280 200H340M257 257L300 300M200 280V340M143 257L100 300M120 200H60M143 143L100 100" stroke="#F6D36B" strokeWidth="17"/>
      <Path d="M222 147L237 111M253 178L289 163M253 222L289 237M222 253L237 289M178 253L163 289M147 222L111 237M147 178L111 163M178 147L163 111" stroke={main} strokeWidth="14"/>
      <Path d="M200 28h1M322 78h1M372 200h1M322 322h1M200 372h1M78 322h1M28 200h1M78 78h1" stroke="#FFFFFF" strokeWidth="19"/>
      <Path d="M262 51h1M349 138h1M349 262h1M262 349h1M138 349h1M51 262h1M51 138h1M138 51h1" stroke={pad} strokeWidth="15"/>
      <Path d="M200 167V181M233 200H219M200 233V219M167 200H181" stroke="#FFFFFF" strokeWidth="12"/>
      <Circle cx="200" cy="200" r="10" fill="#F6D36B"/>
    </Svg>
  );
}

export function FireworkSmall() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 400" fill="none" strokeLinecap="round">
      <Path d="M185 155L160 82M230 164L280 103M245 208L322 222M215 245L240 318M170 236L120 297M155 192L78 178" stroke={pad} strokeWidth="20"/>
      <Path d="M214 159L228 119M242 191L284 183M228 232L256 265M186 241L172 281M158 209L116 217M172 168L144 135" stroke="#FFFFFF" strokeWidth="13"/>
      <Path d="M149 50h1M302 77h1M356 228h1M251 350h1M98 323h1M44 172h1" stroke="#F6D36B" strokeWidth="23"/>
      <Path d="M241 78h1M330 167h1M285 301h1M159 322h1M70 233h1M115 99h1" stroke={main} strokeWidth="14"/>
      <Circle cx="200" cy="200" r="17" fill="#F6D36B"/>
    </Svg>
  );
}

export function CityLine() {
  return (
    <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 1080 260" fill="#2B2422" strokeLinejoin="round" strokeLinecap="round">
      <Path d="M0 260V161H39V131H81V172H109V212H151V184H252V163H292V97H310V76H361V97H376V187H410V139H459V203H496V225H827V178H861V111H882V82H915V59H951V141H970V176H1004V122H1059V164H1080V260Z"/>
      <Path d="M92 193Q132 184 151 145L139 150Q166 125 180 104L172 108L193 69L200 18L207 69L228 108L220 104Q234 125 261 150L249 145Q268 184 308 193L263 190V222H137V190Z"/>
      <Path d="M124 158Q160 156 200 128Q240 156 276 158L247 167H153Z"/>
      <Path d="M326 76V36M341 76V53M933 59V22" fill="none" stroke="#2B2422" strokeWidth="9"/>
      <Path d="M390 158H882V175H390ZM480 175H500V242H480ZM660 175H680V242H660ZM819 175H839V242H819Z"/>
      <Path d="M473 150V106Q473 90 489 90H604Q618 90 618 106V150ZM626 150V90H735Q762 90 779 115L797 140Q801 150 786 150Z"/>
      <Path d="M488 103H519V124H488ZM530 103H561V124H530ZM572 103H603V124H572ZM642 103H674V124H642ZM685 103H717V124H685ZM729 103H742Q753 103 769 124H729Z" fill="#F6D36B"/>
      <Path d="M496 146h1M593 146h1M653 146h1M763 146h1" stroke="#2B2422" strokeWidth="20"/>
      <Path d="M19 184H30V201H19ZM53 149H67V170H53ZM162 182H175V207H162ZM192 171H208V207H192ZM225 182H238V207H225ZM312 113H325V132H312ZM340 113H353V132H340ZM312 150H325V169H312ZM340 185H353V204H340ZM425 155H438V174H425ZM875 128H889V147H875ZM900 105H914V124H900ZM926 78H938V97H926ZM927 151H939V170H927ZM1018 140H1031V160H1018ZM1040 181H1053V201H1040Z" fill="#F6D36B"/>
      <Path d="M537 205H565V221H537ZM589 193H607V221H589ZM713 201H734V221H713ZM751 190H773V221H751Z"/>
    </Svg>
  );
}

export function Confetti() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1080 700" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M45 61L56 82M173 132L193 124M315 45L324 65M916 88L937 99M1026 201L1014 222M91 366L109 354M975 432L991 451M39 570L55 584M879 622L898 611M1032 649L1023 670" stroke="#F6D36B" strokeWidth="13"/>
      <Path d="M111 24L120 43M235 87L249 101M736 47L757 39M992 54L1004 73M72 210L60 231M961 284L980 275M127 468L141 487M1021 521L1004 538M205 650L226 655M775 664L790 646" stroke={main} strokeWidth="14"/>
      <Path d="M30 139Q58 122 63 154M265 25Q279 48 298 26M850 42Q871 67 888 49M1020 329Q1049 311 1051 343M43 436Q70 419 76 450M927 544Q952 558 941 579M110 610Q136 592 144 619M330 663Q353 643 365 670" stroke={pad} strokeWidth="11"/>
      <Path d="M144 80h1M415 37h1M636 74h1M946 156h1M126 279h1M1035 393h1M58 501h1M968 645h1" stroke="#FFFFFF" strokeWidth="14"/>
      <Path d="M79 304L97 322M806 105L820 87M995 589L1013 599M242 595L224 581" stroke="#56547A" strokeWidth="16"/>
    </Svg>
  );
}

// วัดแนวหน้าผากระหว่างหูเป็นสัดส่วนของภาพใสทั้งใบ
const hats: Record<string, [x: number, y: number, width: number, tilt: number]> = {
  rotduan: [0.50, 0.30, 0.38, -5],
  peeppeep: [0.50, 0.22, 0.47, 6],
  snow: [0.50, 0.30, 0.38, 4],
  blackbean: [0.50, 0.30, 0.38, -4],
  chokpok: [0.50, 0.30, 0.38, 5],
  soju: [0.50, 0.30, 0.38, -5],
  sumo: [0.50, 0.30, 0.38, 4],
  salmon: [0.50, 0.30, 0.38, -4],
  fully: [0.50, 0.30, 0.38, 5],
  kathi: [0.50, 0.30, 0.38, -5],
  chompoo: [0.50, 0.30, 0.38, 4],
  pongpaeng: [0.50, 0.30, 0.38, -4],
  coco: [0.50, 0.22, 0.40, -4],
};

export function SeasonFace({ size, season }: { size: number; season: Season }) {
  const [x, y, scale, tilt] = hats[pet.id];
  const width = scale * size;
  return (
    <View style={{ width: size, height: size }}>
      <Picture source={pet.face!} style={{ width: size, height: size }} />
      <View style={{ position: 'absolute', left: (x - (season === 'christmas' ? 0.015 : 0)) * size - width / 2, top: y * size - width * 220 / 300, width, height: width * 260 / 300, transform: [{ rotate: `${tilt}deg` }] }}>
        {season === 'christmas' ? <SantaHat /> : <PartyHat />}
      </View>
    </View>
  );
}

type StatsProps = ComponentProps<Template['Card']> & { top: number; bottom: number; big: number };

export function SeasonStats({ width, run, records, title, place, date, clock, temp, kcal, top, bottom, big }: StatsProps) {
  const u = width / 1080;
  const km = formatKm(run.distance);
  const time = formatTime(run.activeMs);
  const speed = formatPace(pace(run.distance, run.activeMs));
  const narrow = records.length > 0;
  const crowded = narrow && (letters(title) > 18 || letters(place) > 18);
  const size = Math.min(crowded ? 110 : narrow ? 174 : big, big) * squeeze(km) * u;
  const small = big < 175 || crowded;
  const line = (text: string, max: number, bold = false) => {
    const n = Math.max(32, Math.min(max, (narrow ? 760 : 1300) / letters(text))) * u;
    return text ? (
      <Text allowFontScaling={false} style={{ textAlign: 'center', fontFamily: bold ? font.textBold : font.textMed, color: '#FFFFFF', fontSize: n, lineHeight: n * (crowded ? 1.28 : 1.36) }}>{text}</Text>
    ) : null;
  };
  const when = inline(date, clock, temp, kcal);
  return (
    <View style={{ position: 'absolute', top, bottom, width, alignItems: 'center', justifyContent: 'center' }}>
      <View {...motion('fade')} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 16 * u }}>
        <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.numItalic, color: '#FFFFFF', fontSize: size, lineHeight: size * 1.05, paddingRight: size * 0.05 }}>{km}</Text>
        {line('กม.', small ? 36 : 48, true)}
      </View>
      <View {...motion('fade')} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 14 * u, marginBottom: 8 * u }}>
        {line('เวลา', 32)}
        <Text allowFontScaling={false} style={{ fontFamily: font.num, color: '#FFFFFF', fontSize: (small ? 50 : 64) * squeeze(time) * u }}>{time}</Text>
        {line(' ·  เพซ', 32)}
        <Text allowFontScaling={false} style={{ fontFamily: font.num, color: '#FFFFFF', fontSize: (small ? 50 : 64) * u }}>{speed}</Text>
      </View>
      <View {...motion('fade')} style={{ width: (narrow ? 480 : 888) * u, alignItems: 'center' }}>
        {line(title, small ? 40 : 52, true)}
        {line(place, small ? 34 : 40)}
        {!!when && <Text allowFontScaling={false} style={{ fontFamily: font.textMed, color: '#FFFFFF', fontSize: 32 * u, lineHeight: 46 * u }}>{when}</Text>}
      </View>
      <Medal records={records} u={u} style={{ right: 24 * u, top: 0 }} />
    </View>
  );
}
