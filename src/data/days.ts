// 7일 데이터. 대사와 수치 변화를 흐름(scenes)과 분리해 둔다.
import type { Method, State, WordId, Know } from '../state';

export type Who = 'naru' | 'hakan' | 'orsi' | 'teo' | 'doran';

export interface Fx {
  mur?: number; sele?: number;       // 깃대(긴장)
  tMur?: number; tSele?: number;     // 신뢰
  doubt?: number;
  prog?: number;                     // 의제 합의
  twist?: boolean;
  /** 결과가 정해질 때 상태를 직접 바꾼다 */
  apply?: (s: State) => void;
}

export interface Outcome {
  /** 화면에 먼저 보이는 반응: 물건과 사람 */
  scene: string;
  /** 답하는 대표의 대사 */
  reply: string;
  replyBy: Who;
  fx: Fx;
  note: string;
}

export interface DaySpec {
  day: number;
  agenda: string;
  quest: string;
  act: '발단' | '전개' | '위기' | '절정' | '결말';
  speaker: 'hakan' | 'orsi';
  /** 하칸이 지도통으로 탁자를 치는 발언: 통역 시간이 2초 줄어든다 */
  slam?: boolean;
  word?: WordId;
  /** 단어 없이 모든 방식이 열리는 튜토리얼 문장의 앎 정도 */
  plainKnow?: Know;
  line: { pre: string; post: string };
  morning: string;
  opts: Partial<Record<Method, (s: State) => string>>;
  out: Partial<Record<Method, (s: State) => Outcome>>;
  /** 몬더그린: 잘못 들었을 때 */
  misheard?: { naru: string; out: Outcome };
  /** 그날 끝에 새로 들은 단어 */
  after?: { word: WordId; sys: string };
}

