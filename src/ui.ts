// 화면 공통 요소: 상태 띠, 무대(테이블 정면 고정 카메라), 단어 카드, 대사, 타이머.
import type { State, WordId } from './state';
import type { Who } from './data/days';
import { WORDS } from './data/words';
import { isMuted, setMuted } from './audio';

export const app = document.getElementById('app') as HTMLDivElement;

/** 캐릭터 시트의 참고 그림에서 잘라 낸 상반신 */
export const PORTRAIT: Record<Who, string> = { naru: 'chars/naru.png', hakan: 'chars/hakan.png', orsi: 'chars/orsi.png', teo: 'chars/teo.png', doran: 'chars/doran.png' };

export const CAST: Record<Who, string> = { naru: '나루', hakan: '하칸 장군', orsi: '오르시 특사', teo: '기록관 테오', doran: '취사병 도란' };

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

const segs = (n: number, max = 5, cls = '') =>
  `<span class="seg ${cls}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

export function hud(s: State, label: string): string {
  return `<header class="hud">
    <span class="day">${esc(label)}</span>
    <button class="mute" id="mute" aria-label="소리 켜기/끄기" title="소리 켜기/끄기">${isMuted() ? '소리 꺼짐' : '소리 켜짐'}</button>
    <span class="meters">
      <span>합의된 의제 ${segs(s.prog, 7)}</span>
      <span>테오의 의심 ${segs(s.doubt, 5, 'doubt')}</span>
    </span>
  </header>`;
}

export interface StageOpts {
  night?: boolean;
  morning?: boolean;
  sweep?: boolean;
  bubble?: string;
  bubbleSide?: 'mur' | 'sele';
  people?: boolean;
  signing?: boolean;
  inner?: string;
  /** 나루의 손과 패찰(캐릭터 시트 ① 표정·몸짓). rub 문지름, fist 감싸 쥠, open 두 손을 폄 */
  hand?: 'rub' | 'fist' | 'open';
}

/** 화면 앞쪽(나루 시점)에 보이는 손과 놋쇠 패찰 */
const handHtml = (h?: 'rub' | 'fist' | 'open') => h ? `<div class="naru-hand ${h}" aria-label="나루의 손과 패찰">
  <div class="strap"></div><div class="badge"><i></i></div><div class="palm a"></div><div class="palm b"></div></div>` : '';

const flagH = (lv: number) => `${8 + lv * 6}%`;
export const tableWidth = (s: State) => 70 - (s.trustMur + s.trustSele) * 2.4;

export function stage(s: State, o: StageOpts = {}): string {
  const people = o.people !== false;
  const doubtCls = s.doubt >= 4 ? 'tense' : '';
  return `<section class="stage ${o.night ? 'night' : ''} ${o.morning ? 'morning' : ''} ${people ? '' : 'map-stage'}" aria-label="협상 테이블">
    <div class="stage-inner ${o.sweep ? 'cam-sweep' : ''}">
      <div class="dome"></div>
      ${people ? `
      <div class="name mur">${CAST.hakan}<small>무르 고원 연맹</small></div>
      <div class="name sele">${CAST.orsi}<small>셀레 해안 공화국</small></div>
      <div class="person mur"><img src="${PORTRAIT.hakan}" alt="하칸 장군"></div>
      <div class="person sele"><img src="${PORTRAIT.orsi}" alt="오르시 특사"></div>
      <div class="person teo ${doubtCls}"><img src="${PORTRAIT.teo}" alt="기록관 테오"></div>
      <div class="flag mur" style="height:${flagH(s.flagMur)}" title="무르 깃대 ${s.flagMur}칸"></div>
      <div class="flag sele" style="height:${flagH(s.flagSele)}" title="셀레 깃대 ${s.flagSele}칸"></div>
      ${o.signing ? '<div class="podium"></div>' : `<div class="table" style="width:${tableWidth(s)}%"></div>`}
      <div class="lamp"></div>` : ''}
      <div class="border-line ${s.day >= 5 ? 'worn' : ''}"></div>
      <div class="fog"></div>
      ${o.inner ?? ''}
      ${handHtml(o.hand)}
    </div>
    ${o.bubble ? `<div class="bubble ${o.bubbleSide ?? 'mur'}">${o.bubble}</div>` : ''}
  </section>`;
}

export function wordCard(s: State, w: WordId): string {
  const d = WORDS[w];
  const k = s.know[w];
  const meaning = s.slang[w] ? d.slangMeaning! : d.meaning;
  const slot = (lv: number, label: string, cls = '') => `<span class="slot ${k >= lv ? 'on' : ''} ${cls}">${label} ${k >= lv ? '✓' : '?'}</span>`;
  return `<div class="card" aria-label="단어 카드">
    <span class="word">${d.text}</span><span class="meta">${d.lang}</span>
    ${slot(1, '소리')}
    ${slot(2, k >= 2 ? `뜻: ${meaning}` : '뜻', s.slang[w] && k >= 2 ? 'slangy' : '')}
    ${slot(3, k >= 3 ? `함의: ${d.implication}` : '함의')}
    ${s.warn[w] ? `<span class="slot warn">${esc(s.warn[w]!)}</span>` : ''}
  </div>`;
}

export function dlg(who: Who, text: string): string {
  const side = who === 'hakan' || who === 'doran' ? 'mur' : who === 'naru' ? 'naru' : 'sele';
  return `<p class="dlg ${side}"><img class="ava" src="chars/${who}_face.png" alt=""><span class="who">${CAST[who]}</span>${esc(text)}</p>`;
}

export function render(html: string, focusSel = 'button:not(:disabled)'): void {
  app.innerHTML = html;
  app.querySelector<HTMLButtonElement>('#mute')?.addEventListener('click', e => {
    setMuted(!isMuted()); (e.currentTarget as HTMLButtonElement).textContent = isMuted() ? '소리 꺼짐' : '소리 켜짐';
  });
  window.scrollTo({ top: 0 });
  app.querySelector<HTMLElement>(focusSel)?.focus({ preventScroll: true });
}

export function on(sel: string, fn: (el: HTMLElement) => void): void {
  app.querySelectorAll<HTMLElement>(sel).forEach(el => el.addEventListener('click', () => fn(el)));
}

export const next = (label: string, id = 'next') => `<div class="row"><span></span><button class="btn primary" id="${id}">${esc(label)}</button></div>`;

/** 줄어드는 막대 타이머. 반환값으로 정지한다. */
export function countdown(seconds: number, onEnd: () => void, onSecond?: (left: number) => void): () => void {
  const bar = app.querySelector<HTMLElement>('#bar');
  const label = app.querySelector<HTMLElement>('#left');
  const start = performance.now();
  let raf = 0;
  let done = false;
  let lastSec = seconds + 1;
  const tick = (t: number) => {
    if (done) return;
    const left = Math.max(0, seconds - (t - start) / 1000);
    if (bar) bar.style.width = `${(left / seconds) * 100}%`;
    if (label) label.textContent = `${Math.ceil(left)}초`;
    const sec = Math.ceil(left);
    if (sec < lastSec) { lastSec = sec; if (sec > 0 || seconds - left < 0.05) onSecond?.(sec); }
    if (left <= 0) { done = true; onEnd(); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { if (!done) { done = true; cancelAnimationFrame(raf); } };
}

export const timerHtml = (label: string, secs: number) =>
  `<div class="timer">${esc(label)} <span class="bar"><i id="bar"></i></span> <span id="left">${secs}초</span></div>`;
