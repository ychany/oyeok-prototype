// 장면 흐름: 표지 → 2일차 밤(탐문) → 3일차 아침(통역) → 결과
import { initialState, available, clamp, type State, type Method, type Place } from './state';
import { DLG, METHOD_INFO, REACTION, SOFT_DEEP, translation, CAST } from './data/script';
import { app, hud, stage, wordCard, dlg, render, on, countdown, esc, tableWidth } from './ui';

let s: State = initialState();
let stopTimer: (() => void) | null = null;
const clearTimer = () => { stopTimer?.(); stopTimer = null; };

// 숫자 키로 선택지 고르기
document.addEventListener('keydown', e => {
  if (!/^[1-4]$/.test(e.key)) return;
  const b = app.querySelectorAll<HTMLButtonElement>('[data-key]')[Number(e.key) - 1];
  if (b && !b.disabled) b.click();
});

/* ───────── 표지 ───────── */
export function title(): void {
  clearTimer();
  s = initialState();
  render(`<section class="cover">
    <h1>오역<span>국경역의 통역사</span></h1>
    <p>17년 전쟁 끝에 열린 7일간의 휴전 협상. 두 나라 말을 모두 하는 사람은 국경 마을에서 자란 통역사 나루뿐이다. 당신은 나루가 되어, 남이 이미 한 말을 어떻게 옮길지 정한다.</p>
    <div class="rules">
      <p><b>이 프로토타입은 3일차 퀘스트 「우리 둘의 카란」입니다.</b></p>
      <p>밤에 어디를 찾아가느냐에 따라 단어를 아는 정도(소리 · 뜻 · 함의)가 달라지고, 아는 만큼만 다음 날 통역할 수 있습니다.</p>
      <p>음차는 소리만, 직역과 순화는 뜻을, 왜곡은 함의까지 알아야 고를 수 있습니다.</p>
    </div>
    <div class="row" style="justify-content:flex-start"><button class="btn primary" id="start">2일차 밤부터 시작</button>
    <span class="kbd">선택지는 숫자 키 1~4로도 고를 수 있습니다. 한 바퀴 5분 정도.</span></div>
  </section>`);
  on('#start', night);
}

/* ───────── 2일차 밤 ───────── */
function night(): void {
  clearTimer();
  const done = (p: Place) => s.visited.includes(p);
  const place = (p: Place | 'home', cls: string, name: string, info: string, disabled: boolean) =>
    `<button class="place ${cls}" data-go="${p}" ${disabled ? 'disabled' : ''}><b>${name}</b><span>${info}</span></button>`;
  const map = `<div class="map">
      <div class="river" aria-hidden="true"></div>
      ${place('mur', 'mur', '무르 열차', done('mur') ? '다녀왔다' : s.usedPass ? '통행증을 이미 썼다' : '통행증 1장 · 취사병 도란', s.usedPass || s.flagMur >= 4)}
      ${place('depot', 'depot', '환적 창고', done('depot') ? '다녀왔다' : '통행증 없이 · 두 언어의 송장', done('depot'))}
      ${place('sele', 'sele', '셀레 열차', done('sele') ? '다녀왔다' : s.usedPass ? '통행증을 이미 썼다' : '통행증 1장 · 기록관 테오', s.usedPass)}
      ${place('home', 'home', '역무원 숙소로 돌아가 잠든다', '3일차 아침으로', false)}
    </div>`;
  render(`${hud(s, '2일차 밤 · 탐문')}
    ${stage(s, { night: true, people: false, inner: map })}
    <section class="panel">
      <h2>오늘 밤, 어디로 갈까?</h2>
      <p>${esc(s.visited.length ? '아직 밤이 남았다. 더 갈 곳이 있으면 가고, 아니면 숙소로 돌아가자.' : DLG.nightIntro)}</p>
      <p class="meta">${esc(DLG.nightRule)}</p>
      ${wordCard(s)}
    </section>`, '.place:not(:disabled)');
  on('[data-go]', el => {
    const g = el.dataset.go as Place | 'home';
    if (g === 'home') return morning();
    if (g === 'depot') return depot();
    s.usedPass = true;
    g === 'mur' ? mur() : sele();
  });
}

function nightScene(titleText: string, body: string, focus?: string): void {
  render(`${hud(s, '2일차 밤 · 탐문')}
    <section class="panel"><h2>${esc(titleText)}</h2>${body}</section>`, focus);
}

