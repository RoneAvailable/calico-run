import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { letters, squeeze } from './cardDetails';
import { motion } from './motion';
import { pet } from './pets';
import { Picture } from './Picture';
import type { Template } from './templates';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace, type Run } from './track';

type Size = { width: number; height: number };

export function CarriageFrame({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 1080 1000" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Path fill={color.fur} stroke="none" fillRule="evenodd" d="M0 0H1080V1000H0Z M192 140H888Q990 140 990 242V738Q990 840 888 840H192Q90 840 90 738V242Q90 140 192 140Z"/>
      <Path fill={color.ginger} fillOpacity=".12" stroke="none" fillRule="evenodd" d="M0 0H1080V1000H0Z M192 140H888Q990 140 990 242V738Q990 840 888 840H192Q90 840 90 738V242Q90 140 192 140Z"/>
      <Path fill={color.ginger} strokeWidth="10" fillRule="evenodd" d="M185 103H895Q1027 103 1027 235V745Q1027 877 895 877H185Q53 877 53 745V235Q53 103 185 103Z M192 140H888Q990 140 990 242V738Q990 840 888 840H192Q90 840 90 738V242Q90 140 192 140Z"/>
      <Path d="M73 343V235Q73 123 185 123H728" fill="none" stroke={color.fur} strokeWidth="7"/>
      <Path d="M192 140H888Q990 140 990 242V738Q990 840 888 840H192Q90 840 90 738V242Q90 140 192 140Z" fill="none" strokeWidth="11"/>
      <Path d="M0 79H128M952 79H1080" fill="none" strokeWidth="5"/>
      <Path d="M29 856H1051L1072 952H8Z" fill={color.fur} strokeWidth="10"/>
      <Path d="M8 952H1072V966Q1072 988 1050 988H30Q8 988 8 966Z" fill={color.ginger} strokeWidth="10"/>
      <Path d="M91 881H311" fill="none" strokeWidth="5"/>
    </Svg>
  );
}

export function Seat({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 1080 660" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M0 0H1080V660H0Z" fill={color.ginger} stroke="none"/>
      <Path d="M-16 506V84Q-16 10 63 10H1017Q1096 10 1096 84V506Z" fill={color.pad} strokeWidth="11"/>
      <Path d="M29 474V93Q29 48 76 48H1004Q1051 48 1051 93V474" fill="none" strokeWidth="5" strokeDasharray="15 15"/>
      <Path d="M0 499Q37 481 84 481H996Q1043 481 1080 499V570H0Z" fill={color.ginger} strokeWidth="10"/>
      <Path d="M0 514Q44 498 90 498H990Q1036 498 1080 514" fill="none" stroke={color.fur} strokeOpacity=".65" strokeWidth="6"/>
      <Path d="M-12 552Q16 536 72 536H1008Q1064 536 1092 552V674H-12Z" fill={color.pad} strokeWidth="10"/>
      <Path d="M42 125V393M1038 125V393" fill="none" strokeWidth="6" strokeOpacity=".25"/>
    </Svg>
  );
}