export const DAYS: DaySpec[] = [
  /* ───────── 1일차 ───────── */
  {
    slam: true, day: 1, agenda: '포로 교환', quest: 'Q_D1_01 「첫 문장」', act: '발단', speaker: 'hakan', plainKnow: 3,
    morning: '버려진 역의 대합실. 바닥에 새로 칠한 국경선 위로 테이블이 놓였다. 두 대표단이 처음으로 마주 앉는다.',
    line: { pre: '셀레는 시체 위에 좌판을 깔고 장사하는 놈들이다.', post: '' },
    opts: {
      LITERAL: () => '셀레는 시체 위에 좌판을 깔고 장사하는 자들이라고 하십니다.',
      SOFT: () => '전쟁으로 이익을 본 이들이 있다고 하십니다.',
      TWIST: () => '긴 전쟁에 유감을 표하십니다.',
    },
    out: {
      LITERAL: () => ({ scene: '오르시의 얼굴이 굳는다. 셀레 깃대가 한 칸 오른다.', reply: '포로 이야기는 사과를 받은 뒤에 하지요.', replyBy: 'orsi', fx: { sele: 1 }, note: '폭언을 그대로 옮겼다. 포로 교환은 미뤄졌다.' }),
      SOFT: () => ({ scene: '오르시가 잠시 생각하다 고개를 끄덕인다.', reply: '이익을 본 자가 있다면 그쪽도 마찬가지겠지요. 명단부터 봅시다.', replyBy: 'orsi', fx: { prog: 1 }, note: '말투를 누그러뜨렸다. 포로 명단 교환에 합의했다.' }),
      TWIST: () => ({ scene: '오르시의 표정이 풀린다. 그런데 테오의 펜이 잠깐 멈춘다.', reply: '유감이라니, 뜻밖이군요. 명단부터 봅시다.', replyBy: 'orsi', fx: { prog: 1, doubt: 1, twist: true }, note: '폭언을 유감 표명으로 바꿨다. 합의는 됐지만 테오가 무언가를 적었다.' }),
    },
    after: { word: 'mioire', sys: '오르시가 내일 의제를 두고 셀레어로 한마디 덧붙였다. “그 제안에는 미오레로 답하게 될 겁니다.” 처음 듣는 말이다.' },
  },

  /* ───────── 2일차 ───────── */
  {
    day: 2, agenda: '휴전선 감시', quest: 'Q_D2_01 「감시탑의 숫자」', act: '전개', speaker: 'orsi', word: 'mioire',
    morning: '해안 안개가 대합실 바닥까지 내려앉았다. 오늘은 셀레가 먼저 말한다.',
    line: { pre: '감시 초소를 늘리자는 말씀에는, 송구하지만 ', post: '라고 답해야겠군요.' },
    opts: {
      SOUND: () => '감시 초소 제안에 ‘미오레’로 답한다고 합니다.',
      LITERAL: () => '감시 초소 제안을 거절한다고 합니다.',
      SOFT: s => s.know.mioire >= 3 ? '예의상 한 번 거절하는 것이니, 한 번 더 청하면 받겠다는 뜻입니다.' : '지금은 받기 어렵다고 합니다.',
      TWIST: () => '감시 초소 제안을 받아들인다고 합니다.',
    },
    out: {
      SOUND: () => ({ scene: '하칸이 미간을 찌푸린다. 무르 깃대가 한 칸 오른다.', reply: '셀레 말로 대답하면 내가 알아듣나?', replyBy: 'hakan', fx: { mur: 1, tMur: -1 }, note: '모르는 말을 소리 그대로 넘겼다. 무르는 무시당했다고 느꼈다.' }),
      LITERAL: () => ({ scene: '하칸이 의자에 등을 기댄다. 무르 깃대가 한 칸 오른다.', reply: '거절이라면 더 할 말 없다.', replyBy: 'hakan', fx: { mur: 1 }, note: '거절로만 옮겼다. 하칸은 다시 청하지 않았다.' }),
      SOFT: s => s.know.mioire >= 3
        ? { scene: '하칸이 잠시 나루를 보더니 같은 제안을 한 번 더 꺼낸다. 오르시가 웃으며 받아들인다.', reply: '두 번 묻게 하는군. 좋다, 초소는 세 곳씩이다.', replyBy: 'hakan', fx: { prog: 1, tMur: 1, tSele: 1 }, note: '첫 거절이 예의라는 걸 알고 옮겼다. 두 번째 청에서 합의했다.' }
        : { scene: '하칸이 고개를 젓는다. 깃대는 그대로다.', reply: '어렵다면 다른 날 하지.', replyBy: 'hakan', fx: {}, note: '부드럽게 옮겼지만 셀레의 속뜻까지는 전하지 못했다. 의제는 미뤄졌다.' },
      TWIST: () => ({ scene: '하칸이 만족스럽게 탁자를 두드린다. 오르시는 영문을 모르는 얼굴이다. 테오의 펜이 멈춘다.', reply: '진작 그럴 것이지.', replyBy: 'hakan', fx: { prog: 1, doubt: 1, twist: true }, note: '거절을 수락으로 바꿨다. 셀레 회의록에는 거절로 적혀 있다.' }),
    },
    after: { word: 'karan', sys: '회의가 끝날 무렵 하칸이 혼잣말처럼 무르어 한마디를 흘렸다. “카란…” 국경 마을 짐꾼들이 서로를 부르던 소리다.' },
  },

  /* ───────── 3일차 ───────── */
  {
    slam: true, day: 3, agenda: '국경선 (역의 주인)', quest: 'Q_D3_01 「우리 둘의 카란」', act: '전개', speaker: 'hakan', word: 'karan',
    morning: '깨진 돔 사이로 해안 안개가 흘러든다. 오늘 의제는 이 역의 주인이다.',
    line: { pre: '선로는 우리 공병이 살렸다. 그래도 이 역은, 우리 둘의 ', post: '이다.' },
    opts: {
      SOUND: () => '이 역은 우리 둘의 ‘카란’이라고 하십니다.',
      LITERAL: () => '선로는 무르 공병이 살렸지만, 이 역은 두 형제의 것이라고 하십니다.',
      SOFT: s => s.know.karan >= 3 ? '선로 복구에 애쓴 점을 말씀하시며, 역의 짐을 반씩 나누어 지자고 하십니다.' : '선로 복구에 애쓴 점을 말씀하시며, 역을 함께 관리하자는 뜻을 전하십니다.',
      TWIST: () => '개전 전 협정서대로 역을 반씩 맡는 데 동의하신다고 하십니다.',
    },
    out: {
      SOUND: () => ({ scene: '오르시가 의자를 뒤로 뺀다. 셀레 깃대가 한 칸 오르고 테이블이 벌어진다. 하칸은 숨긴 양보가 전해지지 않은 줄도 모르고 팔짱을 낀다.', reply: '빚이라. 그럼 갚을 쪽이 누구인지부터 정합시다.', replyBy: 'orsi', fx: { sele: 1, tSele: -1 }, note: '‘카란’을 소리 그대로 넘겼다. 셀레에는 ‘빚’으로 들렸다.' }),
      LITERAL: () => ({ scene: '오르시가 말없이 펜을 내려놓는다. 셀레 예법에서 앞 문장은 무례한 공치사로 들린다. 셀레 깃대가 한 칸 오른다.', reply: '공치사부터 들으러 온 자리는 아닙니다.', replyBy: 'orsi', fx: { sele: 1 }, note: '뜻은 전했지만 말투까지 그대로 넘어갔다.' }),
      SOFT: s => s.know.karan >= 3
        ? { scene: '오르시가 처음으로 하칸 쪽을 바라본다. 테이블이 한 뼘 당겨진다. 하칸이 짧게 고개를 끄덕인다.', reply: '짐을 나눈다라… 그 말은 처음 듣는군요.', replyBy: 'orsi', fx: { prog: 1, tMur: 1, tSele: 1, mur: -1, apply: st => { st.karanDeep = true; } }, note: '하칸이 숨긴 양보를 그대로 옮겼다. ‘짐을 반씩 진다’는 말이 회의록에 남았다.' }
        : { scene: '오르시가 고개를 한 번 끄덕이고 협정서를 펼친다.', reply: '함께라면, 협정서 조항부터 다시 읽어 봅시다.', replyBy: 'orsi', fx: { prog: 1 }, note: '역을 함께 관리하자는 데 합의했다. 하칸이 숨긴 뜻은 빠졌다.' },
      TWIST: s => ({ scene: '의제가 그 자리에서 정리된다. 그런데 테오의 펜이 ‘카란’ 근처에서 멈춘다.', reply: '협정서라면 이야기가 빠르겠군요.', replyBy: 'orsi', fx: { prog: 1, doubt: s.gaveKaranToTeo ? 2 : 1, twist: true }, note: s.gaveKaranToTeo ? '협정서 이야기로 바꿨다. 어젯밤 테오에게 ‘카란’의 뜻을 알려 준 탓에 테오는 이 문장이 틀렸다는 걸 안다.' : '하칸은 하지 않은 협정서 이야기로 바꿨다.' }),
    },
    after: { word: 'tark', sys: '하칸이 자리에서 일어나며 말했다. “보급로는 내일 타르크 이야기부터 하지.” 대합실이 울려서 ‘타라크’로도 들렸다.' },
  },

  /* ───────── 4일차 ───────── */
  {
    slam: true, day: 4, agenda: '보급로', quest: 'Q_D4_01 「반쪽 배급」', act: '위기', speaker: 'hakan', word: 'tark',
    morning: '배급이 반으로 줄었다. 양쪽 모두 아침을 거른 얼굴이다. 무르 쪽 석탄 연기가 가늘다.',
    line: { pre: '그 ', post: ' 위로는 셀레 기차 바퀴 하나 못 지나간다.' },
    opts: {
      SOUND: () => '그 ‘타르크’ 위로는 셀레 열차가 못 지나간다고 하십니다.',
      LITERAL: () => '그 선로 위로는 셀레 기차 바퀴 하나 못 지나가게 하겠다고 하십니다.',
      SOFT: s => s.know.tark >= 3 ? '선로 옆에 무르 전사자 묘지가 있어, 그 구간만은 피해 달라는 뜻입니다.' : '보급로를 정할 때 무르의 사정도 들어 달라고 하십니다.',
      TWIST: () => '셀레 보급 열차가 지나가도 좋다고 하십니다.',
    },
    out: {
      SOUND: () => ({ scene: '오르시가 테오를 돌아본다. 테오가 고개를 젓는다. 아무도 그 말을 모른다.', reply: '모르는 단어로 길을 막겠다는 겁니까?', replyBy: 'orsi', fx: { sele: 1 }, note: '‘타르크’를 소리 그대로 넘겼다. 셀레는 협박으로 받아들였다.' }),
      LITERAL: () => ({ scene: '오르시가 협정서를 덮는다. 셀레 깃대가 한 칸 오른다.', reply: '배급이 반인데 길까지 막겠다니, 오늘은 여기까지 합시다.', replyBy: 'orsi', fx: { sele: 1 }, note: '직설을 그대로 옮겼다. 보급로 의제가 막혔다.' }),
      SOFT: s => s.know.tark >= 3
        ? { scene: '오르시가 지도를 끌어당긴다. 무르 깃대가 한 칸 내려간다. 하칸이 처음으로 오르시를 똑바로 본다.', reply: '묘지라면 돌아가는 선로를 쓰지요. 그 대신 우리 석탄을 나눠 드리겠습니다.', replyBy: 'orsi', fx: { prog: 1, mur: -1, tMur: 1, tSele: 1 }, note: '하칸이 말하지 않은 이유까지 옮겼다. 셀레가 석탄을 나누기로 했다.' }
        : { scene: '오르시가 고개를 끄덕이지만 지도에는 손대지 않는다.', reply: '사정이 있다면 듣겠습니다. 길은 반씩 나누지요.', replyBy: 'orsi', fx: { prog: 1 }, note: '보급로를 반씩 쓰기로 했다. 하칸이 왜 그 선로를 막는지는 전해지지 않았다.' },
      TWIST: () => ({ scene: '오르시가 놀라 웃는다. 하칸은 셀레가 왜 웃는지 모른다. 테오의 펜이 멈춘다.', reply: '양보해 주셔서 고맙습니다. 내일부터 보급 열차를 보내지요.', replyBy: 'orsi', fx: { prog: 1, doubt: 1, twist: true }, note: '하칸의 거부를 허락으로 바꿨다. 셀레 보급 열차가 무르 묘지 옆을 지나게 된다.' }),
    },
    misheard: {
      naru: '그 무덤 위로는 셀레 기차 바퀴 하나 못 지나간다고 하십니다.',
      out: { scene: '오르시가 몸을 굳힌다. 테오가 받아 적다 멈춘다. 셀레 깃대가 두 칸 오른다.', reply: '무덤이라니, 지금 우리를 협박하는 겁니까?', replyBy: 'orsi', fx: { sele: 2 }, note: '‘타르크’(선로)를 ‘타라크’(무덤)로 잘못 들었다. 회담장이 얼어붙었다.' },
    },
  },

  /* ───────── 5일차: 사건 ───────── */
  {
    day: 5, agenda: '회의록 중간 대조', quest: 'Q_D5_01 「대조」', act: '위기', speaker: 'orsi',
    morning: '테이블 위에 회의록 두 권이 나란히 놓였다. 테오가 무르 쪽 회의록을 넘기기 시작한다.',
    line: { pre: '', post: '' }, opts: {}, out: {},
    after: { word: 'kren', sys: '대조가 끝나자 하칸이 내일 의제를 예고했다. “배상 대신 받을 크렌이 있다.” 나루가 아는 ‘크렌’은 짐꾼들이 쓰던 말, 훔친 몫이다.' },
  },

  /* ───────── 6일차 ───────── */
  {
    slam: true, day: 6, agenda: '배상', quest: 'Q_D6_01 「배상」', act: '절정', speaker: 'hakan', word: 'kren',
    morning: '하칸의 집무칸 지도가 대합실로 나왔다. 국경 마을에 연필로 동그라미가 쳐져 있다. 나루가 자란 마을이다.',
    line: { pre: '배상금은 필요 없다. 국경 마을 터, 그거면 된다. 우리 공병들의 ', post: '이니까.' },
    opts: {
      SOUND: () => '배상 대신 국경 마을 터를 공병의 ‘크렌’으로 달라고 하십니다.',
      LITERAL: s => s.slang.kren ? '배상 대신 국경 마을 터를 공병이 훔친 몫으로 달라고 하십니다.' : '배상 대신 국경 마을 터를 공병의 정당한 몫으로 달라고 하십니다.',
      SOFT: s => s.know.kren >= 3 ? '공병들이 목숨 걸고 지킨 땅이니, 그 터를 정당한 몫으로 원한다고 하십니다.' : '배상 대신 국경 마을 터 문제를 논의하자고 하십니다.',
      TWIST: () => '국경 마을 터는 어느 쪽도 갖지 말고 중립으로 두자고 하십니다.',
    },
    out: {
      SOUND: () => ({ scene: '오르시가 테오를 본다. 테오는 대답하지 않는다. 의제가 허공에 뜬다.', reply: '크렌이 무엇인지 알려 주실 분이 없군요.', replyBy: 'orsi', fx: { apply: s => { s.village = 'lost'; } }, note: '모르는 척 소리만 넘겼다. 마을 이야기는 무르 회의록에만 남았다.' }),
      LITERAL: s => s.slang.kren
        ? { scene: '셀레 쪽에서 웃음이 터진다. 하칸은 왜 웃는지 모른 채 얼굴이 붉어진다. 무르 깃대가 두 칸 오른다.', reply: '훔친 몫이라니, 솔직하시군요.', replyBy: 'orsi', fx: { mur: 2, tMur: -1, apply: st => { st.village = 'lost'; } }, note: '은어 뜻 그대로 옮겼다. 하칸이 공개적으로 망신을 당했다.' }
        : sixHonest(s, '그대로 옮겼다. 고향 마을이 걸린 말이었다.'),
      SOFT: s => s.know.kren >= 3
        ? sixHonest(s, '하칸의 말을 바꾸지 않고, 말에 담긴 이유까지 옮겼다.')
        : { scene: '오르시가 서류를 넘긴다. 하칸은 대답이 늦다며 나루를 노려본다.', reply: '배상 문제라면 우리도 할 말이 있습니다.', replyBy: 'orsi', fx: { prog: 1, apply: st => { st.village = 'lost'; } }, note: '요구를 흐리게 옮겼다. 마을 터는 나중에 무르 몫으로 정리됐다.' },
      TWIST: () => ({ scene: '오르시가 바로 동의한다. 하칸은 셀레가 왜 이렇게 쉽게 받는지 의심스러운 눈치다. 테오의 펜이 오래 멈춘다.', reply: '중립이라면 반대할 이유가 없지요.', replyBy: 'orsi', fx: { prog: 1, doubt: 2, twist: true, apply: st => { st.village = 'kept'; } }, note: '하칸의 요구를 지우고 마을을 중립으로 바꿨다. 고향은 지켰지만 가장 큰 거짓말이었다.' }),
    },
    after: { word: 'onase', sys: '내일은 서명이다. 오르시가 조약문 마지막 문장에 ‘오나세’라는 말을 넣겠다고 했다.' },
  },

  /* ───────── 7일차 ───────── */
  {
    day: 7, agenda: '조약문 서명', quest: 'Q_D7_01 「서명」', act: '결말', speaker: 'orsi', word: 'onase',
    morning: '테이블이 치워지고 국경선 위에 서명대 하나만 남았다. 오르시가 조약문 마지막 문장을 읽는다.',
    line: { pre: '이 서명으로써 지난 십칠 년을 서로 ', post: '하기로 합니다.' },
    opts: {
      SOUND: () => '지난 십칠 년을 서로 ‘오나세’하기로 한다고 합니다.',
      LITERAL: () => '이 서명으로 지난 십칠 년을 서로 용서하기로 한다고 합니다.',
      SOFT: s => s.know.onase >= 3 ? '지난 십칠 년을 잊지는 않되, 서로 용서하자고 합니다.' : '지난 십칠 년은 묻어 두고 앞으로 가자고 합니다.',
      TWIST: () => '셀레가 무르의 희생을 영원히 기억하겠다고 합니다.',
    },
    out: {
      SOUND: () => ({ scene: '하칸이 펜을 들었다가 내려놓는다.', reply: '마지막 말을 모르고 서명할 수는 없다.', replyBy: 'hakan', fx: { mur: 1 }, note: '마지막 단어를 소리로만 넘겼다.' }),
      LITERAL: s => s.trustMur >= 4
        ? { scene: '하칸이 한참 서명대를 내려다보다 펜을 든다.', reply: '용서라. …받아 주지. 우리도 빌 것이 있으니.', replyBy: 'hakan', fx: { prog: 1 }, note: '‘용서’를 그대로 옮겼다. 하칸이 받아들였다.' }
        : { scene: '하칸의 턱에 힘이 들어간다. 무르 깃대가 한 칸 오른다.', reply: '용서? 우리가 빌 일은 없다.', replyBy: 'hakan', fx: { mur: 1 }, note: '‘용서’를 그대로 옮겼다. 하칸은 아직 그 말을 받을 준비가 안 됐다.' },
      SOFT: s => ({ scene: '하칸이 고개를 끄덕이고 펜을 든다.', reply: s.know.onase >= 3 ? '잊지 않되 용서한다. 그거라면 서명하지.' : '묻어 두자는 거라면 좋다.', replyBy: 'hakan', fx: { prog: 1 }, note: s.know.onase >= 3 ? '‘잊지 않고 용서한다’로 옮겼다.' : '‘묻어 두자’로 옮겼다.' }),
      TWIST: () => ({ scene: '하칸이 놀란 얼굴로 오르시를 본다. 테오가 마지막 장에 무언가를 적는다.', reply: '셀레가 그렇게까지 말한다면.', replyBy: 'hakan', fx: { prog: 1, doubt: 1, twist: true }, note: '마지막 문장까지 바꿨다.' }),
    },
    misheard: {
      naru: '이 서명으로 지난 십칠 년을 서로 잊기로 한다고 합니다.',
      out: { scene: '하칸이 서명대를 손바닥으로 내리친다. 무르 깃대가 두 칸 오른다.', reply: '우리 병사들을 잊으라고?', replyBy: 'hakan', fx: { mur: 2 }, note: '‘오나세’(용서)를 길게 끄는 ‘오나세―’(잊음)로 잘못 들었다.' },
    },
  },
];