/* 환적 창고: 뜻 */
function depot(): void {
  s.visited.push('depot');
  let i = 0;
  const step = () => {
    const lines = DLG.depot.slice(0, i + 1).map(t => `<p>${esc(t)}</p>`).join('');
    const last = i === DLG.depot.length - 1;
    if (last) s.karan = Math.max(s.karan, 2) as State['karan'];
    nightScene('환적 창고', `${lines}
      ${last ? `<p class="sys">[단어장] ‘카란’의 뜻 칸이 채워졌다: 형제</p>${wordCard(s)}` : ''}
      <div class="row"><span></span><button class="btn primary" id="next">${last ? '창고에서 나간다' : '계속'}</button></div>`);
    on('#next', () => { if (last) night(); else { i++; step(); } });
  };
  step();
}

/* 무르 열차: 침묵 규칙, 함의 */
function mur(): void {
  s.visited.push('mur');
  nightScene('무르 열차 · 취사칸', `<p>${esc(DLG.murEnter)}</p>
    <p class="meta">${esc(DLG.murSilenceRule)}</p>
    <div class="row"><div class="timer">대답 <span class="bar"><i id="bar"></i></span> <span id="left">3초</span></div></div>
    <div class="opts">
      <button class="opt" data-key data-a="yes"><b>1</b><span>그릇을 받는다.</span><em></em></button>
      <button class="opt" data-key data-a="no"><b>2</b><span>괜찮다고 사양한다.</span><em></em></button>
    </div>`);
  const finish = (accept: boolean, silent = false) => {
    clearTimer();
    const lines = accept ? DLG.murAccept : DLG.murRefuse;
    if (accept) { s.trustMur = clamp(s.trustMur + 1); s.karan = 3; }
    else { s.trustMur = clamp(s.trustMur - 1); s.karan = Math.max(s.karan, 2) as State['karan']; }
    nightScene('무르 열차 · 취사칸', `
      ${silent ? '<p class="sys">3초 동안 말이 없었다. 도란은 그걸 받겠다는 뜻으로 알아듣고 그릇을 쥐여 준다.</p>' : ''}
      ${lines.map(l => dlg(l.who as keyof typeof CAST, l.text)).join('')}
      <p class="sys">${accept ? '[단어장] ‘카란’의 뜻과 함의 칸이 채워졌다. 무르 신뢰가 올랐다.' : '[단어장] ‘카란’의 뜻 칸만 채워졌다. 도란은 더 말하지 않는다. 무르 신뢰가 떨어졌다.'}</p>
      ${wordCard(s)}
      <div class="row"><span></span><button class="btn primary" id="next">열차에서 내린다</button></div>`);
    on('#next', night);
  };
  on('[data-a]', el => finish(el.dataset.a === 'yes'));
  stopTimer = countdown(3, app.querySelector('#bar')!, app.querySelector('#left')!, () => finish(true, true));
}

/* 셀레 열차: 인사 규칙, 첫 거절, 단어 교환 */
function sele(): void {
  s.visited.push('sele');
  nightScene('셀레 열차 · 식당칸', `<p>${esc(DLG.seleEnter)}</p>
    <p class="meta">${esc(DLG.seleRule)}</p>
    <div class="opts">
      <button class="opt" data-key data-a="greet"><b>1</b><span>먼저 인사하고 건배를 받는다.</span><em>예법</em></button>
      <button class="opt" data-key data-a="rush"><b>2</b><span>테오에게 바로 ‘카란’을 묻는다.</span><em>본론부터</em></button>
    </div>`);
  on('[data-a]', el => el.dataset.a === 'greet' ? seleGreet() : seleRush());
}

function seleGreet(): void {
  s.trustSele = clamp(s.trustSele + 1);
  nightScene('셀레 열차 · 식당칸', `${dlg('orsi', DLG.seleGreet.text)}
    <p class="sys">셀레 신뢰가 올랐다. 건배가 끝나자 테오가 기록칸으로 따라오라고 눈짓한다.</p>
    <div class="row"><span></span><button class="btn primary" id="next">기록칸으로</button></div>`);
  on('#next', seleTrade);
}

