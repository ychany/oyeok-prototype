// 단어장. 기획서 부록 '단어장 데이터 테이블'과 같은 내용이다.
// 무르어는 짧고 받침이 세다. 셀레어는 모음이 길고 받침이 거의 없다.
import type { WordId } from '../state';

export interface WordDef {
  text: string;
  lang: '무르어' | '셀레어';
  meaning: string;
  /** 은어로 잘못 알고 있을 때의 뜻 */
  slangMeaning?: string;
  implication: string;
  /** 소리가 비슷해 헷갈리는 단어 (몬더그린) */
  soundAlike?: { text: string; meaning: string };
}

export const WORDS: Record<WordId, WordDef> = {
  mioire: { text: '미오레', lang: '셀레어', meaning: '거절', implication: '첫 번째 미오레는 예의다. 한 번 더 청하면 받겠다는 뜻' },
  karan: { text: '카란', lang: '무르어', meaning: '형제', implication: '짐을 반씩 나눠 지는 사이' },
  tark: { text: '타르크', lang: '무르어', meaning: '선로', implication: '그 선로 옆에 무르 전사자 묘지가 있다', soundAlike: { text: '타라크', meaning: '무덤' } },
  kren: { text: '크렌', lang: '무르어', meaning: '정당한 몫', slangMeaning: '훔친 몫 (짐꾼 은어)', implication: '목숨 걸고 지킨 땅에 대한 몫' },
  onase: { text: '오나세', lang: '셀레어', meaning: '용서하다', implication: '길게 끌어 발음하면 ‘잊다’가 된다', soundAlike: { text: '오나세―', meaning: '잊다' } },
};