export function Countryside({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 920 720" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Defs><LinearGradient id="window-country" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#CFE6F2"/>
      <Stop offset="1" stopColor="#FBE3C4"/>
      </LinearGradient></Defs>
      <Rect width="920" height="720" fill="url(#window-country)" stroke="none"/>
      <Path d="M-18 189Q-8 147 40 151Q64 92 116 119Q149 126 153 157Q188 149 211 189Z" fill={color.fur} stroke="none"/>
      <Path d="M599 120Q608 88 643 91Q665 43 707 65Q734 74 742 99Q782 92 798 120Z" fill={color.fur} stroke="none"/>
      <Path d="M389 263Q400 238 428 241Q457 200 495 231Q532 230 544 263Z" fill={color.fur} stroke="none"/>
      <Path d="M-20 385Q74 332 154 349Q251 261 353 341Q434 313 522 369Q637 282 708 333Q803 251 940 342V489H-20Z" fill="#A9C9A4" strokeWidth="6"/>
      <Path d="M-20 431Q104 358 206 410Q304 345 410 415Q553 363 664 405Q807 321 940 399V514H-20Z" fill="#7FAE86" strokeWidth="7"/>
      <Path d="M-20 455Q212 427 444 451T940 438V740H-20Z" fill="#A9C9A4" strokeWidth="8"/>
      <Path d="M-20 491Q221 464 458 485T940 474V510Q681 538 444 513T-20 530Z" fill="#7FAE86" stroke="none"/>
      <Path d="M-20 559Q183 516 451 551T940 531V568Q700 620 445 585T-20 611Z" fill="#7FAE86" stroke="none"/>
      <Path d="M-20 665Q220 585 474 631T940 610V740H-20Z" fill="#7FAE86" stroke="none"/>
      <Path d="M-20 530Q201 488 446 515T940 507M-20 611Q189 549 445 585T940 568M-20 665Q220 585 474 631T940 610" fill="none" strokeWidth="6"/>
      <Path d="M384 455L147 728M487 458L515 728M567 455L895 728" fill="none" strokeWidth="6" strokeOpacity=".6"/>
      <Path d="M655 421V373H796V421Z" fill={color.fur} strokeWidth="6"/>
      <Path d="M630 378L667 339H783L822 378Z" fill={color.ginger} strokeWidth="8"/>
      <Path d="M667 339L700 378M638 388H815M679 398V421M760 398V421" fill="none" strokeWidth="6"/>
      <Rect x="705" y="387" width="30" height="34" rx="3" fill={color.pad} strokeWidth="5"/>
      <Path d="M164 449Q183 355 169 258L183 255Q204 350 184 451Z" fill={color.ginger} strokeWidth="7"/>
      <Path d="M176 264Q121 206 76 262Q125 251 161 277Q104 269 105 322Q133 286 178 279Q205 297 216 330Q232 289 195 271Q244 258 270 288Q257 226 193 254Q216 204 182 185Q188 224 176 264Z" fill="#7FAE86" strokeWidth="7"/>
      <Path d="M268 443Q259 397 277 328L288 330Q278 397 283 443Z" fill={color.ginger} strokeWidth="6"/>
      <Path d="M282 331Q251 287 212 324Q245 320 269 341Q228 342 235 375Q253 355 279 347Q310 355 320 377Q330 349 296 338Q327 323 352 343Q339 300 295 324Q304 297 283 283Q290 309 282 331Z" fill="#7FAE86" strokeWidth="6"/>
      <Path d="M843 458L838 180M804 207H878M815 231H868" fill="none" strokeWidth="10"/>
      <Path d="M574 450L570 274M548 291H594M555 307H587" fill="none" strokeWidth="7"/>
      <Path d="M-15 232Q284 359 548 291Q701 310 804 207Q877 229 940 203 M-15 254Q281 377 555 307Q704 326 815 231Q880 250 940 225" fill="none" strokeWidth="4"/>
      <Path d="M804 207V193M878 207V193M548 291V281M594 291V281" fill="none" strokeWidth="7"/>
      <Path d="M338 637L329 622M338 637L350 618M676 661L668 645M676 661L690 642M748 530L758 519M748 530L740 518" fill="none" strokeWidth="6"/>
    </Svg>
  );
}

export function CloudBank({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 1080 260" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M-15 101 Q18 50 84 72 C106 17 186 11 224 69 Q262 45 311 77 C350 5 438 2 482 68 Q525 38 573 77 C611 21 681 14 727 69 Q773 40 817 75 C855 9 949 5 982 68 Q1041 40 1095 87 V156 Q1050 206 981 180 C957 241 873 246 829 190 Q774 227 718 187 C671 249 579 246 542 187 Q490 224 441 187 C403 241 319 237 278 185 Q229 218 176 184 C137 235 48 224 27 178 Q3 180 -15 170Z" fill={color.fur} strokeWidth="9"/>
      <Path d="M-10 141Q51 178 98 143Q134 198 201 162 Q257 198 310 157Q371 211 430 161 Q490 199 548 156Q614 209 676 156 Q738 195 789 156Q851 203 910 153 Q980 196 1090 142" fill="none" stroke={color.pad} strokeWidth="13" strokeOpacity=".55"/>
      <Path d="M91 98Q125 69 155 88M363 85Q391 54 427 73M860 90Q892 62 926 81" fill="none" strokeWidth="5" strokeOpacity=".38"/>
    </Svg>
  );
}

