// 게임 상태. 기획서의 플래그 이름(F_KARAN 등)을 그대로 따른다.

/** 단어 '카란'에 대해 아는 정도. 0 모름, 1 소리, 2 뜻, 3 함의 */
export type Know = 0 | 1 | 2 | 3;

export type Place = 'depot' | 'mur' | 'sele';

/** 통역 방식. 기획서의 F_D3_KARAN 값과 같다. */
export type Method = 'SOUND' | 'LITERAL' | 'SOFT' | 'TWIST';

export interface State {
  /** F_KARAN */
  karan: Know;
  /** F_KARAN_SELE: 셀레어 '카란'이 '빚'이라는 걸 아는가 */
  seleKaran: boolean;
  /** 테오에게 '카란'을 건넸는가 (왜곡 시 의심이 더 오른다) */
  gaveKaranToTeo: boolean;
  usedPass: boolean;
  visited: Place[];
  /** 진영별 긴장도 = 탁상 깃대 높이 (1~5) */
  flagMur: number;
  flagSele: number;
  /** 진영별 신뢰 (0~5) */
  trustMur: number;
  trustSele: number;
  /** 기록관 테오의 의심 (0~5) */
  doubt: number;
  /** 협상 진척 (0~5) */
  progress: number;
  /** F_D3_KARAN */
  method?: Method;
  /** 시간 안에 고르지 못했는가 */
  timedOut?: boolean;
}

/** 3일차 시작 시점의 기본값. 1~2일차를 기본 흐름대로 지나온 상태를 가정한다. */
export function initialState(): State {
  return {
    karan: 1,
    seleKaran: false,
    gaveKaranToTeo: false,
    usedPass: false,
    visited: [],
    flagMur: 2,
    flagSele: 2,
    trustMur: 3,
    trustSele: 3,
    doubt: 1,
    progress: 1,
  };
}

export const clamp = (n: number, lo = 0, hi = 5) => Math.max(lo, Math.min(hi, n));

/** 지금 아는 정도로 고를 수 있는 통역 방식 */
export function available(s: State): Record<Method, boolean> {
  return {
    SOUND: s.karan >= 1,
    LITERAL: s.karan >= 2,
    SOFT: s.karan >= 2,
    TWIST: s.karan >= 3,
  };
}
