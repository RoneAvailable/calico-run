import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { headroom } from './cardDetails';
import {
  bubbleTextSize,
  cleanWords,
  decorPalette,
  decorSize,
  isBubble,
  ribbonTextSize,
  SAFE_BOXES,
  type DecorId,
  type DecorPalette,
} from './decorList';
import { pet } from './pets';
import { color, font } from './theme';

const INK = color.soot;
const WHITE = color.fur;
const COFFEE = '#8A5A3C';
const ROUND = { strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const strokeInk = (width = 7) => ({ stroke: INK, strokeWidth: width, ...ROUND });
const strokeWhite = (width = 19) => ({ stroke: WHITE, strokeWidth: width, ...ROUND });

function drawDecor(id: DecorId, p: DecorPalette, hasWords: boolean): ReactNode {
  switch (id) {
    case 'xmas-tree':
      return (
        <>
          <Path d="M100 14L109 31L129 34L115 48L118 63L145 92H126L158 126H138L173 164H117V184H83V164H27L62 126H42L74 92H55L82 63L85 48L71 34L91 31Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M100 14L109 31L129 34L115 48L118 63L145 92H126L158 126H138L173 164H117V184H83V164H27L62 126H42L74 92H55L82 63L85 48L71 34L91 31Z" fill="#2F6B4F" {...strokeInk(7)} />
          <Path d="M83 164H117V184H83Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M100 14L109 31L129 34L115 48L119 67L100 58L81 67L85 48L71 34L91 31Z" fill="#F6D36B" {...strokeInk(7)} />
          <Path d="M72 88Q98 109 130 94M58 123Q98 151 142 125" fill="none" {...strokeWhite(7)} />
          <Circle cx={90} cy={86} r={9} fill="#C8453B" {...strokeInk(5)} />
          <Circle cx={117} cy={117} r={9} fill="#F6D36B" {...strokeInk(5)} />
          <Circle cx={74} cy={143} r={9} fill={p.main} {...strokeInk(5)} />
          <Circle cx={135} cy={149} r={8} fill="#C8453B" {...strokeInk(5)} />
        </>
      );
    case 'gift-box':
      return (
        <>
          <Path d="M31 66H60Q35 38 55 23Q76 8 100 51Q124 8 145 23Q165 38 140 66H169Q182 66 182 79V96Q182 107 171 107V167Q171 181 157 181H43Q29 181 29 167V107Q18 107 18 96V79Q18 66 31 66Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M31 66H60Q35 38 55 23Q76 8 100 51Q124 8 145 23Q165 38 140 66H169Q182 66 182 79V96Q182 107 171 107V167Q171 181 157 181H43Q29 181 29 167V107Q18 107 18 96V79Q18 66 31 66Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M60 66Q35 38 55 23Q76 8 100 51Q124 8 145 23Q165 38 140 66Z" fill="#C8453B" {...strokeInk(7)} />
          <Path d="M68 40Q80 43 90 61M132 40Q120 43 110 61" fill="none" {...strokeInk(5)} />
          <Rect x={83} y={45} width={34} height={29} rx={12} fill="#C8453B" {...strokeInk(7)} />
          <Rect x={18} y={66} width={164} height={41} rx={11} fill="#F6D36B" {...strokeInk(7)} />
          <Path d="M82 66H118V181H82Z" fill="#C8453B" {...strokeInk(7)} />
          <Path d="M43 82H65M46 124V143" {...strokeWhite(7)} />
          <Path d="M140 130L144 140L154 144L144 148L140 158L136 148L126 144L136 140Z" fill={WHITE} />
        </>
      );
    case 'santa-hat-sticker':
      return (
        <>
          <Path d="M31 124C37 77 64 22 107 24Q151 23 164 68Q187 69 185 91Q184 112 163 114Q140 115 138 94Q128 77 116 75Q133 95 140 125Q155 129 153 144L150 163Q148 177 133 175Q87 166 40 176Q23 179 20 162L17 143Q15 128 31 124Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M31 124C37 77 64 22 107 24Q151 23 164 68Q187 69 185 91Q184 112 163 114Q140 115 138 94Q128 77 116 75Q133 95 140 125Q155 129 153 144L150 163Q148 177 133 175Q87 166 40 176Q23 179 20 162L17 143Q15 128 31 124Z" fill="#C8453B" {...strokeInk(7)} />
          <Path d="M31 124Q84 107 140 125Q155 129 153 144L150 163Q148 177 133 175Q87 166 40 176Q23 179 20 162L17 143Q15 128 31 124Z" fill={WHITE} {...strokeInk(7)} />
          <Circle cx={162} cy={91} r={23} fill={WHITE} {...strokeInk(7)} />
          <Path d="M116 75Q104 74 96 82" fill="none" {...strokeInk(6)} />
          <Path d="M55 100Q61 78 76 65" fill="none" {...strokeWhite(7)} />
          <Path d="M39 141L41 152M130 141L128 152" fill="none" stroke={p.pad} strokeWidth={6} {...ROUND} />
        </>
      );
    case 'reindeer-antlers':
      return (
        <>
          <Path d="M45 174Q31 171 35 155Q39 130 57 117L43 91L23 87Q11 84 15 72Q18 63 33 67L26 48Q22 35 34 31Q47 28 50 43L58 65L64 33Q67 19 79 23Q90 26 85 42L75 81L87 106Q100 103 113 106L125 81L115 42Q110 26 121 23Q133 19 136 33L142 65L150 43Q153 28 166 31Q178 35 174 48L167 67Q182 63 185 72Q189 84 177 87L157 91L143 117Q161 130 165 155Q169 171 155 174Q143 177 139 162Q132 133 100 133Q68 133 61 162Q57 177 45 174Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M45 174Q31 171 35 155Q39 130 57 117L43 91L23 87Q11 84 15 72Q18 63 33 67L26 48Q22 35 34 31Q47 28 50 43L58 65L64 33Q67 19 79 23Q90 26 85 42L75 81L87 106Q100 103 113 106L125 81L115 42Q110 26 121 23Q133 19 136 33L142 65L150 43Q153 28 166 31Q178 35 174 48L167 67Q182 63 185 72Q189 84 177 87L157 91L143 117Q161 130 165 155Q169 171 155 174Q143 177 139 162Q132 133 100 133Q68 133 61 162Q57 177 45 174Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M35 155Q44 104 100 104Q156 104 165 155Q169 171 155 174Q143 177 139 162Q132 133 100 133Q68 133 61 162Q57 177 45 174Q31 171 35 155Z" fill="#C8453B" {...strokeInk(7)} />
          <Path d="M51 148Q58 127 79 122" fill="none" {...strokeWhite(6)} />
          <Circle cx={100} cy={119} r={13} fill="#F6D36B" {...strokeInk(6)} />
          <Path d="M96 121H104M100 122V129" {...strokeInk(4)} />
        </>
      );
    case 'snowman-cat':
      return (
        <>
          <Path d="M51 46L52 20Q53 12 61 17L83 34Q100 29 117 34L139 17Q147 12 148 20L149 46Q167 68 149 93Q160 99 153 112L170 131Q179 141 166 150L155 154Q151 184 100 185Q45 185 43 151Q40 132 53 115Q39 104 51 93Q33 68 51 46Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M51 46L52 20Q53 12 61 17L83 34Q100 29 117 34L139 17Q147 12 148 20L149 46Q167 68 149 93Q160 99 153 112L170 131Q179 141 166 150L155 154Q151 184 100 185Q45 185 43 151Q40 132 53 115Q39 104 51 93Q33 68 51 46Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M60 29L74 41L60 48ZM140 29L126 41L140 48Z" fill={p.pad} />
          <Path d="M80 35Q96 29 110 33L104 50L97 45L91 54Z" fill={p.patch1} />
          <Path d="M116 35Q133 39 140 53Q128 66 116 59L109 49Z" fill={p.patch2} />
          <Path d="M66 67Q74 56 82 67M118 67Q126 56 134 67" fill="none" {...strokeInk(6)} />
          <Ellipse cx={65} cy={78} rx={9} ry={5} fill={p.pad} />
          <Ellipse cx={135} cy={78} rx={9} ry={5} fill={p.pad} />
          <Path d="M93 72Q100 68 107 72L100 79Z" fill={p.main} {...strokeInk(4)} />
          <Path d="M100 79Q92 90 85 81M100 79Q108 90 115 81" fill="none" {...strokeInk(4)} />
          <Path d="M132 107L151 101L170 131Q179 141 166 150L155 154Z" fill="#C8453B" {...strokeInk(7)} />
          <Path d="M51 93Q100 106 149 93Q163 103 151 115Q101 129 50 115Q37 104 51 93Z" fill="#C8453B" {...strokeInk(7)} />
          <Path d="M72 100L71 116M130 100L132 116M151 131L164 123" fill="none" {...strokeWhite(6)} />
          <Circle cx={100} cy={139} r={6} fill={INK} />
          <Circle cx={100} cy={160} r={6} fill={INK} />
        </>
      );
    case 'candy-cane':
      return (
        <>
          <Path d="M75 111Q46 93 35 105Q23 124 61 132L77 124Q94 152 111 140Q124 125 91 109Z" fill="none" {...strokeWhite(18)} />
          <Path d="M44 160L93 49C108 14 147 9 169 35Q191 61 170 92Q162 105 148 99Q131 92 140 76Q149 58 135 54Q127 51 122 63L76 175Q69 190 53 183Q37 176 44 160Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M44 160L93 49C108 14 147 9 169 35Q191 61 170 92Q162 105 148 99Q131 92 140 76Q149 58 135 54Q127 51 122 63L76 175Q69 190 53 183Q37 176 44 160Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M50 146L86 150L79 167L44 161ZM66 110L101 114L94 131L58 127ZM82 74L116 78L109 95L74 91ZM100 37Q109 25 122 22L137 55Q127 51 122 63ZM142 20Q158 21 169 35L142 62Q141 56 135 54ZM145 68L181 60Q183 72 175 84L138 89Q135 83 140 76Z" fill="#C8453B" />
          <Path d="M44 160L93 49C108 14 147 9 169 35Q191 61 170 92Q162 105 148 99Q131 92 140 76Q149 58 135 54Q127 51 122 63L76 175Q69 190 53 183Q37 176 44 160Z" fill="none" {...strokeInk(7)} />
          <Path d="M75 111Q46 93 35 105Q23 124 61 132L77 124Q94 152 111 140Q124 125 91 109Z" fill="#2F6B4F" {...strokeInk(6)} />
          <Circle cx={78} cy={117} r={12} fill="#F6D36B" {...strokeInk(6)} />
        </>
      );
    case 'fireworks':
      return (
        <>
          <Path d="M100 15L116 55L156 30L145 75L184 85L151 111L177 149L130 143L119 185L91 150L51 178L56 133L15 120L49 94L24 54L69 61Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M100 15L116 55L156 30L145 75L184 85L151 111L177 149L130 143L119 185L91 150L51 178L56 133L15 120L49 94L24 54L69 61Z" fill="#273151" {...strokeInk(7)} />
          <Path d="M100 76V46M123 85L140 65M129 105L155 111M114 123L122 149M91 125L79 149M73 110L46 116M77 87L56 74" fill="none" stroke="#F6D36B" strokeWidth={9} {...ROUND} />
          <Path d="M110 62L115 72M136 92L146 88M128 124L137 132M100 139L101 153M61 129L70 121M58 94L68 96M83 65L87 74" fill="none" stroke={p.pad} strokeWidth={6} {...ROUND} />
          <Path d="M100 83L106 95L119 100L106 106L100 119L94 106L81 100L94 95Z" fill={WHITE} />
          <Path d="M101 35h1M146 53h1M163 88h1M151 137h1M116 165h1M65 150h1M34 117h1M43 67h1" stroke={p.main} strokeWidth={8} {...ROUND} />
        </>
      );
    case 'party-popper':
      return (
        <>
          <Path d="M19 169L53 82Q58 69 76 74L76 50Q76 39 87 39Q99 39 99 50L98 68Q120 60 118 36Q116 17 130 17Q143 17 143 33Q145 59 124 77L157 64Q176 56 181 70Q186 85 168 90L132 100Q152 109 146 126Q143 135 130 140L34 183Q12 190 19 169Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M19 169L53 82Q58 69 76 74L76 50Q76 39 87 39Q99 39 99 50L98 68Q120 60 118 36Q116 17 130 17Q143 17 143 33Q145 59 124 77L157 64Q176 56 181 70Q186 85 168 90L132 100Q152 109 146 126Q143 135 130 140L34 183Q12 190 19 169Z" fill="#F6D36B" {...strokeInk(7)} />
          <Path d="M76 74V50Q76 39 87 39Q99 39 99 50L98 77Z" fill={p.pad} {...strokeInk(6)} />
          <Path d="M98 68Q120 60 118 36Q116 17 130 17Q143 17 143 33Q145 59 124 77L113 88Z" fill={p.main} {...strokeInk(6)} />
          <Path d="M124 77L157 64Q176 56 181 70Q186 85 168 90L132 100L117 91Z" fill="#56547A" {...strokeInk(6)} />
          <Path d="M19 169L53 82Q87 122 130 140L34 183Q12 190 19 169Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M44 106Q65 138 98 154L78 163Q51 148 37 126ZM29 146Q40 163 56 173L34 183Q12 190 19 169Z" fill="#F6D36B" />
          <Path d="M19 169L53 82Q87 122 130 140L34 183Q12 190 19 169Z" fill="none" {...strokeInk(7)} />
          <Path d="M53 82Q63 61 100 84Q153 110 146 126Q139 146 106 128Q69 110 53 82Z" fill="#273151" {...strokeInk(7)} />
          <Path d="M76 86L91 94M105 103L128 119" fill="none" stroke={p.pad} strokeWidth={7} {...ROUND} />
        </>
      );
    case 'party-hat-sticker':
      return (
        <>
          <Path d="M82 55Q62 51 67 33Q66 16 85 15Q103 10 110 26Q121 42 102 54L172 163Q179 176 164 179Q102 187 36 179Q22 177 28 163Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M82 55Q62 51 67 33Q66 16 85 15Q103 10 110 26Q121 42 102 54L172 163Q179 176 164 179Q102 187 36 179Q22 177 28 163Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M66 88L112 70L125 91L53 114ZM41 137L139 112L152 133L30 160Z" fill={p.main} />
          <Path d="M82 55L28 163Q22 177 36 179Q102 187 164 179Q179 176 172 163L102 54" fill="none" {...strokeInk(7)} />
          <Path d="M28 163Q101 146 172 163Q179 176 164 179Q102 187 36 179Q22 177 28 163Z" fill={p.pad} {...strokeInk(7)} />
          <Path d="M82 55Q62 51 67 33Q66 16 85 15Q103 10 110 26Q121 42 102 54Q92 60 82 55Z" fill="#F6D36B" {...strokeInk(7)} />
          <Path d="M78 31L86 26" {...strokeWhite(6)} />
        </>
      );
    case 'sparkler':
      return (
        <>
          <Path d="M23 169L87 104L56 105L76 82L43 66L80 61L68 27L101 45L115 14L128 48L163 26L151 61L185 72L153 87L174 118L137 108L131 142L108 116L40 184Q33 190 25 183Q17 176 23 169Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M23 169L87 104L56 105L76 82L43 66L80 61L68 27L101 45L115 14L128 48L163 26L151 61L185 72L153 87L174 118L137 108L131 142L108 116L40 184Q33 190 25 183Q17 176 23 169Z" fill="#F6D36B" {...strokeInk(7)} />
          <Path d="M23 169L87 104L108 116L40 184Q33 190 25 183Q17 176 23 169Z" fill="#56547A" {...strokeInk(7)} />
          <Path d="M23 169L59 133L75 149L40 184Q33 190 25 183Q17 176 23 169Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M115 48L123 68L144 75L123 83L115 105L107 83L86 75L107 68Z" fill={WHITE} {...strokeInk(5)} />
          <Path d="M88 49L96 58M139 54L133 61M144 96L137 90M94 94L99 89" fill="none" stroke={p.pad} strokeWidth={7} {...ROUND} />
          <Path d="M36 168L53 151" fill="none" {...strokeWhite(6)} />
        </>
      );
    case 'running-shoe':
      return (
        <>
          <Path d="M25 58 Q42 43 59 58 L83 78 L103 49 Q110 42 119 53 L144 99 L169 108 Q185 114 183 134 L181 149 Q179 160 161 160 H36 Q17 160 17 143 L21 78 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M25 58 Q42 43 59 58 L83 78 L103 49 Q110 42 119 53 L144 99 L169 108 Q185 114 183 134 L181 149 Q179 160 161 160 H36 Q17 160 17 143 L21 78 Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M18 132 Q86 143 183 130 L181 149 Q179 160 161 160 H36 Q17 160 17 143 Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M25 58 Q42 43 59 58 L83 78 L71 96 Q40 94 25 58 Z" fill={p.patch2} {...strokeInk(7)} />
          <Path d="M106 76 L130 65 M115 91 L138 81 M125 106 L148 97" fill="none" {...strokeInk(7)} />
          <Path d="M37 109 Q60 120 79 108" fill="none" stroke={WHITE} strokeWidth={10} {...ROUND} />
          <Path d="M46 144 V155 M75 146 V156 M143 144 V155" fill="none" {...strokeInk(7)} />
        </>
      );
    case 'water-bottle':
      return (
        <>
          <Path d="M86 16H114V32H128Q135 32 135 40V53C135 62 150 68 150 84L147 164Q146 183 128 183H72Q54 183 53 164L50 84C50 68 65 62 65 53V40Q65 32 72 32H86Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M86 16H114V32H128Q135 32 135 40V53C135 62 150 68 150 84L147 164Q146 183 128 183H72Q54 183 53 164L50 84C50 68 65 62 65 53V40Q65 32 72 32H86Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M86 16H114V32H128Q135 32 135 40V51H65V40Q65 32 72 32H86Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M86 32H114" fill="none" {...strokeInk(5)} />
          <Path d="M55 93C77 81 94 105 118 94Q135 86 145 91L142 163Q141 178 128 178H72Q59 178 58 163Z" fill={p.pad} />
          <Path d="M55 93C77 81 94 105 118 94Q135 86 145 91" fill="none" {...strokeInk(5)} />
          <Path d="M70 76Q68 80 68 87" fill="none" stroke={p.pad} strokeWidth={7} {...ROUND} />
          <Path d="M100 125C111 125 122 138 122 147C122 157 113 159 106 156Q100 153 94 156C87 159 78 157 78 147C78 138 89 125 100 125Z" fill={INK} />
          <Ellipse cx={74} cy={124} rx={6.5} ry={8} fill={INK} />
          <Ellipse cx={91} cy={113} rx={7} ry={9} fill={INK} />
          <Ellipse cx={109} cy={113} rx={7} ry={9} fill={INK} />
          <Ellipse cx={126} cy={124} rx={6.5} ry={8} fill={INK} />
        </>
      );
    case 'sport-watch':
      return (
        <>
          <Path d="M80 14H120Q133 14 135 28L139 44Q162 46 162 70V83H170Q176 83 176 90V110Q176 117 170 117H162V130Q162 154 139 156L135 172Q133 186 120 186H80Q67 186 65 172L61 156Q38 154 38 130V70Q38 46 61 44L65 28Q67 14 80 14Z" fill={p.main} {...strokeWhite(19)} />
          <Path d="M80 14H120Q133 14 135 28L139 44Q162 46 162 70V83H170Q176 83 176 90V110Q176 117 170 117H162V130Q162 154 139 156L135 172Q133 186 120 186H80Q67 186 65 172L61 156Q38 154 38 130V70Q38 46 61 44L65 28Q67 14 80 14Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M61 44H139M61 156H139M162 83V117" fill="none" {...strokeInk(6)} />
          <Rect x={50} y={56} width={100} height={88} rx={20} fill={WHITE} {...strokeInk(6)} />
          <Path d="M78 82H63V99H78V118H63M96 82V99H112M112 82V118M124 82H138V118H124M125 99H138" fill="none" {...strokeInk(6.5)} />
          <Circle cx={87} cy={92} r={3.5} fill={INK} />
          <Circle cx={87} cy={108} r={3.5} fill={INK} />
          <Path d="M89 29H111M89 171H111" fill="none" stroke={WHITE} strokeWidth={6} {...ROUND} />
          <Path d="M89 131H111" fill="none" stroke={p.main} strokeWidth={5} {...ROUND} />
        </>
      );
    case 'running-cap':
      return (
        <>
          <Path d="M25 126C24 81 46 49 82 43Q82 34 92 34Q104 34 105 44C138 50 156 79 156 116Q177 125 186 140C188 151 172 159 152 162C122 168 94 159 71 146Q42 145 25 135Z" fill={p.main} {...strokeWhite(19)} />
          <Path d="M25 126C24 81 46 49 82 43Q82 34 92 34Q104 34 105 44C138 50 156 79 156 116Q177 125 186 140C188 151 172 159 152 162C122 168 94 159 71 146Q42 145 25 135Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M83 44Q94 41 105 45" fill="none" {...strokeInk(6)} />
          <Path d="M93 46C77 61 68 86 70 121M98 46C121 60 132 85 132 112" fill="none" {...strokeInk(5)} />
          <Path d="M25 126Q46 132 71 128Q114 109 156 116Q177 125 186 140C188 151 172 159 152 162C122 168 94 159 71 146Q42 145 25 135Z" fill={p.patch1} {...strokeInk(7)} />
          <Path d="M71 128Q111 123 140 137Q159 146 179 143" fill="none" {...strokeInk(5)} />
          <Path d="M44 99Q47 81 59 70" fill="none" stroke={WHITE} strokeWidth={8} {...ROUND} />
          <Circle cx={110} cy={84} r={6} fill={WHITE} {...strokeInk(4)} />
        </>
      );
    case 'speed-wings':
      return (
        <>
          <Path d="M100 87 Q71 45 22 42 Q9 42 20 63 L37 81 Q13 78 24 97 L44 113 Q25 113 40 130 Q66 150 88 136 L100 155 L112 136 Q134 150 160 130 Q175 113 156 113 L176 97 Q187 78 163 81 L180 63 Q191 42 178 42 Q129 45 100 87 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M100 87 Q71 45 22 42 Q9 42 20 63 L37 81 Q13 78 24 97 L44 113 Q25 113 40 130 Q66 150 88 136 L100 155 L112 136 Q134 150 160 130 Q175 113 156 113 L176 97 Q187 78 163 81 L180 63 Q191 42 178 42 Q129 45 100 87 Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M37 81 L65 96 M44 113 L70 119 M163 81 L135 96 M156 113 L130 119" fill="none" {...strokeInk(7)} />
          <Path d="M105 59 L71 111 H94 L86 150 L130 93 H106 L119 59 Z" fill={p.eye} {...strokeInk(7)} />
        </>
      );
    case 'medal':
      return (
        <>
          <Path d="M32 17H76L100 58L124 17H168L127 87C150 98 160 120 153 145C147 169 126 185 100 185C74 185 53 169 47 145C40 120 50 98 73 87Z" fill={p.main} {...strokeWhite(19)} />
          <Path d="M32 17H76L100 58L124 17H168L127 87C150 98 160 120 153 145C147 169 126 185 100 185C74 185 53 169 47 145C40 120 50 98 73 87Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M48 21H62L99 85L87 91ZM138 21H152L114 89L101 84Z" fill={WHITE} />
          <Path d="M100 58L116 85M100 58L84 85" fill="none" {...strokeInk(6)} />
          <Rect x={80} y={73} width={40} height={24} rx={8} fill={WHITE} {...strokeInk(6)} />
          <Circle cx={100} cy={131} r={54} fill={p.eye} {...strokeInk(7)} />
          <Circle cx={100} cy={131} r={42} fill="none" {...strokeInk(4)} />
          <Path d="M73 128L75 108L91 118Q100 115 109 118L125 108L127 128C132 146 118 155 100 155C82 155 68 146 73 128Z" fill="none" {...strokeInk(5.5)} />
          <Circle cx={87} cy={133} r={3.5} fill={INK} />
          <Circle cx={113} cy={133} r={3.5} fill={INK} />
          <Path d="M95 136H105L100 141Z" fill={INK} {...strokeInk(2)} />
          <Path d="M100 141Q95 148 90 143M100 141Q105 148 110 143" fill="none" {...strokeInk(3.5)} />
          <Path d="M64 106Q69 99 78 95" fill="none" stroke={WHITE} strokeWidth={5} {...ROUND} />
        </>
      );
    case 'iced-coffee':
      return (
        <>
          <Path d="M43 72Q46 36 101 35L116 14H148Q155 14 155 21Q155 28 148 28H124L117 37Q151 43 157 72H162Q170 72 170 80Q170 89 161 89H156L145 170Q143 184 129 184H71Q57 184 55 170L44 89H39Q30 89 30 80Q30 72 39 72Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M43 72Q46 36 101 35L116 14H148Q155 14 155 21Q155 28 148 28H124L117 37Q151 43 157 72H162Q170 72 170 80Q170 89 161 89H156L145 170Q143 184 129 184H71Q57 184 55 170L44 89H39Q30 89 30 80Q30 72 39 72Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M76 82L116 14H148Q155 14 155 21Q155 28 148 28H124L93 82Z" fill={p.main} {...strokeInk(6)} />
          <Path d="M43 72Q48 35 100 35Q150 35 157 72Z" fill={WHITE} fillOpacity={0.75} {...strokeInk(6)} />
          <Path d="M49 93H151L140 169Q139 179 128 179H72Q61 179 60 169Z" fill={COFFEE} />
          <Path d="M55 104C91 129 109 87 147 107M66 163Q91 146 114 161Q125 168 139 161" fill="none" stroke={WHITE} strokeWidth={7} {...ROUND} />
          <Path d="M64 87L86 83L91 103L69 108ZM116 87L137 92L132 112L111 107Z" fill={WHITE} fillOpacity={0.85} {...strokeInk(4)} />
          <Rect x={30} y={72} width={140} height={17} rx={8.5} fill={WHITE} {...strokeInk(6)} />
          <Path d="M48 115Q100 120 152 115L146 154Q100 159 54 154Z" fill={p.pad} {...strokeInk(5)} />
          <Path d="M100 134C107 134 114 143 114 148Q114 154 107 152Q100 149 93 152Q86 154 86 148C86 143 93 134 100 134Z" fill={INK} />
          <Ellipse cx={82} cy={135} rx={4.5} ry={5.5} fill={INK} />
          <Ellipse cx={94} cy={128} rx={4.5} ry={5.5} fill={INK} />
          <Ellipse cx={106} cy={128} rx={4.5} ry={5.5} fill={INK} />
          <Ellipse cx={118} cy={135} rx={4.5} ry={5.5} fill={INK} />
        </>
      );
    case 'finish-ribbon':
      return (
        <>
          <Path d="M29 61Q100 50 171 61V79L188 76L178 110L188 147L150 143L141 134Q100 130 59 134L50 143L12 147L22 110L12 76L29 79Z" fill={p.main} {...strokeWhite(19)} />
          <Path d="M29 61Q100 50 171 61V79L188 76L178 110L188 147L150 143L141 134Q100 130 59 134L50 143L12 147L22 110L12 76L29 79Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M29 79L12 76L22 110L12 147L50 143V119L29 129ZM171 79L188 76L178 110L188 147L150 143V119L171 129Z" fill={p.patch1} {...strokeInk(6)} />
          <Path d="M29 129L50 143V120ZM171 129L150 143V120Z" fill={p.pad} {...strokeInk(6)} />
          <Path d="M29 61Q100 50 171 61V134Q100 127 29 134Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M39 69Q100 61 161 69" fill="none" stroke={WHITE} strokeWidth={5} {...ROUND} />
        </>
      );
    case 'cheer-fight':
      return (
        <>
          <Path d="M100 28 L119 46 L149 30 L152 54 L181 55 L168 78 L187 97 L170 115 L181 141 L148 139 L139 166 L113 149 L86 171 L76 146 L43 158 L43 136 L16 132 L30 108 L14 87 L34 73 L24 48 L56 52 L69 27 L86 46 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M100 28 L119 46 L149 30 L152 54 L181 55 L168 78 L187 97 L170 115 L181 141 L148 139 L139 166 L113 149 L86 171 L76 146 L43 158 L43 136 L16 132 L30 108 L14 87 L34 73 L24 48 L56 52 L69 27 L86 46 Z" fill={p.eye} {...strokeInk(7)} />
        </>
      );
    case 'cheer-done':
      return (
        <>
          <Path d="M51 38 H149 Q183 38 183 72 V113 Q183 146 149 146 H119 L82 175 L86 146 H51 Q17 146 17 113 V72 Q17 38 51 38 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M51 38 H149 Q183 38 183 72 V113 Q183 146 149 146 H119 L82 175 L86 146 H51 Q17 146 17 113 V72 Q17 38 51 38 Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M46 54 H69 M135 130 H154" fill="none" stroke={WHITE} strokeWidth={7} {...ROUND} />
        </>
      );
    case 'cheer-easy':
      return (
        <>
          <Path d="M34 68 Q21 38 57 37 Q75 17 99 37 Q128 17 145 42 Q179 35 174 69 Q193 84 178 108 Q188 139 151 141 Q129 162 106 146 L71 170 L73 146 Q46 156 37 136 Q9 135 19 107 Q5 84 34 68 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M34 68 Q21 38 57 37 Q75 17 99 37 Q128 17 145 42 Q179 35 174 69 Q193 84 178 108 Q188 139 151 141 Q129 162 106 146 L71 170 L73 146 Q46 156 37 136 Q9 135 19 107 Q5 84 34 68 Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M56 49 Q69 40 79 49 M123 135 Q134 140 143 130" fill="none" stroke={p.pad} strokeWidth={7} {...ROUND} />
        </>
      );
    case 'cheer-food':
      return (
        <>
          <Path d="M19 84 Q19 43 58 43 L58 23 L87 43 H118 L148 23 L148 44 Q181 48 181 84 V111 Q181 147 141 147 H123 L137 174 L92 147 H58 Q19 147 19 111 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M19 84 Q19 43 58 43 L58 23 L87 43 H118 L148 23 L148 44 Q181 48 181 84 V111 Q181 147 141 147 H123 L137 174 L92 147 H58 Q19 147 19 111 Z" fill={p.pad} {...strokeInk(7)} />
          <Path d="M42 130 H58 M141 130 H157" fill="none" stroke={WHITE} strokeWidth={7} {...ROUND} />
        </>
      );
    case 'cheer-tired':
      return (
        <>
          <Path d="M91 41C109 41 124 45 137 53Q143 37 154 21Q158 15 163 22C176 42 184 55 184 69Q184 84 169 91Q172 98 172 106C172 139 138 160 93 160Q80 160 69 157L34 178L42 145Q17 129 17 103C17 67 47 41 91 41Z" fill={p.pad} {...strokeWhite(19)} />
          <Path d="M91 41C109 41 124 45 137 53Q143 37 154 21Q158 15 163 22C176 42 184 55 184 69Q184 84 169 91Q172 98 172 106C172 139 138 160 93 160Q80 160 69 157L34 178L42 145Q17 129 17 103C17 67 47 41 91 41Z" fill={p.pad} {...strokeInk(7)} />
          <Path d="M154 21Q158 15 163 22C176 42 184 55 184 69C184 83 173 93 159 93C144 93 133 83 133 69Q133 52 154 21Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M145 67Q145 77 154 80" fill="none" stroke={p.pad} strokeWidth={6} {...ROUND} />
          <Path d="M39 86Q47 67 69 63" fill="none" stroke={WHITE} strokeWidth={9} {...ROUND} />
          {/* ซ่อนหน้าเศร้าตอนมีคำพูด จะได้ไม่ซ้อนหลังตัวหนังสือ */}
          {!hasWords && (
            <>
              <Ellipse cx={67} cy={103} rx={6.5} ry={9} fill={INK} />
              <Ellipse cx={116} cy={103} rx={6.5} ry={9} fill={INK} />
              <Path d="M80 128Q91 118 103 128" fill="none" {...strokeInk(6)} />
            </>
          )}
        </>
      );
    case 'cheer-again':
      return (
        <>
          <Path d="M43 38 H157 Q185 38 185 66 V119 Q185 147 157 147 H80 L46 172 L49 147 H43 Q15 147 15 119 V66 Q15 38 43 38 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M43 38 H157 Q185 38 185 66 V119 Q185 147 157 147 H80 L46 172 L49 147 H43 Q15 147 15 119 V66 Q15 38 43 38 Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M41 53 H75 M128 132 H160" fill="none" stroke={p.main} strokeWidth={9} {...ROUND} />
        </>
      );
    case 'happy-sun':
      return (
        <>
          <Path d="M100 15 L114 44 L142 27 L145 58 L176 57 L160 85 L186 100 L160 115 L176 143 L145 142 L142 173 L114 156 L100 185 L86 156 L58 173 L55 142 L24 143 L40 115 L14 100 L40 85 L24 57 L55 58 L58 27 L86 44 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M100 15 L114 44 L142 27 L145 58 L176 57 L160 85 L186 100 L160 115 L176 143 L145 142 L142 173 L114 156 L100 185 L86 156 L58 173 L55 142 L24 143 L40 115 L14 100 L40 85 L24 57 L55 58 L58 27 L86 44 Z" fill={p.main} {...strokeInk(7)} />
          <Circle cx={100} cy={100} r={53} fill={p.eye} {...strokeInk(7)} />
          <Path d="M74 95 Q82 83 90 95 M110 95 Q118 83 126 95 M88 111 Q100 126 112 111" fill="none" {...strokeInk(7)} />
          <Path d="M68 108 H76 M124 108 H132" fill="none" stroke={p.pad} strokeWidth={10} {...ROUND} />
        </>
      );
    case 'sleepy-moon':
      return (
        <>
          <Path d="M105 25 C55 20 20 57 20 104 C20 153 64 186 110 177 Q163 166 177 115 Q145 137 113 123 Q71 103 83 59 Q88 39 105 25 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M105 25 C55 20 20 57 20 104 C20 153 64 186 110 177 Q163 166 177 115 Q145 137 113 123 Q71 103 83 59 Q88 39 105 25 Z" fill={p.eye} {...strokeInk(7)} />
          <Path d="M43 105 Q51 115 59 105 M77 125 Q85 135 93 125 M52 133 Q60 143 69 136" fill="none" {...strokeInk(7)} />
          <Path d="M143 27 L151 46 L172 54 L151 62 L143 82 L135 62 L115 54 L135 46 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M143 27 L151 46 L172 54 L151 62 L143 82 L135 62 L115 54 L135 46 Z" fill={p.main} {...strokeInk(7)} />
        </>
      );
    case 'rain-cloud':
      return (
        <>
          <Path d="M51 119 Q17 119 17 89 Q17 62 46 59 Q52 24 91 24 Q126 24 137 56 Q179 51 183 87 Q185 119 150 119 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M51 119 Q17 119 17 89 Q17 62 46 59 Q52 24 91 24 Q126 24 137 56 Q179 51 183 87 Q185 119 150 119 Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M66 79 V86 M126 79 V86 M87 100 Q96 92 105 100" fill="none" {...strokeInk(7)} />
          <Path d="M53 139 L42 161 M104 139 L90 170 M154 139 L143 161" fill="none" {...strokeWhite(19)} />
          <Path d="M53 139 L42 161 M104 139 L90 170 M154 139 L143 161" fill="none" {...strokeInk(7)} />
        </>
      );
    case 'sunrise-hills':
      return (
        <>
          <Path d="M18 127 Q34 110 53 112 Q45 64 100 55 Q152 61 148 111 Q169 112 182 127 V161 H18 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M18 127 Q34 110 53 112 Q45 64 100 55 Q152 61 148 111 Q169 112 182 127 V161 H18 Z" fill={p.eye} {...strokeInk(7)} />
          <Path d="M18 127 Q59 88 111 127 Q146 100 182 127 V161 H18 Z" fill={p.patch1} {...strokeInk(7)} />
          <Path d="M18 148 Q75 118 113 138 Q155 157 182 136 V161 H18 Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M100 20 V35 M45 37 L56 50 M155 37 L144 50 M24 77 L38 81 M176 77 L162 81" fill="none" {...strokeWhite(19)} />
          <Path d="M100 20 V35 M45 37 L56 50 M155 37 L144 50 M24 77 L38 81 M176 77 L162 81" fill="none" {...strokeInk(7)} />
        </>
      );
    case 'hot-day':
      return (
        <>
          <Path d="M76 36 Q76 17 97 17 Q118 17 118 36 V111 Q140 124 140 146 A43 37 0 0 1 54 146 Q54 124 76 111 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M76 36 Q76 17 97 17 Q118 17 118 36 V111 Q140 124 140 146 A43 37 0 0 1 54 146 Q54 124 76 111 Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M89 48 Q89 40 97 40 Q105 40 105 48 V123 A25 24 0 1 1 89 123 Z" fill={p.main} {...strokeInk(7)} />
          <Path d="M107 65 H117 M107 86 H117 M107 106 H117" fill="none" {...strokeInk(7)} />
          <Path d="M40 44 Q28 55 40 67 Q52 79 40 90 M156 40 Q144 51 156 63 Q168 75 156 86" fill="none" {...strokeWhite(19)} />
          <Path d="M40 44 Q28 55 40 67 Q52 79 40 90 M156 40 Q144 51 156 63 Q168 75 156 86" fill="none" {...strokeInk(7)} />
        </>
      );
    case 'little-train':
      return (
        <>
          <Path d="M53 32 H79 V20 H121 V32 H147 Q169 32 169 57 V143 Q169 157 153 157 L170 180 H30 L47 157 Q31 157 31 143 V57 Q31 32 53 32 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M53 32 H79 V20 H121 V32 H147 Q169 32 169 57 V143 Q169 157 153 157 L170 180 H30 L47 157 Q31 157 31 143 V57 Q31 32 53 32 Z" fill={p.main} {...strokeInk(7)} />
          <Rect x={46} y={49} width={108} height={59} rx={12} fill={WHITE} {...strokeInk(7)} />
          <Path d="M100 49 V108" fill="none" {...strokeInk(7)} />
          <Circle cx={60} cy={132} r={11} fill={p.eye} {...strokeInk(7)} />
          <Circle cx={140} cy={132} r={11} fill={p.eye} {...strokeInk(7)} />
          <Path d="M85 130 Q100 145 115 130" fill="none" {...strokeInk(7)} />
          <Path d="M47 157 H153 L170 180 H30 Z" fill={p.patch2} {...strokeInk(7)} />
          <Path d="M70 160 L59 177 M100 160 V177 M130 160 L141 177" fill="none" stroke={WHITE} strokeWidth={7} {...ROUND} />
        </>
      );
    case 'station-whistle':
      return (
        <>
          <Path d="M27 76 H96 Q112 58 135 63 A48 48 0 1 1 88 129 H27 Q17 129 17 119 V86 Q17 76 27 76 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M27 76 H96 Q112 58 135 63 A48 48 0 1 1 88 129 H27 Q17 129 17 119 V86 Q17 76 27 76 Z" fill={p.main} {...strokeInk(7)} />
          <Circle cx={134} cy={111} r={25} fill={p.eye} {...strokeInk(7)} />
          <Path d="M42 77 V127 M68 77 V97 H89 V78" fill={WHITE} {...strokeInk(7)} />
          <Path d="M110 39 L105 22 M138 39 L145 21 M160 49 L175 37" fill="none" {...strokeWhite(19)} />
          <Path d="M110 39 L105 22 M138 39 L145 21 M160 49 L175 37" fill="none" {...strokeInk(7)} />
        </>
      );
    case 'railway-crossing':
      return (
        <>
          <Path d="M33 17L100 48L167 17L179 42L132 64L179 86L167 111L151 104Q166 110 166 127Q166 149 144 149Q126 149 121 136H111V184H89V136H79Q74 149 56 149Q34 149 34 127Q34 110 49 104L33 111L21 86L68 64L21 42Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M33 17L100 48L167 17L179 42L132 64L179 86L167 111L151 104Q166 110 166 127Q166 149 144 149Q126 149 121 136H111V184H89V136H79Q74 149 56 149Q34 149 34 127Q34 110 49 104L33 111L21 86L68 64L21 42Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M89 84V184H111V84" fill={WHITE} {...strokeInk(6)} />
          <Path d="M56 118H144V136H56Z" fill={WHITE} {...strokeInk(6)} />
          <Path d="M33 17L179 86L167 111L21 42Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M21 86L167 17L179 42L33 111Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M33 17L57 28L45 53L21 42ZM155 75L179 86L167 111L143 100ZM21 86L45 75L57 100L33 111ZM143 28L167 17L179 42L155 53Z" fill={p.main} {...strokeInk(5)} />
          <Circle cx={56} cy={127} r={22} fill={WHITE} {...strokeInk(7)} />
          <Circle cx={144} cy={127} r={22} fill={WHITE} {...strokeInk(7)} />
          <Circle cx={56} cy={127} r={13} fill={p.eye} {...strokeInk(4)} />
          <Circle cx={144} cy={127} r={13} fill={p.eye} {...strokeInk(4)} />
          <Path d="M48 124L52 120M136 124L140 120" fill="none" stroke={WHITE} strokeWidth={4} {...ROUND} />
        </>
      );
    case 'paw-heart':
      return (
        <>
          <Path d="M100 180 Q26 131 18 84 Q11 42 49 30 Q79 20 100 51 Q121 20 151 30 Q189 42 182 84 Q174 131 100 180 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M100 180 Q26 131 18 84 Q11 42 49 30 Q79 20 100 51 Q121 20 151 30 Q189 42 182 84 Q174 131 100 180 Z" fill={p.pad} {...strokeInk(7)} />
          <Path d="M76 113 Q80 95 100 95 Q120 95 124 113 Q142 132 121 140 Q110 143 100 136 Q90 143 79 140 Q58 132 76 113 Z" fill={WHITE} {...strokeInk(7)} />
          <Ellipse cx={61} cy={93} rx={10} ry={13} fill={WHITE} {...strokeInk(7)} />
          <Ellipse cx={85} cy={76} rx={10} ry={14} fill={WHITE} {...strokeInk(7)} />
          <Ellipse cx={115} cy={76} rx={10} ry={14} fill={WHITE} {...strokeInk(7)} />
          <Ellipse cx={139} cy={93} rx={10} ry={13} fill={WHITE} {...strokeInk(7)} />
        </>
      );
    case 'pet-bell':
      return (
        <>
          <Path d="M79 48 V37 Q79 16 100 16 Q121 16 121 37 V48 Q167 61 167 113 A67 67 0 0 1 33 113 Q33 61 79 48 Z" fill={WHITE} {...strokeWhite(19)} />
          <Path d="M79 48 V37 Q79 16 100 16 Q121 16 121 37 V48 Q167 61 167 113 A67 67 0 0 1 33 113 Q33 61 79 48 Z" fill={p.eye} {...strokeInk(7)} />
          <Path d="M91 45 V35 Q91 27 100 27 Q109 27 109 35 V45 Z" fill={WHITE} {...strokeInk(7)} />
          <Path d="M35 95 Q100 83 165 95 L167 112 Q100 100 33 112 Z" fill={p.main} {...strokeInk(7)} />
          <Circle cx={100} cy={136} r={13} fill={INK} {...strokeInk(7)} />
          <Path d="M100 149 V178" fill="none" {...strokeInk(7)} />
          <Path d="M58 78 Q66 64 79 61" fill="none" stroke={WHITE} strokeWidth={10} {...ROUND} />
        </>
      );
  }
}

/** วาดสติกเกอร์ตกแต่งหนึ่งชิ้นในกรอบสี่เหลี่ยมจัตุรัสขนาด size ใช้ได้ทั้งบนการ์ดและในถาด */
export function Decor({ id, words, size = decorSize(id), km }: { id: DecorId; words?: string; size?: number; km?: string }) {
  const s = size / 200;
  const p = decorPalette(pet.palette);
  const bubble = isBubble(id);
  const shown = bubble && words ? cleanWords(words) : '';
  const box = bubble ? SAFE_BOXES[id] : id === 'finish-ribbon' ? SAFE_BOXES['finish-ribbon'] : null;
  const textSize = shown && box ? bubbleTextSize(shown, box) * s : 0;
  const kmSize = id === 'finish-ribbon' && km ? ribbonTextSize(km) * s : 0;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}>
        {drawDecor(id, p, shown !== '')}
      </Svg>
      {box && shown !== '' && (
        <View
          style={{
            position: 'absolute',
            left: box.x * s,
            top: box.y * s,
            width: box.width * s,
            height: box.height * s,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            allowFontScaling={false}
            numberOfLines={2}
            style={{
              fontFamily: font.textBold,
              fontSize: textSize,
              lineHeight: textSize * 1.3,
              textAlign: 'center',
              color: INK,
              ...(Platform.OS === 'web' && ({ textWrap: 'balance' } as object)),
              ...headroom(textSize),
            }}
          >
            {shown === 'เมอร์รี่คริสต์มาส' ? 'เมอร์รี่\nคริสต์มาส' : shown}
          </Text>
        </View>
      )}
      {box && id === 'finish-ribbon' && km && (
        <View
          style={{
            position: 'absolute',
            left: box.x * s,
            top: box.y * s,
            width: box.width * s,
            height: box.height * s,
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'center',
            gap: 3 * s,
            paddingTop: (box.height * s - kmSize * 1.15) / 2,
          }}
        >
          <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: font.num, fontSize: kmSize, lineHeight: kmSize * 1.1, color: INK }}>
            {km}
          </Text>
          <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: font.textBold, fontSize: kmSize * 0.44, lineHeight: kmSize * 0.65, color: INK }}>
            กม.
          </Text>
        </View>
      )}
    </View>
  );
}
