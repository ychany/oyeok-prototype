// 게임 상태. 기획서의 플래그 이름과 수치 규칙을 따른다.

/** 단어를 아는 정도. 0 모름, 1 소리, 2 뜻, 3 함의 */
export type Know = 0 | 1 | 2 | 3;

export type Place = 'depot' | 'mur' | 'sele';

/** 통역 방식. 기획서의 F_D?_* 값과 같다. */
export type Method = 'SOUND' | 'LITERAL' | 'SOFT' | 'TWIST';

export type WordId = 'mioire' | 'karan' | 'tark' | 'kren' | 'onase';

export type Village = 'unknown' | 'lost' | 'shared' | 'kept';

export interface DayLog {
  day: number;
  method?: Method | 'MISHEARD' | 'EVENT';
  deep?: boolean;
  timedOut?: boolean;
  note: string;
}

export interface State {
  day: number;
  know: Record<WordId, Know>;
  /** 은어 뜻으로 잘못 알고 있는 단어 */
  slang: Partial<Record<WordId, boolean>>;
  /** 몬더그린을 미리 확인해 둔 단어 */
  heardRight: Partial<Record<WordId, boolean>>;
  /** 상대 언어에서의 위험(동음이의어)을 알고 있는 단어 */
  warn: Partial<Record<WordId, string>>;

  /** 진영별 긴장도 = 탁상 깃대 높이 (1~5) */
  flagMur: number;
  flagSele: number;
  /** 진영별 신뢰 (0~5) */
  trustMur: number;
  trustSele: number;
  /** 기록관 테오의 의심 (0~5). 5가 되면 통역사 추방 */
  doubt: number;
  /** 합의된 의제 수 (0~7) */
  prog: number;

  /** 왜곡한 날들 */
  twists: number[];
  walkouts: number;

  // 이야기 플래그
  karanDeep: boolean;
  gaveKaranToTeo: boolean;
  teoSecret: boolean;
  accomplice: boolean;
  deed: boolean;
  honest6: boolean;
  village: Village;
  /** 하칸의 부하들이 마을 터 뒤편에 묻혀 있다는 걸 엿들었다 */
  graves: boolean;
  /** 도란이 철교 순번 이야기를 털어놓았다 */
  doranConfess: boolean;
  metDoran: boolean;
  /** 지난밤 무르 열차에서 금기를 어겼다(엿듣다 들킴) → 다음 날 아침 무르 깃대 +1 */
  tabooMur: boolean;
  /** 아침 정산 결과 문구 */
  morningNote: string;

  // 그날 밤
  usedPass: boolean;
  visited: Place[];

  log: DayLog[];
}

export function initialState(): State {
  return {
    day: 1,
    know: { mioire: 0, karan: 0, tark: 0, kren: 2, onase: 0 },
    slang: { kren: true },
    heardRight: {},
    warn: {},
    flagMur: 1,
    flagSele: 1,
    trustMur: 3,
    trustSele: 3,
    doubt: 0,
    prog: 0,
    twists: [],
    walkouts: 0,
    karanDeep: false,
    gaveKaranToTeo: false,
    teoSecret: false,
    accomplice: false,
    deed: false,
    honest6: false,
    village: 'unknown',
    graves: false,
    doranConfess: false,
    metDoran: false,
    tabooMur: false,
    morningNote: '',
    usedPass: false,
    visited: [],
    log: [],
  };
}

export const clamp = (n: number, lo = 0, hi = 5) => Math.max(lo, Math.min(hi, n));

export function raiseKnow(s: State, w: WordId, k: Know): void {
  if (s.know[w] < k) s.know[w] = k;
}

/** 지금 아는 정도로 고를 수 있는 통역 방식. 은어로 잘못 아는 단어는 함의가 막혀 있다. */
export function available(know: Know): Record<Method, boolean> {
  return { SOUND: know >= 1, LITERAL: know >= 2, SOFT: know >= 2, TWIST: know >= 3 };
}

export type Ending = 'honest' | 'false-peace' | 'breakdown' | 'exile';

/** 기획서 결말 조건표. 추방이 가장 먼저다. */
export function ending(s: State): Ending {
  if (s.doubt >= 5) return 'exile';
  if (s.walkouts >= 2 || s.prog <= 3) return 'breakdown';
  if (s.doubt <= 2 && s.honest6) return 'honest';
  return 'false-peace';
}

/**
 * 아침 정산(시스템 시트 ② 수식 ⑤). 셀레는 이틀마다 보급 열차가 와서 매일 아침 깃대가 한 칸 내려간다.
 * 무르는 4일차 아침부터 배급이 줄어 깃대가 한 칸씩 오른다. 지난밤 무르 열차에서 금기를 어겼으면 한 칸 더. 아침 정산으로는 4칸까지만 오른다.
 * 반환값은 [무르 변화, 셀레 변화].
 */
export function settleMorning(s: State): [number, number] {
  const m0 = s.flagMur, s0 = s.flagSele;
  s.flagSele = clamp(s.flagSele - 1, 1);
  // 밤사이 오른 긴장만으로는 퇴장하지 않는다: 아침 정산은 4칸에서 멈춘다. 퇴장은 협상장 발언으로만 일어난다.
  const up = (s.day >= 4 ? 1 : 0) + (s.tabooMur ? 1 : 0);
  s.tabooMur = false;
  s.flagMur = Math.max(s.flagMur, Math.min(4, s.flagMur + up));
  const notes: string[] = [];
  if (s.flagSele !== s0) notes.push('셀레 보급 열차가 들어와 셀레 깃대가 한 칸 내려갔다');
  if (s.day >= 4) notes.push(s.flagMur > m0 ? '무르는 배급이 줄어 깃대가 한 칸 올라갔다' : '무르는 배급이 줄어 날이 서 있다');
  if (s.flagMur - m0 >= 2 || (s.day < 4 && s.flagMur > m0)) notes.push('지난밤 일로 무르 쪽이 한 칸 더 날이 서 있다');
  s.morningNote = notes.join('. ') + (notes.length ? '.' : '');
  return [s.flagMur - m0, s.flagSele - s0];
}
