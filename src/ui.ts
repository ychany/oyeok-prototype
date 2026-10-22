// 화면 공통 요소: 상태 띠, 무대(테이블 정면 고정 카메라), 패널, 타이머.
import type { State } from './state';
import { CAST, KNOW_LABEL } from './data/script';

export const app = document.getElementById('app') as HTMLDivElement;

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

const segs = (n: number, max = 5, cls = '') =>
  `<span class="seg ${cls}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

export function hud(s: State, day: string): string {
  return `<header class="hud">
    <span class="day">${esc(day)}</span>
    <span class="meters">
      <span>협상 진척 ${segs(s.progress)}</span>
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
  /** 테이블 폭 (%): 신뢰가 높을수록 좁아져 가까워진다 */
  tableWidth?: number;
  inner?: string;
}

const flagH = (lv: number) => `${8 + lv * 6}%`;

export function stage(s: State, o: StageOpts = {}): string {
  const people = o.people !== false;
  const tw = o.tableWidth ?? tableWidth(s);
  return `<section class="stage ${o.night ? 'night' : ''} ${o.morning ? 'morning' : ''} ${people ? '' : 'map-stage'}" aria-label="협상 테이블">
    <div class="stage-inner ${o.sweep ? 'cam-sweep' : ''}">
      <div class="dome"></div>
      ${people ? `
      <div class="name mur">${CAST.hakan}<small>무르 고원 연맹</small></div>
      <div class="name sele">${CAST.orsi}<small>셀레 해안 공화국</small></div>
      <div class="person mur"><div class="head"></div><div class="torso"></div></div>
      <div class="person sele"><div class="head"></div><div class="torso"></div></div>
      <div class="person teo"><div class="head"></div><div class="torso"></div></div>
      <div class="flag mur" style="height:${flagH(s.flagMur)}" title="무르 깃대"></div>
      <div class="flag sele" style="height:${flagH(s.flagSele)}" title="셀레 깃대"></div>
      <div class="table" style="width:${tw}%"></div>
      <div class="lamp"></div>` : ''}
      <div class="border-line"></div>
      <div class="fog"></div>
      ${o.inner ?? ''}
    </div>
    ${o.bubble ? `<div class="bubble ${o.bubbleSide ?? 'mur'}">${o.bubble}</div>` : ''}
  </section>`;
}

export const tableWidth = (s: State) => 66 - (s.trustMur + s.trustSele) * 2;

export function wordCard(s: State): string {
  const slot = (lv: number, label: string) => `<span class="slot ${s.karan >= lv ? 'on' : ''}">${label} ${s.karan >= lv ? '✓' : '?'}</span>`;
  return `<div class="card" aria-label="단어 카드">
    <span class="word">카란</span>
    ${slot(1, '소리')}
    ${slot(2, s.karan >= 2 ? '뜻: 형제' : '뜻')}
    ${slot(3, s.karan >= 3 ? '함의: 짐을 반씩 지는 사이' : '함의')}
    ${s.seleKaran ? '<span class="slot warn">셀레어로는 ‘빚’</span>' : ''}
    <span class="meta">지금 아는 정도: ${KNOW_LABEL[s.karan]}</span>
  </div>`;
}

export function dlg(who: keyof typeof CAST, text: string): string {
  const side = who === 'hakan' || who === 'doran' ? 'mur' : who === 'naru' ? 'naru' : 'sele';
  return `<p class="dlg ${side}"><span class="who">${CAST[who]}</span>${esc(text)}</p>`;
}

export function render(html: string, focusSel = 'button:not(:disabled)'): void {
  app.innerHTML = html;
  const f = app.querySelector<HTMLElement>(focusSel);
  f?.focus({ preventScroll: true });
}

export function on(sel: string, fn: (el: HTMLElement) => void): void {
  app.querySelectorAll<HTMLElement>(sel).forEach(el => el.addEventListener('click', () => fn(el)));
}

/** 줄어드는 막대 타이머. 반환값으로 정지한다. */
export function countdown(seconds: number, bar: HTMLElement, label: HTMLElement, onEnd: () => void): () => void {
  const start = performance.now();
  let raf = 0;
  let done = false;
  const tick = (t: number) => {
    const left = Math.max(0, seconds - (t - start) / 1000);
    bar.style.width = `${(left / seconds) * 100}%`;
    label.textContent = `${Math.ceil(left)}초`;
    if (left <= 0) { done = true; onEnd(); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { if (!done) { done = true; cancelAnimationFrame(raf); } };
}

/** 한 줄씩 대사를 보여 주는 진행 패널 */
export function sequence(lines: string[], i: number): string {
  return lines.slice(0, i + 1).join('');
}

export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
