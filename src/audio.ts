// 소리. 녹음 파일 없이 Web Audio로 합성한다. 사운드 시트 ①·②의 ID를 함수 이름 옆에 적어 둔다.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let windNode: { stop: () => void } | null = null;

function ac(): AudioContext | null {
  if (muted) return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** 첫 클릭 때 오디오를 깨운다(브라우저 자동재생 제한). */
export function unlock(): void { ac(); }
export function isMuted(): boolean { return muted; }
export function setMuted(m: boolean): void {
  muted = m;
  if (m) stopWind();
  if (master) master.gain.value = m ? 0 : 0.6;
}

function noiseBuffer(c: AudioContext, sec: number): AudioBuffer {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * sec), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function env(g: GainNode, t: number, a: number, peak: number, r: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
}

function noiseHit(at: number, dur: number, freq: number, q: number, peak: number, type: BiquadFilterType = 'bandpass') {
  const c = ac(); if (!c || !master) return;
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, dur + 0.05);
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); env(g, c.currentTime + at, 0.003, peak, dur);
  src.connect(f).connect(g).connect(master);
  src.start(c.currentTime + at); src.stop(c.currentTime + at + dur + 0.05);
}

function tone(at: number, freq: number, dur: number, peak: number, type: OscillatorType = 'sine', detune = 0) {
  const c = ac(); if (!c || !master) return;
  const o = c.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = detune;
  const g = c.createGain(); env(g, c.currentTime + at, 0.01, peak, dur);
  o.connect(g).connect(master);
  o.start(c.currentTime + at); o.stop(c.currentTime + at + dur + 0.05);
}

/** SFX_01 벽시계 째깍. last가 참이면 마지막 3초라 더 크고 건조하게. */
export function tick(last = false): void {
  noiseHit(0, last ? 0.03 : 0.05, last ? 3800 : 2600, 8, last ? 0.5 : 0.22);
  tone(0, last ? 1900 : 1500, 0.04, last ? 0.12 : 0.05, 'triangle');
}

/** SFX_11 난로 불씨 ‘탁’. n번째일수록 조금 크게. */
export function crackle(n = 1): void {
  const p = 0.18 + n * 0.12;
  noiseHit(0, 0.06, 1800, 2, p);
  noiseHit(0.02, 0.03, 5000, 4, p * 0.6);
}

/** AMB_07 난로 바탕 소리(짧게 깔리는 숨소리). */
export function stoveBed(sec = 4): void {
  const c = ac(); if (!c || !master) return;
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, sec);
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + sec);
  src.connect(f).connect(g).connect(master); src.start(); src.stop(c.currentTime + sec);
}

/** SFX_12 국자로 냄비 가장자리 두 번(“먹어라”). */
export function ladle(): void {
  [0, 0.28].forEach(t => { tone(t, 1180, 0.35, 0.12, 'triangle'); tone(t, 2950, 0.2, 0.05, 'sine'); noiseHit(t, 0.02, 3000, 3, 0.15); });
}

/** SFX_04 펜 긁는 소리. 의심이 오르면 0.8초 끊겼다가 다시 시작한다. */
export function penStop(): void {
  const scratch = (at: number, dur: number) => {
    for (let t = 0; t < dur; t += 0.09) noiseHit(at + t, 0.07, 4200 + Math.random() * 1500, 3, 0.07);
  };
  scratch(0, 0.7);
  scratch(1.5, 0.5); // 0.7~1.5초 사이 0.8초 정적
}

/** SFX_03 탁상 깃대를 꽂는 소리. 4칸 이상이면 금속 고리 소리가 붙는다. */
export function flag(level: number): void {
  noiseHit(0, 0.08, 700, 3, 0.35);
  tone(0, 180, 0.12, 0.2, 'sine');
  if (level >= 4) tone(0.05, 2400, 0.4, 0.06, 'triangle');
}