export function Sun({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 240 240" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M120 9V30M120 210V231M9 120H30M210 120H231 M42 42L57 57M183 183L198 198M42 198L57 183M183 57L198 42" fill="none" strokeWidth="11"/>
      <Circle cx="120" cy="120" r="73" fill={color.eye} strokeWidth="10"/>
      <Path d="M68 106Q74 72 109 65" fill="none" stroke={color.fur} strokeWidth="10"/>
      <Path d="M151 166Q163 158 170 143" fill="none" stroke={color.ginger} strokeWidth="9"/>
    </Svg>
  );
}

export function Moon({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 240 240" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M155 20 C104 32 83 91 107 139 C128 181 178 192 218 160 C200 213 135 237 80 211 C28 187 9 130 31 80 C52 34 104 8 155 20Z" fill={color.eye} strokeWidth="10"/>
      <Path d="M48 111Q53 69 89 49" fill="none" stroke={color.fur} strokeWidth="9"/>
      <Ellipse cx="77" cy="160" rx="13" ry="10" fill={color.ginger} fillOpacity=".42" stroke="none"/>
      <Circle cx="103" cy="186" r="7" fill={color.ginger} fillOpacity=".42" stroke="none"/>
      <Path d="M184 44Q187 72 208 76Q187 80 184 106Q180 80 159 76Q180 72 184 44Z" fill={color.fur} strokeWidth="7"/>
    </Svg>
  );
}

export function Stars({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 1080 930" fill={color.fur}>
      <Path d="M87 28Q90 49 106 53Q90 56 87 78Q84 56 68 53Q84 49 87 28Z"/>
      <Path transform="translate(-142 -30)" d="M721 54Q724 76 741 79Q724 83 721 104Q718 83 701 79Q718 76 721 54Z"/>
      <Path d="M1027 359Q1030 382 1047 385Q1030 389 1027 411Q1024 389 1007 385Q1024 382 1027 359Z"/>
      <Path d="M43 701Q46 723 63 726Q46 730 43 752Q40 730 23 726Q40 723 43 701Z"/>
      <Path transform="translate(-370 0)" d="M407 818Q410 840 427 843Q410 847 407 869Q404 847 387 843Q404 840 407 818Z"/>
      <Circle cx="271" cy="18" r="5"/>
      <Circle cx="464" cy="12" r="7"/>
      <Circle cx="623" cy="24" r="4"/>
      <Circle cx="43" cy="218" r="6"/>
      <Circle cx="1026" cy="266" r="5"/>
      <Circle cx="37" cy="317" r="5"/>
      <Circle cx="47" cy="551" r="7"/>
      <Circle cx="1022" cy="570" r="6"/>
      <Circle cx="1014" cy="856" r="6"/>
      <Circle cx="1040" cy="802" r="5"/>
      <Circle cx="947" cy="902" r="7"/>
    </Svg>
  );
}

export function PetCloud({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 380 160" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M53 125 C-7 121 -6 54 48 51 Q67 11 117 35 C144 0 210 0 238 38 Q288 8 316 50 C375 44 393 116 332 130 Q299 145 261 129 Q219 158 178 134 Q125 154 99 128 Q75 137 53 125Z" fill={color.fur} strokeWidth="9"/>
      <Path d="M39 95Q61 116 98 101Q133 126 174 109Q216 135 257 108Q298 126 335 104" fill="none" stroke={color.pad} strokeWidth="11" strokeOpacity=".65"/>
      <Path d="M47 72Q55 59 73 61M281 61Q295 55 307 69" fill="none" strokeWidth="5"/>
    </Svg>
  );
}