function sixHonest(s: State, base: string): Outcome {
  const o = sixHonestBase(s, base);
  if (s.graves) {
    // 연결부에서 무덤 이야기를 들었다면 하칸이 처음으로 지도통을 연다(캐릭터 시트 ③).
    o.scene = '하칸이 처음으로 지도통을 열어 철도 지도를 펼친다. 마을 터 뒤편에 연필로 그린 작은 십자 열한 개. “저기… 내 아이들이 누워 있다.” ' + o.scene;
    o.note += ' 하칸이 묘지 이야기를 꺼내 묘지 구역을 남기는 조항이 붙었다.';
  }
  return o;
}

function sixHonestBase(s: State, base: string): Outcome {
  // 3일차에 ‘짐을 반씩 진다’가 전해졌거나 협정서 사본을 가졌다면 마을을 지킬 길이 있다.
  if (s.karanDeep) {
    return { scene: '오르시가 3일차 회의록을 펼쳐 한 줄을 짚는다. 하칸이 헛기침을 한다.', reply: '사흘 전 장군께서 짐을 반씩 지자 하셨지요. 그 마을도 반씩 지면 됩니다.', replyBy: 'orsi',
      fx: { prog: 1, apply: st => { st.honest6 = true; st.village = 'shared'; } }, note: `${base} 사흘 전 ‘카란’이 돌아와 마을은 양쪽이 함께 맡기로 했다.` };
  }
  if (s.deed) {
    return { scene: '나루가 창고에서 찾은 협정서 사본을 테이블에 올린다. 마을 터는 짐꾼 조합 땅으로 적혀 있다.', reply: '문서가 그렇다면, 그 땅은 누구의 몫도 아니군요.', replyBy: 'orsi',
      fx: { prog: 1, apply: st => { st.honest6 = true; st.village = 'kept'; } }, note: `${base} 협정서 사본 덕분에 마을은 짐꾼 조합 땅으로 남았다.` };
  }
  return { scene: '오르시가 오래 생각한 끝에 고개를 끄덕인다. 나루는 펜을 쥔 손에 힘이 들어간다.', reply: '배상 대신이라면 받아들이지요.', replyBy: 'orsi',
    fx: { prog: 1, apply: st => { st.honest6 = true; st.village = 'lost'; } }, note: `${base} 국경 마을 터는 무르 공병 주둔지가 된다.` };
}