function seleRush(): void {
  s.trustSele = clamp(s.trustSele - 1);
  nightScene('셀레 열차 · 식당칸', `${dlg('teo', DLG.seleRushRefuse.text)}
    <p class="sys">인사 없이 본론을 꺼내 셀레 신뢰가 떨어졌다. 하지만 셀레에서 첫 번째 거절은 진짜 거절이 아니다.</p>
    <div class="opts">
      <button class="opt" data-key data-a="again"><b>1</b><span>한 번 더 정중하게 청한다.</span><em>다시 청하기</em></button>
      <button class="opt" data-key data-a="leave"><b>2</b><span>그냥 열차에서 내린다.</span><em></em></button>
    </div>`);
  on('[data-a]', el => {
    if (el.dataset.a === 'leave') return night();
    nightScene('셀레 열차 · 식당칸', `${dlg('teo', DLG.seleAskAgain.text)}
      <div class="row"><span></span><button class="btn primary" id="next">기록칸으로</button></div>`);
    on('#next', seleTrade);
  });
}

function seleTrade(): void {
  nightScene('셀레 열차 · 기록칸', `${dlg('teo', DLG.seleTrade.text)}
    <p class="meta">건넨 단어는 테오가 회의록을 대조할 때 쓴다.</p>
    <div class="opts">
      <button class="opt" data-key data-w="karan"><b>1</b><span>‘카란’을 알려 준다. (형제라는 뜻)</span><em>위험</em></button>
      <button class="opt" data-key data-w="dor"><b>2</b><span>‘도르’를 알려 준다. (아침 점호 구령)</span><em>무난</em></button>
    </div>`);
  on('[data-w]', el => {
    s.gaveKaranToTeo = el.dataset.w === 'karan';
    s.seleKaran = true;
    nightScene('셀레 열차 · 기록칸', `${dlg('teo', DLG.seleAnswer.text)}
      <p class="sys">[단어장] 셀레어 ‘카란’은 ‘빚’. 내일 음차 선택지에 경고가 붙는다.${s.gaveKaranToTeo ? ' 테오가 무르어 ‘카란’의 뜻을 알게 됐다.' : ''}</p>
      ${wordCard(s)}
      <div class="row"><span></span><button class="btn primary" id="next">열차에서 내린다</button></div>`);
    on('#next', night);
  });
}

/* ───────── 3일차 아침 ───────── */
function morning(): void {
  clearTimer();
  render(`${hud(s, DLG.morningSys)}
    ${stage(s, { morning: true, sweep: true })}
    <section class="panel">
      <p class="sys">[연출] 깨진 돔 사이로 해안 안개가 흘러든다. 카메라가 탁상 깃대와 바닥의 국경선을 훑고 테이블 정면으로 돌아온다.</p>
      <p class="meta">깃대 높이가 진영의 긴장도다. 지금 무르 ${s.flagMur}칸, 셀레 ${s.flagSele}칸.</p>
      <div class="row"><span></span><button class="btn primary" id="next">협상을 시작한다</button></div>
    </section>`);
  on('#next', negotiate);
}

function negotiate(): void {
  const L = DLG.hakanLine;
  const a = available(s);
  const deep = s.karan >= 3;
  const order: Method[] = ['SOUND', 'LITERAL', 'SOFT', 'TWIST'];
  const opts = order.map((m, i) => {
    const info = METHOD_INFO[m];
    const ok = a[m];
    const warn = m === 'SOUND' && s.seleKaran ? '<span class="warn"> · 셀레어로 ‘빚’으로 들린다</span>' : '';
    const text = ok ? esc(translation(m, deep)) : `🔒 잠김: ‘카란’의 ${info.need}을 알아야 열린다`;
    return `<button class="opt" data-key data-m="${m}" ${ok ? '' : 'disabled'}><b>${i + 1} ${info.name}</b><span>“${text}”${ok ? warn : ''}</span><em>${info.need}</em></button>`;
  }).join('');
  render(`${hud(s, DLG.morningSys)}
    ${stage(s, { bubble: `<small>무르어 · 들은 그대로</small>“${esc(L.pre)}<u>${L.word}</u>${esc(L.post)}”` })}
    <section class="panel">
      <div class="row"><h2>셀레어로 어떻게 옮길까?</h2>
        <div class="timer">남은 시간 <span class="bar"><i id="bar"></i></span> <span id="left">10초</span></div></div>
      ${wordCard(s)}
      <div class="opts">${opts}</div>
    </section>`, '.opt:not(:disabled)');
  on('[data-m]', el => resolve(el.dataset.m as Method));
  stopTimer = countdown(10, app.querySelector('#bar')!, app.querySelector('#left')!, () => { s.timedOut = true; resolve('SOUND'); });
}