export function Awning({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 1080 258" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Rect width="1080" height="233" fill={color.fur} stroke="none"/>
      <Path d="M0 0H90V233H0Z M180 0H270V233H180Z M360 0H450V233H360Z M540 0H630V233H540Z M720 0H810V233H720Z M900 0H990V233H900Z" fill={color.ginger} stroke="none"/>
      <Path d="M90 0V233M180 0V233M270 0V233M360 0V233M450 0V233 M540 0V233M630 0V233M720 0V233M810 0V233M900 0V233M990 0V233" fill="none" strokeWidth="5"/>
      <Path d="M0 195H1080V233H0Z" fill={color.soot} fillOpacity=".075" stroke="none"/>
      <Path d="M0 233H1080V253H0Z" fill={color.soot} fillOpacity=".18" stroke="none"/>
      <Path d="M0 195H1080" fill="none" strokeWidth="5"/>
      <Path d="M0 233H1080" fill="none" strokeWidth="10"/>
    </Svg>
  );
}

export function Table({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 1080 800" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Rect width="1080" height="800" fill={color.fur} stroke="none"/>
      <Rect width="1080" height="800" fill={color.eye} fillOpacity=".19" stroke="none"/>
      <Path d="M0 7H1080" fill="none" strokeWidth="12"/>
      <Path d="M0 30H1080" fill="none" stroke={color.ginger} strokeOpacity=".35" strokeWidth="7"/>
      <Ellipse cx="820" cy="287" rx="202" ry="77" fill={color.soot} fillOpacity=".10" stroke="none"/>
      <Path d="M616 244Q616 325 818 337Q1020 325 1020 244V263 Q1016 349 818 354Q620 349 616 263Z" fill={color.pad} strokeWidth="8"/>
      <Ellipse cx="818" cy="244" rx="202" ry="84" fill={color.fur} strokeWidth="10"/>
      <Ellipse cx="818" cy="244" rx="161" ry="57" fill={color.fur} strokeWidth="5"/>
      <Path d="M670 253Q693 282 761 286M922 281Q964 270 974 249" fill="none" stroke={color.ginger} strokeWidth="7"/>
      <Path d="M635 359L647 349L660 363L650 374Z" fill={color.ginger} strokeWidth="5"/>
      <Circle cx="689" cy="378" r="7" fill={color.ginger} strokeWidth="4"/>
      <Path d="M968 372L979 358L992 367L984 381Z" fill={color.ginger} strokeWidth="5"/>
      <Circle cx="1010" cy="341" r="5" fill={color.soot} stroke="none"/>
      <Path d="M0 762H1080V800H0Z" fill={color.ginger} stroke="none"/>
      <Path d="M0 762H1080" fill="none" strokeWidth="9"/>
      <Path d="M0 779H1080" fill="none" stroke={color.fur} strokeOpacity=".5" strokeWidth="5"/>
    </Svg>
  );
}