/** SFX_05 무거운 테이블이 바닥을 긁는 소리. */
export function tableSlide(): void { noiseHit(0, 0.6, 260, 1.2, 0.18, 'lowpass'); }

/** 하칸이 지도통으로 탁자를 치는 소리. */
export function slam(): void { noiseHit(0, 0.18, 160, 1, 0.7, 'lowpass'); tone(0, 70, 0.25, 0.45); }

/** SFX_10 대표 퇴장: 의자를 뒤로 미는 소리 뒤 정적. */
export function walkout(): void { noiseHit(0, 0.5, 420, 2, 0.4); noiseHit(0.45, 0.25, 300, 2, 0.25); }

/** SFX_14 연결부 철판 발소리. */
export function step(): void { noiseHit(0, 0.07, 900, 4, 0.3); tone(0, 210, 0.08, 0.12, 'square'); }

/** SFX_15 도란이 냄비를 일부러 크게 다루는 소리. */
export function potClang(): void { [0, 0.12, 0.31].forEach(t => { tone(t, 840 + Math.random() * 200, 0.3, 0.14, 'triangle'); noiseHit(t, 0.03, 2500, 2, 0.2); }); }

/** UI_01 통역 방식 선택음. 거짓말에 가까울수록 끝이 깔끔하지 않다. */
export function methodSound(m: 'SOUND' | 'LITERAL' | 'SOFT' | 'TWIST'): void {
  const A = 440;
  if (m === 'LITERAL') tone(0, A, 0.5, 0.16);
  if (m === 'SOFT') [A, A * 1.25, A * 1.5].forEach(f => tone(0, f, 0.7, 0.07));
  if (m === 'TWIST') { [A, A * 1.25].forEach(f => tone(0, f, 0.6, 0.07)); tone(0, A * 1.5, 0.6, 0.07, 'sine', -45); }
  if (m === 'SOUND') { tone(0, A, 0.1, 0.14); tone(0.14, A, 0.1, 0.14); }
}

// ── BGM_03 나루의 테마: 피리 ‘레-파-솔-라’, 손풍금 ‘솔-파-미-레’ ──
const N = { D: 293.66, E: 329.63, Eb: 311.13, F: 349.23, G: 392.0, A: 440.0 };
function flute(at: number, f: number, dur: number) {
  const c = ac(); if (!c || !master) return;
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
  const lfo = c.createOscillator(); lfo.frequency.value = 5; const lg = c.createGain(); lg.gain.value = 4;
  lfo.connect(lg).connect(o.frequency);
  const g = c.createGain(); const t = c.currentTime + at;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.08); g.gain.setValueAtTime(0.11, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  noiseHit(at, dur * 0.6, f * 2, 6, 0.02); // 숨소리
}
function accordion(at: number, f: number, dur: number) {
  const c = ac(); if (!c || !master) return;
  const t = c.currentTime + at;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.06); g.gain.setValueAtTime(0.045, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  lp.connect(g).connect(master);
  [-7, 7].forEach(dt => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); });
}

export type ThemeVar = 'full' | 'fluteOnly' | 'together' | 'detuned' | 'broken' | 'accordionSolo';
/** 장면과 결말에 따라 같은 두 마디를 다르게 연주한다(사운드 시트 ① BGM_03·BGM_04). */
export function theme(v: ThemeVar = 'full'): void {
  const q = 0.42;
  const up = [N.D, N.F, N.G, N.A];
  const down = v === 'detuned' ? [N.G, N.F, N.Eb, N.D] : [N.G, N.F, N.E, N.D];
  if (v === 'full') { up.forEach((f, i) => flute(i * q, f, q * 1.1)); down.forEach((f, i) => accordion(1.9 + i * q, f, q * 1.1)); }
  if (v === 'fluteOnly') up.forEach((f, i) => flute(i * q, f, q * 1.1));
  if (v === 'together' || v === 'detuned') {
    up.forEach((f, i) => flute(i * q, f, q * 1.1)); down.forEach((f, i) => accordion(1.9 + i * q, f, q * 1.1));
    down.forEach((f, i) => flute(1.9 + i * q, f * 2, q * 1.1));
  }
  if (v === 'broken') { up.forEach((f, i) => flute(i * q, f, q * 1.1)); accordion(1.9, N.G, q); }
  if (v === 'accordionSolo') { up.forEach((f, i) => accordion(i * q, f, q * 1.1)); down.forEach((f, i) => accordion(1.9 + i * q, f, q * 1.1)); }
}

