import { isLoaded, isLoading } from 'expo-font';
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { pet } from './pets';
import { color, font } from './theme';

/** ระหว่างรอ: รถด่วนเดิน น้องตัวอื่นกระโดด กับจุดไข่ปลา */
export function Loading({ label }: { label: string }) {
  // หน้านี้โชว์ตอนฟอนต์ยังมาไม่ถึงด้วย เว็บจะซ่อนข้อความที่รอฟอนต์อยู่ จึงใช้ฟอนต์ของเครื่องไปก่อน
  const fontFamily = isLoaded(font.textMed) && !isLoading(font.textMed) ? font.textMed : undefined;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={{ alignItems: 'center' }}>
      {pet.id === 'rotduan' ? <Rotduan /> : <Hopper />}
      <Text style={{ fontFamily, fontSize: 16, lineHeight: 26, color: color.soot }}>
        {label}
        <Dots />
      </Text>
    </View>
  );
}

// จุดที่ยังไม่ถึงคิวเป็นสีใส จองที่ไว้ข้อความจะได้ไม่ขยับ
function Dots() {
  const [shown, setShown] = useState(1);
  useEffect(() => {
    const id = setInterval(() => setShown((n) => (n + 1) % 4), 400);
    return () => clearInterval(id);
  }, []);
  return [0, 1, 2].map((i) => (
    <Text key={i} style={{ color: i < shown ? color.soot : 'transparent' }}>
      .
    </Text>
  ));
}

// แมววาดบนกรอบ 480 x 360 แสดงกว้าง 120
const SCALE = 0.25;
const FRAMES = 16;
const STANDING = 5;

// องศาของขาท่อนบนกับท่อนล่างในหนึ่งก้าว เฟรม 0-9 เท้าอยู่บนพื้น 10-15 ยกก้าว
// คำนวณให้อุ้งเท้าแตะพื้นพอดีตามจังหวะตัวขึ้นลง แก้ความยาวขาแล้วต้องคิดมุมใหม่
const HIND = {
  upper: [-18, -16, -16, -16, -16, -15, -10, -3, 3, 7, 8, -8, -27, -40, -43, -34],
  lower: [9, 9, 16, 23, 28, 30, 27, 19, 14, 14, 20, 50, 77, 85, 73, 42],
};
const FORE = {
  upper: [-21, -19, -15, -12, -10, -7, -3, -1, -2, -5, -6, -16, -29, -39, -42, -33],
  lower: [8, 8, 9, 9, 10, 11, 11, 15, 25, 36, 44, 61, 75, 78, 65, 33],
};

const wave = (frame: number, cycles: number, delay: number) =>
  Math.sin(2 * Math.PI * ((cycles * frame) / FRAMES - delay));

const HIGHLIGHT = '#55463F';
const FUR_SHADE = '#F6E6E0';
// ขาฝั่งไกลสีเข้มกว่า จะได้แยกออกจากขาฝั่งใกล้
const FAR_GINGER = '#C4661F';
const FAR_FUR = '#EADDD7';

