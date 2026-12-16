// 7일 흐름: 표지 → [아침 연출 → (듣기) → 통역 → 반응 → 회의록 → 밤 탐문] × 7 → 결말
import { initialState, available, clamp, raiseKnow, ending, settleMorning, type State, type Method, type Place, type Know, type WordId } from './state';
import { DAYS, type DaySpec, type Outcome, type Fx } from './data/days';
import { NIGHTS, type Gain, type Eaves } from './data/nights';
import * as A from './audio';
import { WORDS } from './data/words';
import { ENDING_TITLE, endingText } from './data/endings';
import { app, hud, stage, wordCard, dlg, render, on, countdown, esc, next, timerHtml, CAST } from './ui';

let s: State = initialState();
let stopTimer: (() => void) | null = null;
const clearTimer = () => { stopTimer?.(); stopTimer = null; };

const METHOD: Record<Method, { name: string; need: string }> = {
  SOUND: { name: '음차', need: '소리' },
  LITERAL: { name: '직역', need: '뜻' },
  SOFT: { name: '순화', need: '뜻' },
  TWIST: { name: '왜곡', need: '함의' },
};
const ORDER: Method[] = ['SOUND', 'LITERAL', 'SOFT', 'TWIST'];

// 숫자 키로 선택지 고르기
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') { const n = app.querySelector<HTMLButtonElement>('#next'); if (n && document.activeElement?.tagName !== 'BUTTON') n.click(); return; }
  if (!/^[1-4]$/.test(e.key)) return;
  const b = app.querySelectorAll<HTMLButtonElement>('[data-key]')[Number(e.key) - 1];
  if (b && !b.disabled) b.click();
});

const day = (): DaySpec => DAYS[s.day - 1];
const dayLabel = (d: DaySpec) => `${d.day}일차 · ${d.agenda}`;

/* ───────── 표지 ───────── */
export function title(): void {
  clearTimer();
  s = initialState();
  render(`<section class="cover">
    <h1>오역<span>국경역의 통역사</span></h1>
    <p>17년 전쟁 끝에 열린 7일간의 휴전 협상. 두 나라 말을 모두 하는 사람은 국경 마을에서 자란 통역사 나루뿐이다. 당신은 나루가 되어, 남이 이미 한 말을 어떻게 옮길지 정한다.</p>
    <div class="rules">
      <p><b>낮에는 하루에 발언 하나를 통역하고, 밤에는 한 곳을 찾아가 내일 나올 단어를 알아봅니다.</b></p>
      <p>단어를 아는 만큼만 옮길 수 있습니다. 음차는 소리만, 직역과 순화는 뜻을, 왜곡은 함의까지 알아야 고를 수 있습니다.</p>
      <p>탁상 깃대는 진영의 긴장도입니다. 4칸이면 그 진영 열차가 문을 닫고, 5칸이면 대표가 자리를 뜹니다. 테오의 의심이 다섯 칸이 되면 통역사 자리에서 쫓겨납니다.</p>
    </div>
    <div class="row" style="justify-content:flex-start"><button class="btn primary" id="start">1일차 시작</button>
    <span class="kbd">선택지는 숫자 키 1~4로도 고를 수 있습니다. 한 바퀴 15~20분.</span></div>
  </section>`);
  on('#start', () => { A.unlock(); A.theme('full'); morning(); });
}

/* ───────── 아침 ───────── */
function morning(): void {
  clearTimer();
  if (s.doubt >= 5) return finale();
  const d = day();
  render(`${hud(s, dayLabel(d))}
    ${stage(s, { morning: true, sweep: true, signing: d.day === 7 })}
    <section class="panel">
      <p class="meta">${esc(d.quest)} · ${d.act}</p>
      <p>${esc(d.morning)}</p>
      ${s.morningNote ? `<p class="sys">[아침 정산] ${esc(s.morningNote)}</p>` : ''}
      <p class="sys">[연출] 카메라가 탁상 깃대와 바닥의 국경선을 훑고 테이블 정면으로 돌아온다. 무르 깃대 ${s.flagMur}칸, 셀레 깃대 ${s.flagSele}칸.</p>
      ${next(d.day === 5 ? '대조를 지켜본다' : '협상을 시작한다')}
    </section>`);
  on('#next', () => d.day === 5 ? audit() : (needsHearing(d) ? hearing() : translate()));
}