/** AMB_09 연결부 바람: 4초 주기로 세졌다 잦아든다. 반환값으로 멈춘다. */
export function wind(): () => void {
  const c = ac(); if (!c || !master) return () => {};
  stopWind();
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 4); src.loop = true;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 0.7;
  const g = c.createGain(); g.gain.value = 0.0;
  const lfo = c.createOscillator(); lfo.frequency.value = 0.25; const lg = c.createGain(); lg.gain.value = 0.12;
  const base = c.createConstantSource(); base.offset.value = 0.13;
  lfo.connect(lg).connect(g.gain); base.connect(g.gain);
  src.connect(f).connect(g).connect(master);
  src.start(); lfo.start(); base.start();
  const stop = () => { try { src.stop(); lfo.stop(); base.stop(); } catch { /* 이미 멈춤 */ } };
  windNode = { stop };
  return stop;
}
function stopWind() { windNode?.stop(); windNode = null; }

// ── 음성: 가상 언어 말소리(사운드 시트 ② 음성 가이드). 녹음 대신 인물마다 다른 음높이·음색의 짧은 음절 소리로 낸다. ──
type Voice = { f: number; wave: OscillatorType; syl: number; vol: number; lp: number; drift: number };
const VOICES: Record<string, Voice> = {
  hakan: { f: 105, wave: 'square', syl: 0.15, vol: 0.09, lp: 900, drift: -0.15 },   // 낮고 굵게, 끝을 누른다
  orsi: { f: 250, wave: 'triangle', syl: 0.09, vol: 0.09, lp: 2600, drift: 0.12 },  // 매끄럽게, 끝을 올린다
  teo: { f: 300, wave: 'sine', syl: 0.08, vol: 0.08, lp: 2400, drift: 0 },          // 작고 건조하게
  doran: { f: 150, wave: 'sawtooth', syl: 0.11, vol: 0.06, lp: 1100, drift: -0.05 }, // 낮고 둥글게
  naru: { f: 270, wave: 'triangle', syl: 0.09, vol: 0.08, lp: 2200, drift: 0.05 },
};
let voiceUntil = 0;
/** 대사 한 줄을 말소리로. 글자 수에 비례하되 최대 2.4초. 이미 말하는 중이면 이어서 말한다. */
export function speak(who: string, text: string, delay = 0): number {
  const c = ac(); if (!c || !master) return 0;
  const v = VOICES[who]; if (!v) return 0;
  const chars = [...text.replace(/[()（）]/g, '')].filter(ch => /[가-힣A-Za-z0-9.,!?…]/.test(ch));
  let t = Math.max(c.currentTime + delay, voiceUntil);
  const end = t + 2.4;
  let n = 0;
  for (const ch of chars) {
    if (t > end) break;
    if (/[.,!?…]/.test(ch)) { t += v.syl * 1.6; continue; }
    const prog = n / Math.max(chars.length, 1);
    const f = v.f * (1 + v.drift * prog) * (0.94 + Math.random() * 0.12);
    const o = c.createOscillator(); o.type = v.wave; o.frequency.value = f;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = v.lp;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v.vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + v.syl * 0.9);
    o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + v.syl);
    t += v.syl; n++;
  }
  voiceUntil = t + 0.15;
  return t - c.currentTime;
}
export function hush(): void { voiceUntil = 0; }
