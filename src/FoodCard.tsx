import { View } from 'react-native';
import { inline } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { isWalk } from './steps';
import {
  Awning, box, CafeWall, Caption, Details, Drink, Friend, Result, type Scene, Stats, Table,
} from './SceneArt';

const drinks = ['กาแฟ', 'ชาไทย', 'ชานมไข่มุก'] as const;

export function FoodCard({ run, width, height, pictured, photo, title, place, date, clock, temp, kcal, records }: Scene) {
  const u = width / 1080;
  const story = height > width * 1.5;
  const table = story ? 1030 : 750;
  const start = story ? 200 : 155;
  const tall = story ? 880 : 635;
  const walking = !!run.steps && run.activeMs > 0 && isWalk(run.steps * 60000 / run.activeMs);
  const index = Array.from(run.id).reduce((n, ch) => (31 * n + ch.charCodeAt(0)) >>> 0, 0);
  const name = drinks[index % drinks.length];
  const left = { u, x: 80, w: 520, left: true };
  return (
    <>
      <View {...motion('photo')} style={box(u, 0, start, 1080, tall)}>
        {pictured ? photo : <CafeWall width={width} height={tall * u} />}
      </View>
      <View {...motion('still')} style={box(u, 0, 0, 1080, story ? 258 : 202)}>
        <Awning width={width} height={(story ? 258 : 202) * u} />
      </View>
      <Friend u={u} x={116} y={table - 190} />
      <View {...motion('still')} style={box(u, 0, table, 1080, story ? 890 : 600)}>
        <Table width={width} height={(story ? 890 : 600) * u} />
      </View>
      <View {...motion('rise')} style={box(u, 658, story ? 900 : 532, 320, 430)}>
        <Drink name={name} width={320 * u} height={430 * u} />
      </View>
      <Caption {...left} y={table + (story ? 42 : 32)} h={story ? 94 : 72} bold>{walking ? 'เดินแล้วกิน' : 'วิ่งแล้วกิน'}</Caption>
      <Caption {...left} y={table + (story ? 136 : 104)} h={story ? 56 : 44}>อร่อยขึ้นเป็นกอง</Caption>
      <Result {...left} y={table + (story ? 194 : 148)} h={story ? 202 : 140} run={run} />
      <Caption u={u} x={620} y={table + (story ? 434 : 292)} w={396} h={story ? 52 : 48} bold>{name}</Caption>
      <Stats {...left} y={table + (story ? 408 : 294)} h={story ? 80 : 64} run={run} />
      <Details {...left} w={920} y={table + (story ? 496 : 360)} h={story ? 48 : 42}
        title={title} place={place} when={inline(date, clock, temp, kcal)} />
      <Medal records={records} u={u} style={{ left: 30 * u, top: (story ? 272 : 36) * u }} />
    </>
  );
}