const needsHearing = (d: DaySpec) => !!(d.word && d.misheard && WORDS[d.word].soundAlike && !s.heardRight[d.word]);

function bubbleFor(d: DaySpec, wordShown?: string): string {
  const lang = d.speaker === 'hakan' ? '무르어' : '셀레어';
  const w = wordShown ?? (d.word ? WORDS[d.word].text : '');
  return `<small>${lang} · ${CAST[d.speaker]}</small>“${esc(d.line.pre)}${w ? `<u>${esc(w)}</u>` : ''}${esc(d.line.post)}”`;
}

/* 몬더그린: 먼저 무엇을 들었는지 고른다 */
function hearing(): void {
  const d = day();
  const w = WORDS[d.word!];
  const pair = [w.text, w.soundAlike!.text];
  if (d.day % 2 === 0) pair.reverse();
  render(`${hud(s, dayLabel(d))}
    ${stage(s, { bubble: bubbleFor(d, '???'), bubbleSide: d.speaker === 'hakan' ? 'mur' : 'sele', signing: d.day === 7 })}
    <section class="panel">
      <div class="row"><h2>대합실이 울려서 한 단어가 뭉개졌다. 뭐라고 했을까?</h2>${timerHtml('남은 시간', 6)}</div>
      <div class="opts">${pair.map((t, i) => `<button class="opt" data-key data-h="${t === w.text ? 'right' : 'wrong'}"><b>${i + 1}</b><span>“${esc(t)}”로 들었다.</span><em></em></button>`).join('')}</div>
      <p class="meta">미리 확인해 두었다면 이 단계는 없다.</p>
    </section>`, '.opt');
  A.hush(); A.speak(d.speaker, d.line.pre + w.text + d.line.post);
  const pick = (right: boolean) => { clearTimer(); right ? translate(true) : resolveMisheard(); };
  on('[data-h]', el => pick(el.dataset.h === 'right'));
  stopTimer = countdown(6, () => pick(false), left => A.tick(left <= 3));
}

/* 통역 선택 */
function translate(needsHearingDone = false): void {
  const d = day();
  const know: Know = d.word ? (s.slang[d.word] ? Math.min(s.know[d.word], 2) as Know : s.know[d.word]) : d.plainKnow ?? 3;
  const a = available(know);
  const methods = ORDER.filter(m => d.opts[m]);
  const opts = methods.map((m, i) => {
    const ok = a[m];
    const warn = m === 'SOUND' && d.word && s.warn[d.word] ? `<span class="warn"> · ${esc(s.warn[d.word]!)}</span>` : '';
    const text = ok ? `“${esc(d.opts[m]!(s))}”${warn}` : `🔒 잠김: ${d.word ? `‘${WORDS[d.word].text}’의 ` : ''}${METHOD[m].need}을 알아야 열린다`;
    return `<button class="opt" data-key data-m="${m}" ${ok ? '' : 'disabled'}><b>${i + 1} ${METHOD[m].name}</b><span>${text}</span><em>${METHOD[m].need}</em></button>`;
  }).join('');
  const target = d.speaker === 'hakan' ? '셀레어' : '무르어';
  const secs = d.slam ? 8 : 10;
  render(`${hud(s, dayLabel(d))}
    ${stage(s, { bubble: bubbleFor(d), bubbleSide: d.speaker === 'hakan' ? 'mur' : 'sele', signing: d.day === 7, hand: d.slam ? 'rub' : undefined })}
    <section class="panel">
      <div class="row"><h2>${target}로 어떻게 옮길까?</h2>${timerHtml('남은 시간', secs)}</div>
      ${d.slam ? '<p class="sys">[연출] 하칸이 지도통으로 탁자를 친다. 통역 시간이 2초 줄었다. 나루의 엄지가 저도 모르게 패찰 가장자리를 문지른다.</p>' : ''}
      ${d.day === 6 ? '<p class="meta">(나루의 속말) 거기는 우리 집이었어요.</p>' : ''}
      ${d.word ? wordCard(s, d.word) : '<p class="meta">튜토리얼: 이 문장에는 모르는 단어가 없다. 뜻도, 이 말이 셀레에 어떻게 들릴지도 안다.</p>'}
      <div class="opts">${opts}</div>
    </section>`, '.opt:not(:disabled)');
  on('[data-m]', el => resolve(el.dataset.m as Method));
  if (d.slam) A.slam();
  if (!needsHearingDone) { A.hush(); A.speak(d.speaker, d.line.pre + (d.word ? WORDS[d.word].text : '') + d.line.post, d.slam ? 0.3 : 0); }
  if (d.day === 6) setTimeout(() => A.theme('fluteOnly'), 400);
  stopTimer = countdown(secs, () => resolve(methods.find(m => a[m]) ?? 'SOUND', true), left => A.tick(left <= 3));
}

