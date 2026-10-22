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