export function Drink({ width, height, name }: Size & { name: 'กาแฟ' | 'ชาไทย' | 'ชานมไข่มุก' }) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 320 430" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Ellipse cx="162" cy="400" rx="105" ry="20" fill={color.soot} fillOpacity=".13" stroke="none"/>
      <Path d="M35 111L61 366Q65 401 160 403Q255 401 259 366L285 111Z" fill={color.fur} strokeWidth="10"/>
      {name === 'กาแฟ' ? (
        <>
          <Path d="M48 146Q160 175 272 146L248 362Q241 389 160 391Q79 389 72 362Z" fill="#75442E" stroke="none"/>
          <Path d="M48 146Q160 175 272 146L263 219 Q239 238 210 216Q188 198 166 222 Q134 249 111 218Q82 195 56 224Z" fill="#C18A60" stroke="none"/>
        </>
      ) : name === 'ชาไทย' ? (
        <>
          <Path d="M48 146Q160 175 272 146L248 362Q241 389 160 391Q79 389 72 362Z" fill="#D96B25" stroke="none"/>
          <Path d="M48 146Q160 175 272 146L265 203 Q237 221 215 204Q189 185 167 214 Q144 247 120 215Q89 188 55 217Z" fill="#F6B66A" stroke="none"/>
          <Path d="M51 157Q83 173 108 170Q135 166 151 186 Q170 207 189 176Q213 157 269 157L267 181 Q221 177 213 195Q188 235 166 213 Q145 186 119 193Q89 202 53 181Z" fill="#FFE1A2" stroke="none"/>
        </>
      ) : (
        <>
          <Path d="M48 146Q160 175 272 146L248 362Q241 389 160 391Q79 389 72 362Z" fill="#D9AD7E" stroke="none"/>
          <Path d="M48 146Q160 175 272 146L266 190Q231 204 202 190 Q169 178 145 197Q105 215 54 195Z" fill="#F2D4A8" stroke="none"/>
        </>
      )}
      <Path d="M49 146Q160 175 271 146" fill="none" strokeWidth="6"/>
      {name === 'ชานมไข่มุก' && <>
        <Circle cx="92" cy="342" r="13" fill="#49302B" stroke="none"/>
        <Circle cx="119" cy="362" r="14" fill="#49302B" stroke="none"/>
        <Circle cx="152" cy="369" r="13" fill="#49302B" stroke="none"/>
        <Circle cx="184" cy="367" r="14" fill="#49302B" stroke="none"/>
        <Circle cx="216" cy="357" r="14" fill="#49302B" stroke="none"/>
        <Circle cx="230" cy="328" r="12" fill="#49302B" stroke="none"/>
        <Circle cx="88" cy="306" r="11" fill="#49302B" stroke="none"/>
        <Circle cx="203" cy="339" r="10" fill="#49302B" stroke="none"/>
      </>}
      <Path d="M35 111L61 366Q65 401 160 403Q255 401 259 366L285 111" fill="none" strokeWidth="10"/>
      {name === 'กาแฟ' ? (
        <>
          <Ellipse cx="160" cy="111" rx="125" ry="36" fill="#E6C19A" strokeWidth="9"/>
          <Ellipse cx="160" cy="111" rx="105" ry="23" fill="#75442E" stroke="none"/>
        </>
      ) : name === 'ชาไทย' ? (
        <>
          <Ellipse cx="160" cy="111" rx="125" ry="36" fill="#FFE1A2" strokeWidth="9"/>
          <Ellipse cx="160" cy="111" rx="105" ry="23" fill="#D96B25" stroke="none"/>
        </>
      ) : (
        <>
          <Ellipse cx="160" cy="111" rx="125" ry="36" fill="#F2D4A8" strokeWidth="9"/>
          <Ellipse cx="160" cy="111" rx="105" ry="23" fill="#C18A60" stroke="none"/>
        </>
      )}
      <Path d="M72 106L99 91L126 105L105 122Z M147 111L172 93L205 108L182 128Z M207 104L231 97L250 111L222 122Z" fill={color.fur} fillOpacity=".53" strokeWidth="4"/>
      <Path d="M180 103L218 13Q221 6 230 10L242 15Q249 19 245 28L207 111Z" fill={color.ginger} strokeWidth="8"/>
      <Path d="M217 27L239 36" fill="none" strokeWidth="5"/>
      <Path d="M21 111Q22 93 42 92Q160 48 278 92Q298 95 299 111V126 Q298 142 277 146Q160 179 43 146Q22 142 21 126Z" fill={color.fur} fillOpacity=".23" strokeWidth="8"/>
      <Path d="M24 119Q160 168 296 119" fill="none" strokeWidth="6"/>
      <Path d="M73 174L84 261" fill="none" stroke={color.fur} strokeWidth="11" strokeOpacity=".72"/>
      <Circle cx="160" cy="283" r="63" fill={color.fur} strokeWidth="8"/>
      <Ellipse cx="124" cy="268" rx="10" ry="14" transform="rotate(-25 124 268)" fill={color.ginger} strokeWidth="5"/>
      <Ellipse cx="148" cy="251" rx="10" ry="15" fill={color.ginger} strokeWidth="5"/>
      <Ellipse cx="174" cy="251" rx="10" ry="15" fill={color.ginger} strokeWidth="5"/>
      <Ellipse cx="197" cy="268" rx="10" ry="14" transform="rotate(25 197 268)" fill={color.ginger} strokeWidth="5"/>
      <Path d="M129 306Q121 291 143 280Q160 263 177 280 Q199 291 191 306Q184 318 168 311Q160 307 152 311Q136 318 129 306Z" fill={color.ginger} strokeWidth="6"/>
      {name === 'กาแฟ' ? (
        <Path d="M105 370Q159 383 215 370" fill="none" stroke={color.fur} strokeWidth="6" strokeOpacity=".55"/>
      ) : name === 'ชาไทย' ? (
        <Path d="M105 370Q159 383 215 370" fill="none" stroke={color.fur} strokeWidth="6" strokeOpacity=".55"/>
      ) : (
        <Path d="M105 380Q159 390 215 380" fill="none" stroke={color.fur} strokeWidth="5" strokeOpacity=".55"/>
      )}
    </Svg>
  );
}