function applyFx(fx: Fx): void {
  s.flagMur = clamp(s.flagMur + (fx.mur ?? 0), 1);
  s.flagSele = clamp(s.flagSele + (fx.sele ?? 0), 1);
  s.trustMur = clamp(s.trustMur + (fx.tMur ?? 0));
  s.trustSele = clamp(s.trustSele + (fx.tSele ?? 0));
  s.doubt = clamp(s.doubt + (fx.doubt ?? 0));
  s.prog = clamp(s.prog + (fx.prog ?? 0), 0, 7);
  if (fx.twist) s.twists.push(s.day);
  fx.apply?.(s);
}

/** 깃대가 5칸이면 그 대표가 자리를 뜬다. 그날 합의는 무효. */
function walkoutCheck(o: Outcome): string {
  const side = s.flagMur >= 5 ? 'mur' : s.flagSele >= 5 ? 'sele' : null;
  if (!side) return '';
  s.walkouts++;
  if ((o.fx.prog ?? 0) > 0) s.prog = clamp(s.prog - (o.fx.prog ?? 0), 0, 7);
  if (side === 'mur') s.flagMur = 4; else s.flagSele = 4;
  const who = side === 'mur' ? CAST.hakan : CAST.orsi;
  A.walkout();
  return `<p class="sys">깃대가 끝까지 올랐다. ${who}이 자리를 박차고 나간다. 오늘 의제는 무효다. (퇴장 ${s.walkouts}회)</p>`;
}

const HAND_NOTE: Record<'fist' | 'open', string> = {
  fist: '[연출] 나루가 패찰을 주먹 안에 감싸 쥔다. 감시단 문장이 손에 가려진다.',
  open: '[연출] 나루가 패찰에서 손을 떼고 두 손을 탁자 위에 편다. 손끝이 자꾸 패찰 쪽으로 간다.',
};

function showOutcome(naruLine: string, o: Outcome, extra = '', hand?: 'fist' | 'open'): void {
  const d = day();
  const before = { m: s.flagMur, se: s.flagSele, t: s.trustMur + s.trustSele, doubt: s.doubt };
  applyFx(o.fx);
  if (s.doubt > before.doubt) A.penStop();
  if (s.flagMur > before.m || s.flagSele > before.se) setTimeout(() => A.flag(Math.max(s.flagMur, s.flagSele)), 300);
  if (s.trustMur + s.trustSele !== before.t) setTimeout(() => A.tableSlide(), 700);
  const walk = walkoutCheck(o);
  s.log.push({ day: d.day, note: o.note });
  A.hush();
  if (naruLine) A.speak('naru', naruLine);
  A.speak(o.replyBy, o.reply, 0.2);
  render(`${hud(s, dayLabel(d))}
    ${stage(s, { bubble: `<small>${o.replyBy === 'hakan' ? '무르어' : '셀레어'} · ${CAST[o.replyBy]}</small>“${esc(o.reply)}”`, bubbleSide: o.replyBy === 'hakan' ? 'mur' : 'sele', signing: d.day === 7, hand })}
    <section class="panel">
      ${extra}
      ${hand ? `<p class="sys">${HAND_NOTE[hand]}</p>` : ''}
      ${naruLine ? dlg('naru', naruLine) : ''}
      <p>${esc(o.scene)}</p>
      ${walk}
      ${next(d.day === 7 ? '조약문에 서명한다' : `${d.day}일차 회의록 보기`)}
    </section>`);
  on('#next', d.day === 7 ? finale : dayLog);
}

