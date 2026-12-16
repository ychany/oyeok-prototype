// 밤 탐문. n일차 밤은 (n+1)일차의 핵심 단어를 미리 알아볼 기회다.
import type { State, WordId, Know } from '../state';
import type { Who } from './days';

export interface Gain {
  title: string;
  lines: { who: Who; text: string }[];
  sys: string;
  know?: Know;
  heardRight?: boolean;
  fixSlang?: boolean;
  warn?: string;
  apply?: (s: State) => void;
  /** 조건에 따라 덧붙는 대사 */
  extra?: (s: State) => { who: Who; text: string }[] | null;
}

/** 연결부 엿듣기(본편 규칙을 3·4일차 밤에 넣음). 바람이 잦아들 때만 단어가 또렷하다. */
export interface Eaves {
  lines: { who: Who; text: string }[];
  fragment: string;
  sys: string;
  know?: Know;
  apply?: (s: State) => void;
}

export interface NightSpec {
  after: number;
  word: WordId;
  intro: string;
  depot: Gain;
  mur: Gain;
  sele: Gain;
  /** 셀레 열차에서 단어 교환을 하는 밤 */
  trade?: boolean;
  /** 무르 열차 연결부에서 엿들을 수 있는 밤 */
  eaves?: Eaves;
}

export const NIGHTS: NightSpec[] = [
  {
    after: 1, word: 'mioire',
    intro: '1일차 밤. 오르시가 말한 ‘미오레’가 무슨 뜻인지 모른다. 내일 그 말로 무르의 제안에 답한다고 했다.',
    depot: { title: '환적 창고', know: 2, lines: [], sys: '셀레 쪽 출입문에 붙은 낡은 표지판에 ‘미오레’가 적혀 있다. 무르어 번역은 ‘출입 거절’. [단어장] ‘미오레’의 뜻: 거절.' },
    mur: { title: '무르 열차 · 취사칸', know: 3, lines: [
      { who: 'doran', text: '셀레 놈들 미오레? 그거 반은 빈말이야.' },
      { who: 'doran', text: '짐 넘길 때도 처음엔 꼭 안 받는다고 해. 두 번 내밀면 받아.' }],
      sys: '[단어장] ‘미오레’의 뜻과 함의: 첫 번째 거절은 예의다.' },
    sele: { title: '셀레 열차 · 식당칸', know: 3, lines: [
      { who: 'orsi', text: '통역사님, 한 잔 받으시지요. …아니, 사양하셔도 됩니다. 한 번은.' },
      { who: 'teo', text: '특사님은 처음엔 다 미오레라고 하십니다. 진짜 거절은 두 번째부터예요.' }],
      sys: '[단어장] ‘미오레’의 뜻과 함의: 첫 번째 거절은 예의다.' },
  },
  {
    after: 2, word: 'karan', trade: true,
    intro: '2일차 밤. 하칸이 흘린 ‘카란’이 내일 다시 나올 것 같다. 국경 마을 짐꾼들이 서로를 부르던 소리다.',
    depot: { title: '환적 창고', know: 2, lines: [], sys: '먼지 앉은 송장 사이에 무르어로 ‘카란 상회’라고 적힌 송장이 있다. 옆에 셀레어 번역 ‘형제 운송’. [단어장] ‘카란’의 뜻: 형제.' },
    mur: { title: '무르 열차 · 취사칸', know: 3, lines: [
      { who: 'naru', text: '카란이라는 말, 기억나? 짐꾼들이 쓰던.' },
      { who: 'doran', text: '짐꾼들은 피 나눈 사람을 카란이라 안 했어. 한 짐을 둘이서 반씩 지면, 그게 카란이지.' },
      { who: 'doran', text: '장군이 그 말을 썼다고? 그 양반 입에서 나올 말이 아닌데.' }],
      sys: '[단어장] ‘카란’의 뜻과 함의: 짐을 반씩 나눠 지는 사이.' },
    sele: { title: '셀레 열차 · 기록칸', warn: '셀레어로는 ‘빚’', lines: [
      { who: 'teo', text: '우리 말로 카란은 빚이에요. 대를 넘겨서도 못 갚은 빚.' }],
      sys: '[단어장] 셀레어 ‘카란’은 ‘빚’. 내일 음차 선택지에 경고가 붙는다.' },
  },
  {
    after: 3, word: 'tark',
    intro: '3일차 밤. 하칸이 말한 게 ‘타르크’였는지 ‘타라크’였는지 확실하지 않다. 대합실은 소리가 울린다.',
    depot: { title: '환적 창고', know: 2, heardRight: true, lines: [], sys: '선로 분기점 표지판에 무르어 ‘타르크 3’이 적혀 있다. 타르크는 선로다. 무덤(타라크)과 한 글자 차이다. [단어장] ‘타르크’의 뜻: 선로. 내일은 헷갈리지 않는다.' },
    mur: { title: '무르 열차 · 취사칸', know: 2, lines: [
      { who: 'doran', text: '타르크? 선로 말이야. 고원 사람들은 선로를 생명줄이라고 불러.' },
      { who: 'doran', text: '근데 장군이 요즘 지도만 들여다봐. 선로 얘기만 나오면 목소리가 낮아지고. 연결부 쪽에 가면 집무칸 말이 새어 나와.' }],
      sys: '[단어장] ‘타르크’의 뜻: 선로. 왜 하칸이 선로에 매달리는지는 아직 모른다.' },
    eaves: {
      lines: [{ who: 'hakan', text: '(집무칸 안에서) 그 타르크 옆에 우리 애들 타라크가 있다. 셀레 열차 바퀴가 그 위를 지나가게 둘 수는 없어.' }],
      fragment: '바람 소리에 묻혀 ‘…타…크…’ 한 토막만 들렸다.',
      sys: '[단어장] ‘타르크’는 선로, ‘타라크’는 무덤. 선로 옆에 무르 전사자 묘지가 있다. 그래도 대합실에서 어느 쪽 소리인지는 직접 가려 들어야 한다.',
      know: 3, apply: s => { s.graves = true; } },
    sele: { title: '셀레 열차 · 식당칸', lines: [
      { who: 'orsi', text: '보급 열차는 고원 선로로 보낼 생각입니다. 가장 빠른 길이니까요.' },
      { who: 'teo', text: '그 선로 이름이 무르 말로 뭐라고 하더라… 타라크? 타르크?' }],
      sys: '셀레가 내일 어떤 선로를 원하는지 알았다. 단어에 대해서는 새로 안 것이 없다.' },
  },
  {
    after: 4, word: 'kren',
    intro: '4일차 밤. 내일은 테오가 두 회의록을 대조하는 날이다. 그동안 바꿔 옮긴 문장이 있다면 오늘 밤이 마지막 준비다.',
    depot: { title: '환적 창고', lines: [], sys: '짐꾼 조합 사무실 서랍에서 개전 전 철도 협정서 사본을 찾았다. 국경 마을 터는 ‘짐꾼 조합 소유’로 적혀 있다. 언젠가 쓸모가 있을지 모른다.',
      apply: s => { s.deed = true; } },
    mur: { title: '무르 열차 · 집무칸', lines: [
      { who: 'hakan', text: '통역사, 너 국경 마을 출신이라고 했지.' },
      { who: 'hakan', text: '그 마을 터, 우리 공병들이 3년 동안 지켰다. 기억해 둬라.' }],
      sys: '하칸의 지도에서 국경 마을에 연필로 동그라미가 쳐진 것을 보았다.' },
    eaves: {
      lines: [{ who: 'hakan', text: '(부관에게) 열한 명이다. 마을 터 뒤편에 내 손으로 묻었다. 그 땅이 셀레 것이 되면 누가 거길 지키나.' }],
      fragment: '바람 소리에 묻혀 ‘…열한…’ 한 토막만 들렸다.',
      sys: '하칸이 마을 터를 원하는 이유를 알았다. 땅이 아니라 그 뒤편의 무덤이다.',
      apply: s => { s.graves = true; } },
    sele: { title: '셀레 열차 · 응접 구획', lines: [
      { who: 'teo', text: '여기서 한 말은 기록하지 않는 게 우리 약속이니까 말하죠.' },
      { who: 'teo', text: '저도 무르어를 압니다. 조금이 아니라 꽤. 첫날 장군이 한 말도 다 들었어요.' }],
      sys: '테오의 비밀을 알게 됐다. 내일 대조에서 쓸 수 있을지도 모른다.',
      apply: s => { s.teoSecret = true; } },
  },
  {
    after: 5, word: 'kren',
    intro: '5일차 밤. 하칸이 말한 ‘크렌’. 나루는 짐꾼들의 은어로 ‘훔친 몫’이라고 알고 있다. 장군이 그런 말을 쓸 리가 있을까.',
    depot: { title: '환적 창고', lines: [], sys: '짐꾼 장부에는 ‘크렌’이 ‘몰래 빼돌린 짐’이라는 뜻으로만 나온다. 은어 뜻이 맞는 것 같기도 하다.' },
    mur: { title: '무르 열차 · 취사칸', know: 3, fixSlang: true, lines: [
      { who: 'naru', text: '장군이 말한 크렌, 우리가 쓰던 그 크렌이야?' },
      { who: 'doran', text: '아니. 군대에선 목숨 걸고 지킨 데 대한 몫을 크렌이라고 해. 훔친 거랑은 반대지.' },
      { who: 'doran', text: '그 마을 말이야. 우리 둘 다 거기서 컸잖아.' }],
      sys: '[단어장] ‘크렌’의 뜻이 고쳐졌다: 정당한 몫. 함의: 목숨 걸고 지킨 땅에 대한 몫.' },
    sele: { title: '셀레 열차 · 식당칸', lines: [
      { who: 'orsi', text: '내일 배상은 루엘라로 하겠습니다. 우리 말로는… 눈물값이라고 하지요.' },
      { who: 'teo', text: '무르 쪽이 뭘 요구할지는 저도 모릅니다.' }],
      sys: '셀레는 돈으로 배상할 생각이다. ‘크렌’에 대해서는 알아낸 것이 없다.' },
  },
  {
    after: 6, word: 'onase',
    intro: '6일차 밤. 마지막 밤이다. 오르시가 조약문에 넣겠다는 ‘오나세’를 알아 둬야 한다.',
    depot: { title: '환적 창고', know: 2, lines: [], sys: '셀레어 사전 한 귀퉁이에 ‘오나세: 용서하다’라고 적혀 있다. 옆에 누군가 연필로 ‘길게 읽지 말 것’이라고 써 두었다. [단어장] ‘오나세’의 뜻: 용서하다.' },
    mur: { title: '무르 열차 · 취사칸', lines: [
      { who: 'doran', text: '내일이면 끝이네. 넌 어디로 가?' },
      { who: 'doran', text: '난 마을로 갈 거야. 남아 있다면.' }],
      sys: '도란과 마지막 수프를 나눴다. 단어에 대해서는 새로 안 것이 없다.',
      extra: s => s.trustMur >= 4 ? [
        { who: 'doran', text: '무르 땅이 되면 나는 집에 갈 수 있어. 너는?' },
        { who: 'doran', text: '…그날 철교. 원래 우리 아버지 순번이었어. 허리를 다쳐서 너희 아버지랑 바꿨대. 열 살 때 들었는데 지금까지 말 못 했어.' },
        { who: 'naru', text: '……말해 줘서 고마워.' }] : null,
      apply: s => { s.trustMur = Math.min(5, s.trustMur + 1); } },
    sele: { title: '셀레 열차 · 기록칸', know: 3, heardRight: true, lines: [
      { who: 'teo', text: '오나세는 짧게 끊어 읽어야 용서예요. 길게 끌면 잊는다는 뜻이 되죠.' },
      { who: 'teo', text: '대합실은 울리니까, 특사님 발음 잘 들으세요.' }],
      sys: '[단어장] ‘오나세’의 뜻과 함의: 길게 끌면 ‘잊다’가 된다. 내일은 헷갈리지 않는다.' },
  },
];