export function CafeWall({ width, height }: Size) {
  return (
    <Svg width={width} height={height} preserveAspectRatio="none" viewBox="0 0 1080 1050" stroke={color.soot} strokeLinecap="round" strokeLinejoin="round">
      <Rect width="1080" height="1050" fill={color.fur} stroke="none"/>
      <Rect width="1080" height="1050" fill={color.pad} fillOpacity=".24" stroke="none"/>
      <Path d="M0 810H1080V1050H0Z" fill={color.ginger} fillOpacity=".14" stroke="none"/>
      <Path d="M0 810H1080M0 832H1080" fill="none" strokeWidth="7"/>
      <Path d="M259 0V175" fill="none" strokeWidth="10"/>
      <Rect x="222" y="157" width="74" height="60" rx="18" fill={color.ginger} strokeWidth="9"/>
      <Circle cx="259" cy="318" r="52" fill={color.eye} strokeWidth="9"/>
      <Path d="M123 295Q147 203 259 194Q371 203 395 295Z" fill={color.ginger} strokeWidth="11"/>
      <Path d="M162 267Q185 227 232 221" fill="none" stroke={color.fur} strokeWidth="9"/>
      <Rect x="111" y="286" width="296" height="32" rx="16" fill={color.pad} strokeWidth="9"/>
      <Path d="M174 360L157 383M259 389V414M344 360L361 383" fill="none" strokeWidth="8"/>
      <Rect x="510" y="117" width="488" height="557" rx="42" fill={color.ginger} strokeWidth="11"/>
      <Rect x="536" y="143" width="436" height="505" rx="23" fill={color.fur} strokeWidth="8"/>
      <Path d="M543 173Q543 150 566 150H942Q965 150 965 173V640H543Z" fill={color.eye} fillOpacity=".17" stroke="none"/>
      <Path d="M752 145V645M538 360H970" fill="none" strokeWidth="10"/>
      <Path d="M584 270L651 201M597 302L679 220M807 310L903 213" fill="none" stroke={color.fur} strokeWidth="17"/>
      <Path d="M497 650H1012L1025 679H484Z" fill={color.fur} strokeWidth="9"/>
      <Rect x="484" y="678" width="541" height="30" rx="9" fill={color.ginger} strokeWidth="9"/>
      <Path d="M665 564Q666 494 620 448M672 555Q691 486 745 465M671 551V412" fill="none" strokeWidth="8"/>
      <Path d="M667 526Q574 520 580 443Q651 444 667 526Z" fill={color.ginger} strokeWidth="8"/>
      <Path d="M681 520Q690 443 768 440Q762 512 681 520Z" fill={color.pad} strokeWidth="8"/>
      <Path d="M671 468Q624 407 675 369Q716 421 671 468Z" fill={color.ginger} strokeWidth="8"/>
      <Path d="M616 560L633 635Q638 650 672 650Q706 650 711 635L728 560Z" fill={color.pad} strokeWidth="9"/>
      <Rect x="605" y="541" width="134" height="33" rx="12" fill={color.ginger} strokeWidth="8"/>
      <Path d="M647 596Q644 614 656 623" fill="none" stroke={color.fur} strokeWidth="7"/>
    </Svg>
  );
}

export type Scene = ComponentProps<Template['Card']>;

export const box = (u: number, x: number, y: number, w: number, h: number) =>
  ({ position: 'absolute', left: x * u, top: y * u, width: w * u, height: h * u } as const);

type Slot = { u: number; x: number; y: number; w: number; h: number; ink?: string; left?: boolean };

// สระซ้อนไม่กินที่ แต่ตัวเลขและช่องว่างกว้างไม่เท่าพยัญชนะ
const ruler = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');

