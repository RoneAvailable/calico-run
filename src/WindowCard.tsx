import { View } from 'react-native';
import { inline } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { color } from './theme';
import { box, Caption, CarriageFrame, Countryside, Friend, lines, Result, type Scene, Seat, Stats } from './SceneArt';

export function WindowCard({ run, width, height, pictured, photo, title, place, date, clock, temp, kcal, records }: Scene) {
  const u = width / 1080;
  const story = height > width * 1.5;
  const top = story ? 250 : 0;
  const seat = top + 1000;
  const when = inline(date, clock, temp, kcal);
  const sill = lines(run.indoor ? 'เดินทางอยู่กับที่' : place, 680, true);
  const titles = lines(title, 920, true);
  const extra = titles.length > 1 ? 40 : 0;
  return (
    <>
      <View {...motion('still')} style={{ ...box(u, 0, 0, 1080, seat), backgroundColor: color.fur }}>
        <View style={{ flex: 1, backgroundColor: color.ginger, opacity: 0.12 }} />
      </View>
      <View {...motion('photo')} style={box(u, 80, top + 130, 920, 720)}>
        {pictured ? photo : <Countryside width={920 * u} height={720 * u} />}
      </View>
      <View {...motion('still')} style={box(u, 0, top, 1080, 1000)}>
        <CarriageFrame width={width} height={1000 * u} />
      </View>
      <Caption u={u} x={160} y={top + 4} w={760} h={90} bold>วิวริมหน้าต่าง</Caption>
      <Friend u={u} x={112} y={top + 658} />
      {sill.map((word, i) => (
        <Caption key={i} u={u} x={352} y={top + (sill.length === 1 ? 877 : 860 + 44 * i)} w={680} h={sill.length === 1 ? 54 : 44} bold>{word}</Caption>
      ))}
      <View {...motion('still')} style={box(u, 0, seat, 1080, story ? 670 : 350)}>
        <Seat width={width} height={(story ? 670 : 350) * u} />
      </View>
      {titles.map((word, i) => (
        <Caption key={i} u={u} x={80} y={seat + (story ? 60 : 32) + i * 44} w={920} h={story && !extra ? 66 : 44} bold>{word}</Caption>
      ))}
      <Result u={u} run={run} x={80} y={seat + (story ? 126 : 76) + extra} w={920} h={(story ? 218 : 116) - extra} />
      <Stats u={u} run={run} x={80} y={seat + (story ? 348 : 193)} w={920} h={story ? 82 : 58} />
      <Caption u={u} x={70} y={seat + (story ? 432 : 292)} w={940} h={story ? 44 : 52}>{when}</Caption>
      <Medal records={records} u={u} style={{ left: 28 * u, top: (top + 24) * u }} />
    </>
  );
}