const ink = { fill: 'none', stroke: color.soot, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const outline = { ...ink, strokeWidth: 5 } as const;

const HEAD =
  'M269 146C261 106 255 52 261 17C262 9 270 8 275 14L322 70C343 62 367 62 388 70L435 14C440 8 448 9 449 17C456 52 453 104 447 142C451 156 459 166 467 171C460 175 454 176 450 175C452 184 457 191 462 196C453 198 447 197 441 194C424 236 390 255 355 255C320 255 290 236 274 196C268 199 261 200 251 198C257 193 262 186 265 178C261 179 254 178 245 174C254 170 264 160 269 146Z';
const BODY =
  'M126 172C168 157 250 158 306 172C360 178 400 214 397 254C391 254 387 252 384 249C384 259 380 268 373 274C370 271 367 267 366 263C356 283 324 289 284 288C240 291 204 289 176 287C120 288 92 246 102 206C106 190 114 177 126 172Z';

/** แผ่นวาดหนึ่งชิ้น box คือ [x, y, กว้าง, สูง] นับจากจุดหมุน pivot */
function Art({ box, pivot = [0, 0], children }: { box: number[]; pivot?: number[]; children: ReactNode }) {
  const [x, y, width, height] = box;
  return (
    <Svg
      viewBox={box.join(' ')}
      width={width * SCALE}
      height={height * SCALE}
      style={{ position: 'absolute', left: (x - pivot[0]) * SCALE, top: (y - pivot[1]) * SCALE }}
    >
      {children}
    </Svg>
  );
}

// คืนค่า 0 ถึง 1 วนไปเรื่อย ๆ หยุดนิ่งเมื่อเครื่องตั้งลดการเคลื่อนไหว
function useStride() {
  const [step] = useState(() => new Animated.Value(0));
  const [walking, setWalking] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => setWalking(!reduced));
  }, []);

  useEffect(() => {
    if (!walking) return;
    const walk = Animated.loop(
      Animated.timing(step, {
        toValue: 1,
        duration: 960,
        easing: Easing.linear,
        isInteraction: false,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    walk.start();
    return () => walk.stop();
  }, [walking, step]);
  return { step, walking };
}

// ภาพน้องตัวอื่นมีแต่หน้า จึงให้กระโดดแทนเดิน
function Hopper() {
  const { step } = useStride();
  const move = (inputRange: number[], outputRange: number[] | string[]) => step.interpolate({ inputRange, outputRange: outputRange as number[] });
  return (
    <Animated.View
      style={{
        height: 90,
        justifyContent: 'flex-end',
        transform: [
          { translateY: move([0, 0.25, 0.5, 0.75, 1], [0, -14, 0, -14, 0]) },
          { rotate: move([0, 0.25, 0.75, 1], ['0deg', '-8deg', '8deg', '0deg']) },
        ],
      }}
    >
      <Image source={pet.face!} style={{ width: 84, height: 84 }} accessible={false} />
    </Animated.View>
  );
}

function Rotduan() {
  const { step, walking } = useStride();

  // เฟรมสุดท้ายซ้ำเฟรมแรก วนแล้วไม่กระตุก
  const cycle = <T extends number | string>(at: (frame: number) => T) =>
    step.interpolate({
      inputRange: Array.from({ length: FRAMES + 1 }, (_, i) => i / FRAMES),
      outputRange: Array.from({ length: FRAMES + 1 }, (_, i) => at(i % FRAMES)),
    });

  // จุดหมุนเป็นกล่องขนาดศูนย์ ลูกข้างในหมุนรอบจุดนั้นพอดี
  const joint = (x: number, y: number, degrees: (frame: number) => number, still: number, children: ReactNode) => (
    <Animated.View
      style={{
        position: 'absolute',
        left: x * SCALE,
        top: y * SCALE,
        width: 0,
        height: 0,
        transform: [{ rotate: walking ? cycle((i) => `${degrees(i)}deg`) : `${still}deg` }],
      }}
    >
      {children}
    </Animated.View>
  );

  const limb = (x: number, y: number, knee: number, move: typeof HIND, start: number, upper: ReactNode, lower: ReactNode) =>
    joint(
      x,
      y,
      (i) => move.upper[(i + start) % FRAMES],
      move.upper[STANDING],
      <>
        {joint(0, knee, (i) => move.lower[(i + start) % FRAMES], move.lower[STANDING], lower)}
        {upper}
      </>,
    );

  const foreleg = (x: number, start: number, coat: string, sock: string) =>
    limb(
      x,
      230,
      54,
      FORE,
      start,
      <Art box={[-24, -16, 48, 84]}>
        <Path d="M-17 -10L-11 54C-11 65 11 65 11 54L16 -10Z" fill={coat} />
        <Path d="M-16 4L-13 54M16 4L13 54" {...outline} />
      </Art>,
      <Art box={[-24, -18, 54, 82]}>
        <Path d="M-13 0C-13 -17 13 -17 13 0L12 28L-12 28Z" fill={coat} />
        <Path d="M-13 24L-6 19L-1 26L5 19L12 24L14 34C26 37 27 56 14 57L-8 57C-17 57 -15 44 -12 38Z" fill={sock} />
        <Path d="M-13 0C-13 -17 13 -17 13 0L12 26L14 34C26 37 27 56 14 57L-8 57C-17 57 -15 44 -12 38Z" {...outline} />
        <Path d="M9 56V49M17 54V48" {...ink} strokeWidth={3} />
      </Art>,
    );

  const hindleg = (x: number, start: number, coat: string, sock: string, detail: ReactNode) =>
    limb(
      x,
      231,
      52,
      HIND,
      start,
      <Art box={[-42, -42, 84, 110]}>
        <Path d="M-36 -8C-38 26 -18 40 -13 52C-10 64 12 64 13 52C30 34 38 20 34 -6C30 -40 -34 -44 -36 -8Z" fill={coat} />
        {detail}
      </Art>,
      <Art box={[-26, -18, 56, 88]}>
        <Path d="M-15 2C-13 -16 14 -16 15 2C14 14 8 22 6 30L8 36H-13C-13 34 -19 20 -15 2Z" fill={coat} />
        <Path d="M-14 32L-7 25L-3 32L2 25L6 30L10 35C24 33 30 52 17 56L-5 63C-16 66 -17 52 -13 42Z" fill={sock} />
        <Path
          d="M-15 2C-13 -16 14 -16 15 2C14 14 8 22 6 30L10 35C24 33 30 52 17 56L-5 63C-16 66 -17 52 -13 42C-13 34 -19 20 -15 2Z"
          {...outline}
        />
        <Path d="M12 56L10 50M20 53L18 47" {...ink} strokeWidth={3} />
      </Art>,
    );

  return (
    <View style={{ width: 480 * SCALE, height: 360 * SCALE }}>
      <Art box={[100, 336, 290, 24]}>
        <Ellipse cx={245} cy={348} rx={140} ry={8} fill={FUR_SHADE} />
      </Art>
      <Animated.View
        style={{
          position: 'absolute',
          transform: [{ translateY: walking ? cycle((i) => 3 * SCALE * wave(i, 2, 0.33)) : 0 }],
        }}
      >
        {/* แมวก้าวทีละขา ห่างกันขาละเสี้ยวรอบ: หลังใกล้ หน้าใกล้ หลังไกล หน้าไกล */}
        {foreleg(336, 4, color.soot, FAR_FUR)}
        {hindleg(
          174,
          8,
          FAR_GINGER,
          FAR_FUR,
          <Path d="M-36 -8C-38 26 -18 40 -13 52M13 52C30 34 38 20 34 -6" {...outline} />,
        )}
        {joint(
          130,
          192,
          (i) => 4 * wave(i, 1, 0),
          0,
          <>
            <Art box={[-84, -84, 104, 108]}>
              <Path d="M0 4C-42 8 -64 -22 -58 -62" {...ink} strokeWidth={33} />
              <Path d="M-54 -34L-44 -40L-42 -28L-30 -26L-28 -8L-40 -12L-46 -8L-50 -20Z" fill={color.ginger} />
            </Art>
            {joint(
              -58,
              -60,
              (i) => 11 * wave(i, 1, 0.18),
              0,
              <Art box={[-42, -100, 64, 120]}>
                <Path d="M0 -2C5 -34 -24 -44 -14 -74" {...ink} strokeWidth={33} />
                <Path
                  d="M-26 -58L-17 -63L-13 -54L-2 -60C2 -76 -6 -86 -15 -85C-25 -84 -29 -72 -26 -58ZM-10 -20L2 -34L4 -20L12 -22L8 -4L0 -10L-8 -4Z"
                  fill={color.ginger}
                />
              </Art>,
            )}
          </>,
        )}
        <Art box={[90, 150, 325, 150]}>
          <Defs>
            <ClipPath id="loading-body">
              <Path d={BODY} />
            </ClipPath>
          </Defs>
          <Path d={BODY} fill={color.fur} />
          <G clipPath="url(#loading-body)">
            <Path d="M170 300C220 272 290 276 372 262V310H150Z" fill={FUR_SHADE} />
            <Path
              d="M60 140H350L344 214L334 206L328 240L316 230L308 262L294 246L282 262L266 240L252 258L236 240L222 260L206 246L190 300H60Z"
              fill={color.soot}
            />
            <Path
              d="M206 150L300 150L296 214L282 204L276 224L262 206L248 222L238 198L222 206L222 182L206 176ZM134 160L172 156L180 182L168 180L162 196L152 184L138 188Z"
              fill={color.ginger}
            />
          </G>
          <Path d={BODY} {...outline} />
        </Art>
        {hindleg(
          154,
          0,
          color.soot,
          color.fur,
          <>
            <Path d="M30 -14C38 14 28 34 16 46" {...ink} stroke={HIGHLIGHT} strokeWidth={3.5} />
            <Path d="M-20 -8L-8 -18L-4 -6L8 -10L4 10L-6 6L-12 16Z" fill={color.ginger} />
          </>,
        )}
        {foreleg(306, 12, color.ginger, color.fur)}
        {joint(300, 200, (i) => 1.5 * wave(i, 2, 0.2), 0, <Head />)}
      </Animated.View>
    </View>
  );
}

// หน้าเดียวกับ assets/rotduan.svg หันเฉียงไปทางที่เดิน
function Head() {
  return (
    <Art box={[238, 0, 242, 262]} pivot={[300, 200]}>
      <Defs>
        <ClipPath id="loading-head">
          <Path d={HEAD} />
        </ClipPath>
        <LinearGradient id="loading-iris" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#A5600F" />
          <Stop offset="0.22" stopColor="#B57216" />
          <Stop offset="0.28" stopColor="#E3A324" />
          <Stop offset="0.5" stopColor="#F2B52C" />
          <Stop offset="1" stopColor="#FFE98A" />
        </LinearGradient>
      </Defs>
      <Path d={HEAD} fill={color.fur} />
      <G clipPath="url(#loading-head)">
        <Path d="M276 206C315 240 348 247 378 247C406 247 431 240 450 203L443 260L268 260Z" fill={FUR_SHADE} />
        <Path
          d="M238 -8L352 -8L359 82L369 103L364 116L371 129C373 153 368 174 360 186L352 184L347 196L337 191L325 202L315 193L300 203L290 193L238 203ZM474 -8L380 -8L399 82L392 104L398 116L392 131C390 155 395 177 402 188L408 185L414 196L421 190L430 198L437 186L477 173Z"
          fill={color.soot}
        />
        <Path
          d="M346 56L357 81L355 94L365 90L367 113L374 100L379 119L383 102L389 115L392 96L403 105L401 89L414 96L410 82L429 86L414 56ZM305 96L322 90L318 101L337 96L326 110L311 111L296 119ZM477 138L449 146L453 156L439 168L444 179L429 187L435 199L425 207L435 214L430 226L477 215Z"
          fill={color.ginger}
        />
        <Path d="M335 203C340 197 349 198 350 206C350 213 341 216 336 212C333 210 333 206 335 203Z" fill="#F0A35F" />
        <Path d="M280 129C278 119 277 109 278 100M401 111C404 105 409 101 415 99" {...ink} stroke={HIGHLIGHT} strokeWidth={3} />
        <Path
          d="M276 33C277 29 280 29 282 32L308 66C295 73 287 83 281 96C276 76 274 54 276 33ZM437 33C437 29 434 29 431 32L423 66C433 73 440 83 445 96C442 76 439 54 437 33Z"
          fill="#E7A79B"
        />
        <Path
          d="M288 99C286 82 287 69 295 54C298 67 301 72 308 62C307 68 309 70 312 70C303 77 295 87 288 99ZM445 99C443 82 440 69 434 54C436 67 436 72 431 62C433 72 432 74 427 70C435 77 440 86 445 99Z"
          fill="#FFF4EE"
        />
      </G>
      <Path
        d="M296 155C293 129 312 116 332 117C350 119 362 135 361 157C359 178 347 188 332 188C314 188 298 177 296 155Z"
        fill="url(#loading-iris)"
      />
      <Path
        d="M438 155C439 129 429 116 416 117C402 119 393 135 395 157C396 178 406 188 417 188C428 188 437 177 438 155Z"
        fill="url(#loading-iris)"
      />
      <Ellipse cx={330} cy={154} rx={14.5} ry={25} fill="#1C1614" />
      <Ellipse cx={416} cy={154} rx={12.5} ry={25} fill="#1C1614" />
      <Ellipse cx={329} cy={181} rx={14} ry={5} fill="#FFF6C9" />
      <Ellipse cx={416} cy={181} rx={12} ry={5} fill="#FFF6C9" />
      <Ellipse cx={320} cy={140} rx={8.5} ry={10.5} fill="#FFFFFF" />
      <Ellipse cx={406} cy={140} rx={7.5} ry={10.5} fill="#FFFFFF" />
      <Circle cx={340} cy={169} r={4.6} fill="#FFFFFF" />
      <Circle cx={425} cy={169} r={4.6} fill="#FFFFFF" />
      <Ellipse cx={316} cy={214} rx={14} ry={7} fill="#F4908A" opacity={0.55} />
      <Ellipse cx={421} cy={216} rx={9} ry={7} fill="#F4908A" opacity={0.55} />
      <Path d="M364 218C370 222 376 221 380 216C384 221 390 222 395 218C394 235 387 243 379 243C370 243 363 235 364 218Z" fill="#7E2A2A" />
      <Path d="M369 235C372 230 386 230 389 235C386 240 383 243 379 243C374 243 371 240 369 235Z" fill="#F4908A" />
      <Path d="M356 214C360 224 375 224 380 214C384 224 398 224 403 214M380 214V206" {...ink} strokeWidth={4} />
      <Path
        d="M371 197C373 193 389 193 390 197C391 202 384 207 380 208C377 207 370 202 371 197Z"
        {...ink}
        fill="#EE8A84"
        strokeWidth={2.4}
      />
      <Path d="M448 212C451 210 464 212 475 216M445 224C446 225 457 229 466 235" {...ink} strokeWidth={3} />
      <Path d={HEAD} {...outline} />
    </Art>
  );
}