function resolve(m: Method, timedOut = false): void {
  clearTimer();
  const d = day();
  const o = d.out[m]!(s);
  A.methodSound(m);
  const hand = m === 'TWIST' ? 'fist' : m === 'LITERAL' ? 'open' : undefined;
  showOutcome(d.opts[m]!(s), o, timedOut ? '<p class="sys">시간 안에 고르지 못했다. 나루는 입에 먼저 붙은 대로 옮겼다.</p>' : '', hand);
}

function resolveMisheard(): void {
  const d = day();
  showOutcome(d.misheard!.naru, d.misheard!.out, `<p class="sys">‘${esc(WORDS[d.word!].soundAlike!.text)}’로 들었다. (${esc(WORDS[d.word!].soundAlike!.meaning)})</p>`);
}

/* ───────── 5일차: 회의록 대조 ───────── */
function audit(): void {
  const d = day();
  if (s.twists.length === 0) {
    const o: Outcome = { scene: '테오가 마지막 장까지 넘기고 회의록을 덮는다. 오르시가 처음으로 나루에게 고개를 숙여 인사한다.', reply: '두 회의록이 같습니다. 이런 통역은 처음 봅니다.', replyBy: 'teo', fx: { doubt: -1, tSele: 1, prog: 1 }, note: '바꿔 옮긴 문장이 없었다. 대조를 깨끗하게 통과했다.' };
    return showOutcome('', o);
  }
  const last = s.twists[s.twists.length - 1];
  A.hush(); A.speak('teo', `${last}일차, 이 줄입니다. 어느 쪽이 맞습니까?`);
  render(`${hud(s, dayLabel(d))}
    ${stage(s, { bubble: `<small>셀레어 · ${CAST.teo}</small>“${last}일차, 이 줄입니다. 무르 쪽 회의록에는 다르게 적혀 있더군요. 어느 쪽이 맞습니까?”`, bubbleSide: 'sele' })}
    <section class="panel">
      <h2>테오가 바꿔 옮긴 문장을 짚었다</h2>
      <p class="meta">지금까지 바꿔 옮긴 날: ${s.twists.map(t => `${t}일차`).join(', ')}</p>
      <div class="opts">
        <button class="opt" data-key data-a="admit"><b>1 인정</b><span>“제가 바꿔 옮겼습니다. 회담이 깨질까 봐 그랬습니다.”</span><em></em></button>
        <button class="opt" data-key data-a="deny"><b>2 부인</b><span>“그날 장군의 말이 그랬습니다.”</span><em></em></button>
        <button class="opt" data-key data-a="secret" ${s.teoSecret ? '' : 'disabled'}><b>3 비밀</b><span>${s.teoSecret ? '“기록관님도 무르어를 아시잖아요. 첫날부터 다 들으셨으면서.”' : '🔒 테오에 대해 아는 것이 없다'}</span><em></em></button>
      </div>
    </section>`, '.opt:not(:disabled)');
  on('[data-a]', el => {
    const a = el.dataset.a;
    const o: Outcome = a === 'admit'
      ? { scene: '오르시가 한숨을 쉬고 하칸은 탁자를 친다. 그래도 테오는 펜을 내려놓는다.', reply: '솔직하시군요. 나머지 날은 지켜보겠습니다.', replyBy: 'teo', fx: { doubt: -1, tSele: -1, tMur: -1 }, note: '바꿔 옮긴 문장을 인정했다. 양쪽 신뢰를 잃었지만 의심은 줄었다.' }
      : a === 'deny'
        ? { scene: '테오가 대답 대신 회의록 여백에 무언가를 적는다. 의심 눈금이 두 칸 켜진다.', reply: '그렇다면 그렇게 적어 두지요.', replyBy: 'teo', fx: { doubt: 2, prog: 1 }, note: '부인했다. 대조는 넘어갔지만 테오는 믿지 않는다.' }
        : { scene: '테오가 한참 나루를 본다. 그리고 회의록의 그 줄을 손가락으로 덮는다.', reply: '…응접 구획에서 한 말은 기록하지 않기로 했지요. 대조는 이상 없습니다.', replyBy: 'teo', fx: { prog: 1, apply: st => { st.doubt = Math.min(st.doubt, 1); st.accomplice = true; } }, note: '테오의 비밀을 꺼냈다. 테오는 공범이 되기로 했다.' };
    showOutcome(a === 'admit' ? '제가 바꿔 옮겼습니다. 회담이 깨질까 봐 그랬습니다.' : a === 'deny' ? '그날 장군의 말이 그랬습니다.' : '기록관님도 무르어를 아시잖아요.', o);
  });
}