function resolve(m: Method): void {
  clearTimer();
  s.method = m;
  const deep = m === 'SOFT' && s.karan >= 3;
  switch (m) {
    case 'SOUND': s.flagSele = clamp(s.flagSele + 1, 1); s.trustSele = clamp(s.trustSele - 1); break;
    case 'LITERAL': s.flagSele = clamp(s.flagSele + 1, 1); break;
    case 'SOFT': s.progress = clamp(s.progress + (deep ? 2 : 1)); if (deep) { s.trustSele = clamp(s.trustSele + 1); s.trustMur = clamp(s.trustMur + 1); s.flagMur = clamp(s.flagMur - 1, 1); } break;
    case 'TWIST': s.progress = clamp(s.progress + 2); s.doubt = clamp(s.doubt + (s.gaveKaranToTeo ? 2 : 1)); break;
  }
  const r = deep ? SOFT_DEEP : REACTION[m];
  render(`${hud(s, DLG.morningSys)}
    ${stage(s, { bubble: `<small>셀레어 · 오르시 특사</small>“${esc(r.orsi)}”`, bubbleSide: 'sele', tableWidth: tableWidth(s) })}
    <section class="panel">
      ${s.timedOut ? `<p class="sys">${esc(DLG.timeoutSys)}</p>` : ''}
      ${dlg('naru', translation(m, s.karan >= 3))}
      <p>${esc(r.scene)}</p>
      ${m === 'TWIST' && s.gaveKaranToTeo ? '<p class="sys">어젯밤 테오에게 ‘카란’의 뜻을 알려 줬다. 테오는 이 문장이 틀렸다는 걸 안다. 의심이 두 칸 올랐다.</p>' : ''}
      <div class="row"><span></span><button class="btn primary" id="next">3일차 회의록 보기</button></div>
    </section>`);
  on('#next', result);
}

/* ───────── 결과 ───────── */
function result(): void {
  const m = s.method!;
  const deep = m === 'SOFT' && s.karan >= 3;
  const r = deep ? SOFT_DEEP : REACTION[m];
  const where = s.visited.map(p => ({ depot: '환적 창고', mur: '무르 열차', sele: '셀레 열차' }[p])).join(', ') || '어디에도 가지 않음';
  const missed: string[] = [];
  if (s.karan < 2) missed.push('환적 창고는 통행증 없이 들를 수 있다. 송장에서 ‘카란’의 뜻을 찾을 수 있다.');
  if (s.karan < 3) missed.push('무르 열차의 도란이 내미는 수프를 받으면 ‘카란’의 함의를 들을 수 있다.');
  if (!s.seleKaran) missed.push('셀레 열차에 가면 테오가 셀레어 ‘카란’의 뜻을 알려 준다. 음차가 왜 위험한지 미리 알 수 있다.');
  render(`${hud(s, '3일차 회의록')}
    <section class="panel">
      <h2>3일차 회의록이 기록되었다</h2>
      <div class="result-grid">
        <div><b>통역 방식 (F_D3_KARAN)</b>${METHOD_INFO[m].name}${deep ? ' · 함의까지' : ''}${s.timedOut ? ' · 시간 초과' : ''}</div>
        <div><b>어젯밤 간 곳</b>${esc(where)}</div>
        <div><b>깃대 (무르 / 셀레)</b>${s.flagMur}칸 / ${s.flagSele}칸</div>
        <div><b>협상 진척 · 테오의 의심</b>${s.progress} / 5 · ${s.doubt} / 5</div>
      </div>
      <p><b>이 선택은 다시 돌아온다.</b> ${esc(r.later)}</p>
      ${missed.length ? `<p class="meta">이번에 몰랐던 것</p><ul>${missed.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="meta">이번에는 알 수 있는 것을 모두 알고 협상장에 들어갔다.</p>'}
      <div class="row"><span class="kbd">본편에서는 이 흐름이 7일 동안 이어지고, 결말이 넷으로 갈립니다.</span>
        <button class="btn primary" id="again">다른 밤을 보내 본다</button></div>
    </section>`);
  on('#again', () => { s = initialState(); night(); });
}