function em(text: string, bold?: boolean) {
  if (!ruler) return letters(text) * 0.72;
  ruler.font = '100px ' + (bold ? font.textBold : font.textMed);
  return ruler.measureText(text).width / 100;
}

export function lines(text: string, width: number, bold = false) {
  if (!text) return [];
  if (em(text, bold) * 32 <= width - 12) return [text];
  // ตัดที่ขอบคำก่อน เพื่อไม่ให้สระนำค้างท้ายบรรทัด
  const parts = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(text), part => part.index)
    : [];
  const middle = text.length / 2;
  const fits = (i: number) => Math.max(em(text.slice(0, i), bold), em(text.slice(i), bold)) * 32 <= width - 12;
  const cut = parts.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle)).find(fits);
  if (cut) return [text.slice(0, cut).trim(), text.slice(cut).trim()];
  const chars = text.match(/[เแโใไ]?.[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]*/gu) ?? [];
  const mid = Math.ceil(chars.length / 2);
  return [chars.slice(0, mid).join(''), chars.slice(mid).join('')];
}

export function Caption({ left, u, x, y, w, h, ink = color.soot, children, bold }: Slot & { children: string; bold?: boolean }) {
  if (!children) return null;
  const size = Math.max(32, Math.min(h * 0.68, (w - 12) / em(children, bold)));
  return (
    <Text {...motion('fade')} allowFontScaling={false} style={{ ...box(u, x, y, w, h), color: ink, textAlign: left ? 'left' : 'center',
      fontFamily: bold ? font.textBold : font.textMed, fontSize: size * u, lineHeight: h * u }}>{children}</Text>
  );
}

export function Result({ u, x, y, w, h, ink = color.soot, left, run }: Slot & { run: Run }) {
  const km = formatKm(run.distance);
  const size = Math.min(h, w / (km.length === 4 ? 2.45 : 2.95) * squeeze(km)) * u;
  return (
    <View {...motion('fade')} style={{ ...box(u, x, y, w, h), flexDirection: 'row', alignItems: 'center', justifyContent: left ? 'flex-start' : 'center' }}>
      <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.num, color: ink, fontSize: size, lineHeight: h * u }}>{km}</Text>
      <Text allowFontScaling={false} style={{ fontFamily: font.textBold, color: ink, fontSize: Math.max(32 * u, size * 0.28), marginLeft: 12 * u, marginTop: size * 0.4 }}>กม.</Text>
    </View>
  );
}

export function Stats({ u, x, y, w, h, ink = color.soot, left, run }: Slot & { run: Run }) {
  const values = [formatTime(run.activeMs), formatPace(pace(run.distance, run.activeMs))];
  const size = Math.min(h * 0.84, w / 10) * u;
  return (
    <View {...motion('fade')} style={{ ...box(u, x, y, w, h), flexDirection: 'row', justifyContent: left ? 'flex-start' : 'space-evenly', gap: left ? 30 * u : 0, alignItems: 'center' }}>
      {values.map((value, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 * u }}>
          <Text allowFontScaling={false} style={{ color: ink, fontFamily: font.textMed, fontSize: Math.max(32 * u, size * 0.53) }}>{i ? 'เพซ' : 'เวลา'}</Text>
          <Text allowFontScaling={false} style={{ color: ink, fontFamily: font.num, fontSize: Math.max(32 * u, size * squeeze(value)), lineHeight: h * u }}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

export function Details({ title, place, when, ...slot }: Slot & { title: string; place: string; when: string }) {
  const words = [title, place, when].flatMap((text, i) =>
    lines(text, slot.w, i === 0).map(word => ({ word, bold: i === 0 })));
  return words.map(({ word, bold }, i) => (
    <Caption key={i} {...slot} y={slot.y + i * slot.h} bold={bold}>{word}</Caption>
  ));
}

export function Friend({ u, x, y }: Pick<Slot, 'u' | 'x' | 'y'>) {
  return (
    <View {...motion('pop')} style={box(u, x, y, 240, 240)}>
      <Picture source={pet.face!} style={{ width: 240 * u, height: 240 * u }} />
    </View>
  );
}