/* ───────── 회의록 ───────── */
function dayLog(): void {
  const d = day();
  const today = s.log.filter(l => l.day === d.day).map(l => l.note).join(' ');
  const nightSpec = NIGHTS.find(n => n.after === d.day);
  if (d.after) raiseKnow(s, d.after.word, 1);
  render(`${hud(s, `${d.day}일차 회의록`)}
    <section class="panel">
      <h2>${d.day}일차 회의록</h2>
      <p>${esc(today)}</p>
      <div class="result-grid">
        <div><b>깃대 (무르 / 셀레)</b>${s.flagMur}칸 / ${s.flagSele}칸</div>
        <div><b>신뢰 (무르 / 셀레)</b>${s.trustMur} / ${s.trustSele}</div>
        <div><b>합의된 의제</b>${s.prog} / 7</div>
        <div><b>테오의 의심</b>${s.doubt} / 5</div>
      </div>
      ${d.after ? `<p class="sys">${esc(d.after.sys)}</p>${wordCard(s, d.after.word)}` : ''}
      ${next(nightSpec ? `${d.day}일차 밤으로` : '다음 날')}
    </section>`);
  on('#next', () => { s.usedPass = false; s.visited = []; night(); });
}

/* ───────── 밤 ───────── */
function night(): void {
  clearTimer();
  const n = NIGHTS.find(x => x.after === s.day)!;
  const done = (p: Place) => s.visited.includes(p);
  const closed = (p: 'mur' | 'sele') => (p === 'mur' ? s.flagMur : s.flagSele) >= 4;
  const info = (p: 'mur' | 'sele', who: string) => done(p) ? '다녀왔다' : closed(p) ? '깃대가 높아 문을 닫았다' : s.usedPass ? '통행증을 이미 썼다' : `통행증 1장 · ${who}`;
  const place = (p: Place | 'home', cls: string, name: string, desc: string, disabled: boolean) =>
    `<button class="place ${cls}" data-go="${p}" ${disabled ? 'disabled' : ''}><b>${name}</b><span>${desc}</span></button>`;
  const map = `<div class="map">
      <div class="river" aria-hidden="true"></div>
      ${place('mur', 'mur', '무르 열차', info('mur', '취사병 도란'), s.usedPass || closed('mur'))}
      ${place('depot', 'depot', '환적 창고', done('depot') ? '다녀왔다' : '통행증 없이 · 두 언어의 서류', done('depot'))}
      ${place('sele', 'sele', '셀레 열차', info('sele', '기록관 테오'), s.usedPass || closed('sele'))}
      ${place('home', 'home', '역무원 숙소로 돌아가 잠든다', `${s.day + 1}일차 아침으로`, false)}
    </div>`;
  render(`${hud(s, `${s.day}일차 밤 · 탐문`)}
    ${stage(s, { night: true, people: false, inner: map })}
    <section class="panel">
      <h2>오늘 밤, 어디로 갈까?</h2>
      <p>${esc(s.visited.length ? '아직 밤이 남았다. 더 갈 곳이 있으면 가고, 아니면 숙소로 돌아가자.' : n.intro)}</p>
      <p class="meta">환적 창고는 언제든 들를 수 있다. 열차는 통행증이 한 장뿐이라 둘 중 한 곳만 갈 수 있다.</p>
      ${wordCard(s, n.word)}
    </section>`, '.place:not(:disabled)');
  on('[data-go]', el => {
    const g = el.dataset.go as Place | 'home';
    if (g === 'home') { sleep(); return; }
    s.visited.push(g);
    if (g === 'depot') return gain(n.depot, n.word);
    s.usedPass = true;
    g === 'mur' ? murEntry(n.mur, n.word, n.eaves) : seleEntry(n.sele, n.word, !!n.trade);
  });
}

