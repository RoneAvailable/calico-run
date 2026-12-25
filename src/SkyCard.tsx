import { View } from 'react-native';
import { inline } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { color } from './theme';
import { box, Caption, CloudBank, Details, Friend, Moon, PetCloud, Result, type Scene, Stars, Stats, Sun } from './SceneArt';

function skyAt(hour: number) {
  if (hour >= 5 && hour < 9) return ['เช้านี้ได้ออกมา', '#CFE6F2', '#FBE3C4', color.soot];
  if (hour >= 9 && hour < 16) return ['กลางวันก็ยังออกมา', '#93D4F4', '#E3F6FF', color.soot];
  if (hour >= 16 && hour < 19) return ['เย็นนี้ดีจัง', '#F6A585', '#FFE1AE', color.soot];
  return ['คืนนี้ใต้แสงดาว', '#273151', '#56547A', color.fur];
}

export function SkyCard({ run, width, height, pictured, photo, title, place, date, clock, temp, kcal, records }: Scene) {
  const u = width / 1080;
  const story = height > width * 1.5;
  const [phrase, from, to, ink] = skyAt(new Date(run.startedAt).getHours());
  const night = ink === color.fur;
  const Orb = night ? Moon : Sun;
  const bank = pictured ? (story ? 930 : 650) : (story ? 1660 : 1100);
  const top = story ? 258 : 46;
  const marked = records.length > 0;
  const big = pictured ? (story ? 212 : 156) : (story ? 310 : 242);
  const start = top + (pictured ? 88 : (story ? 204 : 102));
  const stats = start + big + (pictured ? 6 : 26);
  const cloud = bank - (pictured ? 88 : 160);
  const left = pictured ? 670 : 350;
  const column = { u, ink, x: 80, left: pictured, w: pictured ? 650 : 920 };
  const line = pictured ? (story ? 52 : 46) : (story ? 68 : 48);
  const badge = pictured ? { x: 744, y: story ? 272 : 24 } : { x: 752, y: bank - 336 };
  const orb = pictured && marked ? 576 : 838;
  return (
    <>
      <View {...motion(pictured ? 'still' : 'photo')} style={{ ...box(u, 0, 0, 1080, height / u), backgroundColor: to,
        ...{ backgroundImage: `linear-gradient(180deg, ${from}, ${to})` } }}>
        {night && <Stars width={width} height={bank * u} />}
      </View>
      <View {...motion('pop')} style={box(u, orb, top - 18, 136, 136)}>
        <Orb width={136 * u} height={136 * u} />
      </View>
      <Caption {...column} x={pictured ? 80 : 264} w={pictured ? 480 : 552} y={top} h={80} bold>{phrase}</Caption>
      <Result {...column} run={run} y={start} w={pictured && marked ? 636 : 920} h={big} />
      <Stats {...column} run={run} y={stats} h={line * 1.5} />
      <Details {...column} title={title} place={place} when={inline(date, clock, temp, kcal)} y={stats + 1.6 * line} h={line} />
      <Friend u={u} x={left + 70} y={cloud - 174} />
      <View {...motion('still')} style={box(u, left, cloud, 380, 160)}>
        <PetCloud width={380 * u} height={160 * u} />
      </View>
      {pictured && <View {...motion('photo')} style={box(u, 0, bank + 100, 1080, height / u - bank - 100)}>{photo}</View>}
      <View {...motion('still')} style={box(u, 0, bank, 1080, 260)}>
        <CloudBank width={width} height={260 * u} />
      </View>
      <Medal records={records} u={u} style={{ left: badge.x * u, top: badge.y * u }} />
    </>
  );
}