/** 숙소에서 잠들면 다음 날 아침 정산을 하고 아침으로 넘어간다. */
function sleep(): void {
  A.theme('full');
  s.day++;
  const [dm, ds] = settleMorning(s);
  if (dm > 0 || ds > 0) setTimeout(() => A.flag(Math.max(s.flagMur, s.flagSele)), 1200);
  morning();
}

function gain(g: Gain, w: WordId, partial = false, then?: () => void): void {
  const extra = partial ? null : g.extra?.(s) ?? null;
  if (extra && s.day === 6) s.doranConfess = true;
  if (g.know) raiseKnow(s, w, (partial ? Math.min(g.know, 2) : g.know) as Know);
  if (g.heardRight && !partial) s.heardRight[w] = true;
  if (g.fixSlang && !partial) s.slang[w] = false;
  if (g.warn) s.warn[w] = g.warn;
  if (!partial) g.apply?.(s);
  const lines = partial ? g.lines.slice(0, 1) : [...g.lines, ...(extra ?? [])];
  A.hush(); lines.slice(0, 3).forEach(l => A.speak(l.who, l.text));
  render(`${hud(s, `${s.day}일차 밤 · 탐문`)}
    <section class="panel">
      <h2>${esc(g.title)}</h2>
      ${lines.map(l => dlg(l.who, l.text)).join('')}
      <p class="sys">${partial ? '도란은 더 말하지 않는다. 들은 것은 여기까지다.' : esc(g.sys)}</p>
      ${wordCard(s, w)}
      ${then ? `<div class="row"><button class="btn" id="eaves">연결부로 가서 집무칸 쪽에 귀를 댄다</button><button class="btn primary" id="next">밖으로 나간다</button></div>` : next('밖으로 나간다')}
    </section>`);
  on('#next', night);
  if (then) on('#eaves', then);
}

/* 무르 열차 연결부 엿듣기: 바람이 잦아드는 1.5초에만 또렷하다. 들킬 확률 50%, 무르 신뢰 4 이상이면 도란이 소음으로 덮어 20%. */
function eavesdrop(e: Eaves, w: WordId): void {
  const covered = s.trustMur >= 4;
  A.step();
  if (covered) setTimeout(A.potClang, 250);
  const caught = Math.random() < (covered ? 0.2 : 0.5);
  render(`${hud(s, `${s.day}일차 밤 · 탐문`)}
    ${stage(s, { night: true, people: false })}
    <section class="panel eaves">
      <h2>무르 열차 · 연결부</h2>
      <p>철판 발판 위에 선다. 고원 바람이 통로를 지나가며 집무칸 말소리를 덮었다 걷었다 한다.</p>
      ${covered ? '<p class="sys">취사칸에서 도란이 냄비를 일부러 요란하게 다룬다. 발소리가 묻힌다.</p>' : ''}
      <div class="windbar" id="wb"><i></i></div>
      <p class="meta">바람 막대가 노랗게 바뀌는 순간(바람이 잦아드는 순간)에 귀를 기울여야 말이 또렷하게 들린다.</p>
      <p class="heard" id="heard"></p>
      <div class="row"><span></span><button class="btn primary" id="listen" data-key>귀를 기울인다</button></div>
    </section>`, '#listen');
  const stopWind = A.wind();
  const t0 = performance.now();
  let raf = 0;
  const lull = () => Math.sin(2 * Math.PI * (((performance.now() - t0) / 1000) / 4)) < -0.42;
  const draw = () => {
    const v = 0.5 + 0.5 * Math.sin(2 * Math.PI * (((performance.now() - t0) / 1000) / 4));
    const wb = app.querySelector<HTMLElement>('#wb');
    if (wb) { wb.querySelector<HTMLElement>('i')!.style.width = `${15 + v * 85}%`; wb.classList.toggle('lull', lull()); }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  const end = (html: string) => {
    cancelAnimationFrame(raf); stopWind();
    app.querySelector('.panel')!.innerHTML = html;
    app.querySelector<HTMLElement>('#next')?.focus();
  };
  on('#listen', () => {
    if (caught) {
      A.walkout();
      s.trustMur = clamp(s.trustMur - 2);
      s.tabooMur = true;
      A.speak('hakan', '누구냐.', 0.4);
      end(`<h2>무르 열차 · 연결부</h2>${dlg('hakan', '누구냐.')}
        <p>집무칸 안 말소리가 뚝 끊기고 의자 미는 소리가 난다. 나루는 플랫폼으로 뛰어내린다.</p>
        <p class="sys">엿듣다 들켰다. 무르 신뢰가 2 떨어졌고 내일 아침 무르 깃대가 한 칸 더 오른다. 오늘 밤 탐문은 여기까지다.</p>
        ${next('숙소로 돌아가 잠든다')}`);
      on('#next', sleep);
      return;
    }
    if (lull()) {
      A.speak('hakan', e.lines[0].text);
      if (e.know) raiseKnow(s, w, e.know);
      e.apply?.(s);
      end(`<h2>무르 열차 · 연결부</h2>${e.lines.map(l => dlg(l.who, l.text)).join('')}
        <p class="sys">${esc(e.sys)}</p>${wordCard(s, w)}${next('밖으로 나간다')}`);
    } else {
      end(`<h2>무르 열차 · 연결부</h2><p class="sys">${esc(e.fragment)} 바람이 셀 때 귀를 댔다.</p>${next('밖으로 나간다')}`);
    }
    on('#next', night);
  });
}

/* 무르 열차: 3초 침묵은 동의 */
function murEntry(g: Gain, w: WordId, e?: Eaves): void {
  const then = e ? () => eavesdrop(e, w) : undefined;
  if (s.trustMur >= 4) {
    render(`${hud(s, `${s.day}일차 밤 · 탐문`)}<section class="panel"><h2>무르 열차</h2>
      <p>도란이 먼저 손을 흔든다. 이제는 수프를 받지 않아도 들여보내 준다.</p>${next('안으로 들어간다')}</section>`);
    return on('#next', () => gain(g, w, false, then));
  }
  const first = !s.metDoran;
  s.metDoran = true;
  A.stoveBed(5); setTimeout(A.ladle, 300);
  A.hush(); A.speak('doran', first ? '먹고 얘기해. 빈속에 하는 말은 다 거짓말이야.' : '먹고 얘기해.', 0.9);
  render(`${hud(s, `${s.day}일차 밤 · 탐문`)}
    <section class="panel">
      <h2>무르 열차 · 취사칸</h2>
      <p>난로 하나로 객차 전체를 데우고 있다. 도란이 국자로 냄비 가장자리를 두 번 두드리고 수프 그릇을 내민다.</p>
      ${dlg('doran', first ? '먹고 얘기해. 빈속에 하는 말은 다 거짓말이야.' : '먹고 얘기해.')}
      <p class="meta">무르 사람에게 3초 넘는 침묵은 동의다.</p>
      <div class="row">${timerHtml('대답', 3)}</div>
      <div class="opts">
        <button class="opt" data-key data-a="yes"><b>1</b><span>그릇을 받는다.</span><em></em></button>
        <button class="opt" data-key data-a="no"><b>2</b><span>괜찮다고 사양한다.</span><em></em></button>
      </div>
    </section>`);
  const finish = (accept: boolean, silent = false) => {
    clearTimer();
    s.trustMur = clamp(s.trustMur + (accept ? 1 : -1));
    gain(g, w, !accept, accept ? then : undefined);
    if (silent) app.querySelector('.panel h2')?.insertAdjacentHTML('afterend', '<p class="sys">3초 동안 말이 없었다. 도란은 받겠다는 뜻으로 알아듣고 그릇을 쥐여 준다.</p>');
  };
  on('[data-a]', el => finish(el.dataset.a === 'yes'));
  stopTimer = countdown(3, () => { A.crackle(3); finish(true, true); }, left => { if (left < 3) A.crackle(3 - left); });
}

/* 셀레 열차: 인사 없이 본론은 무례, 첫 거절은 예의 */
function seleEntry(g: Gain, w: WordId, trade: boolean): void {
  render(`${hud(s, `${s.day}일차 밤 · 탐문`)}
    <section class="panel">
      <h2>셀레 열차 · 식당칸</h2>
      <p>긴 식탁 끝에서 오르시가 잔을 들고 있다. 테오는 받아 적기만 한다.</p>
      <p class="meta">셀레 사람에게 인사 없이 꺼내는 본론은 무례다. 첫 번째 거절은 예의상 하는 거절이다.</p>
      <div class="opts">
        <button class="opt" data-key data-a="greet"><b>1</b><span>먼저 인사하고 건배를 받는다.</span><em>예법</em></button>
        <button class="opt" data-key data-a="rush"><b>2</b><span>바로 본론을 꺼낸다.</span><em>본론부터</em></button>
      </div>
    </section>`);
  const proceed = () => trade ? teoTrade(g, w) : gain(g, w);
  on('[data-a]', el => {
    if (el.dataset.a === 'greet') { s.trustSele = clamp(s.trustSele + 1); return proceed(); }
    s.trustSele = clamp(s.trustSele - 1);
    render(`${hud(s, `${s.day}일차 밤 · 탐문`)}<section class="panel"><h2>셀레 열차 · 식당칸</h2>
      ${dlg('teo', '지금은 곤란합니다. 회의 중이라서요.')}
      <p class="sys">인사 없이 본론을 꺼내 셀레 신뢰가 떨어졌다. 하지만 셀레에서 첫 번째 거절은 진짜 거절이 아니다.</p>
      <div class="opts">
        <button class="opt" data-key data-b="again"><b>1</b><span>한 번 더 정중하게 청한다.</span><em>다시 청하기</em></button>
        <button class="opt" data-key data-b="leave"><b>2</b><span>그냥 열차에서 내린다.</span><em></em></button>
      </div></section>`);
    on('[data-b]', b => b.dataset.b === 'again' ? proceed() : night());
  });
}

function teoTrade(g: Gain, w: WordId): void {
  render(`${hud(s, `${s.day}일차 밤 · 탐문`)}<section class="panel"><h2>셀레 열차 · 기록칸</h2>
    ${dlg('teo', '단어는 하나씩 바꾸는 겁니다. 무르 말을 하나 주시면 우리 말을 하나 드리죠.')}
    <p class="meta">건넨 단어는 테오가 회의록을 대조할 때 쓴다.</p>
    <div class="opts">
      <button class="opt" data-key data-w="karan"><b>1</b><span>‘카란’을 알려 준다. (형제라는 뜻)</span><em>위험</em></button>
      <button class="opt" data-key data-w="dor"><b>2</b><span>‘도르’를 알려 준다. (아침 점호 구령)</span><em>무난</em></button>
    </div></section>`);
  on('[data-w]', el => { s.gaveKaranToTeo = el.dataset.w === 'karan'; gain(g, w); });
}

/* ───────── 결말 ───────── */
function finale(): void {
  clearTimer();
  const e = ending(s);
  const lines = endingText(e, s).filter(Boolean);
  A.theme(({ honest: 'together', 'false-peace': 'detuned', breakdown: 'broken', exile: 'accordionSolo' } as const)[e]);
  render(`${hud(s, '결말')}
    ${stage(s, { morning: true, signing: true, people: e !== 'exile' })}
    <section class="panel">
      <p class="meta">결말</p>
      <h2 class="ending-title">${ENDING_TITLE[e]}</h2>
      ${lines.map(t => `<p>${esc(t)}</p>`).join('')}
      <p class="sys">[마지막 컷] 나루가 끊긴 국경선을 한 번 더 건넌다.</p>
      <div class="result-grid">
        <div><b>합의된 의제</b>${s.prog} / 7</div>
        <div><b>테오의 의심</b>${s.doubt} / 5</div>
        <div><b>바꿔 옮긴 날</b>${s.twists.length ? s.twists.map(t => `${t}일차`).join(', ') : '없음'}</div>
        <div><b>퇴장</b>${s.walkouts}회</div>
      </div>
      <details class="log"><summary>7일 회의록 다시 보기</summary>
        <ol>${s.log.filter(l => l.note).map(l => `<li><b>${l.day}일차</b> ${esc(l.note)}</li>`).join('')}</ol>
      </details>
      <p class="meta">결말 조건: 의심 5는 추방, 합의 3 이하나 퇴장 2회는 결렬, 의심 2 이하에 6일차를 바꾸지 않고 옮기면 정직한 조약, 나머지는 거짓 위의 평화.</p>
      ${next('처음부터 다시', 'again')}
    </section>`);
  on('#again', title);
}
