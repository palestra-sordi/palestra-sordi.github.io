// Vista Cronometro, due schede: cronometro con giri (come quello dell'iPhone) e timer per il recupero. Lo stato vive nel modulo e si basa sull'ora
// (Date.now), quindi continua mentre sei in un'altra vista: la seduta in corso resta aperta e non si ferma niente.
// Il timer suona e vibra alla fine ovunque tu sia, e la voce della barra mostra il tempo che manca.
import { mmss, mmssCent, classiGiri } from '../logica.js';

const crono = { inizio: 0, accumulato: 0, va: false, giri: [] }; // ms
const timer = { fine: 0, resto: 0, va: false, durata: 90000 };
// Salvati sul telefono: ricaricando l'app si riparte da dove eri (sono orari, quindi il tempo trascorso intanto conta).
const KEY = 'palestra.cronometro';
let scheda = 'crono'; // o 'timer'
const salva = () => { try { localStorage.setItem(KEY, JSON.stringify({ crono, timer, scheda })) } catch {} };
try { const x = JSON.parse(localStorage.getItem(KEY)); if (x) { Object.assign(crono, x.crono); Object.assign(timer, x.timer); if (x.scheda === 'timer') scheda = 'timer' } } catch {}
// timer finito ad app chiusa: si azzera senza suonare (il suono partirebbe all'apertura, fuori tempo)
if (timer.va && timer.fine <= Date.now()) { timer.va = false; timer.resto = 0; salva() }
const PRESET = [30, 60, 90, 120, 150, 180];
let el = null, tic = null, raf = 0;

const ora = () => Date.now();
const passato = () => crono.accumulato + (crono.va ? ora() - crono.inizio : 0);
const giroOra = () => passato() - (crono.giri.at(-1)?.tot || 0);
const manca = () => timer.va ? Math.max(0, timer.fine - ora()) : timer.resto;
const mostra = () => timer.va || timer.resto ? manca() : timer.durata; // fermo: la durata scelta
const mmssSu = ms => mmss(ms + 999); // il timer mostra 0:01 fino all'ultimo istante, non 0:00

let audio = null;
function suona() {
  navigator.vibrate?.([400, 150, 400, 150, 400]);
  try {
    audio ||= new AudioContext();
    for (let i = 0; i < 3; i++) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.35;
      o.frequency.value = 880; g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.3);
    }
  } catch {}
}

function aggiorna() {
  if (timer.va && manca() === 0) { timer.va = false; timer.resto = 0; salva(); suona(); disegna() }
  const voce = document.querySelector('[data-vista="cronometro"] .etichetta');
  if (voce) voce.textContent = timer.va ? mmssSu(manca()) : crono.va ? mmss(passato()) : 'Cronometro';
  if (el && !el.hidden) {
    const t = el.querySelector('#tm-tempo');
    if (t) t.textContent = mmssSu(mostra());
  }
  if (!crono.va && !timer.va) { clearInterval(tic); tic = null; lock?.release().catch(() => {}); lock = null; disegna() }
}
// Schermo acceso finché qualcosa corre: a schermo spento il telefono rallenta i timer e il suono arriverebbe in ritardo.
let lock = null;
const tieniAcceso = () => { if (!lock || lock.released) navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {}) };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && tic) tieniAcceso() });
const avvia = () => { tic ||= setInterval(aggiorna, 100); tieniAcceso(); aggiorna() };
if (crono.va || timer.va) avvia(); // ripreso dopo una ricarica: la barra mostra il tempo e il timer suona anche senza aprire la vista

// Le cifre con i centesimi scorrono a ogni fotogramma, solo mentre si vedono; al resto basta il giro da 100 ms.
function scorri() {
  cancelAnimationFrame(raf);
  if (!el || el.hidden || scheda !== 'crono') return;
  const c = el.querySelector('#cr-tempo'), g = el.querySelector('#cr-giro');
  if (c) { c.textContent = mmssCent(passato()); c.classList.toggle('lungo', c.textContent.length > 8) }
  if (g) g.textContent = mmssCent(giroOra());
  if (crono.va) raf = requestAnimationFrame(scorri);
}

const vistaCrono = () => {
  const p = passato(), classi = classiGiri(crono.giri);
  return `<div class="cr-tempo" id="cr-tempo" role="timer">${mmssCent(p)}</div>
  <div class="cr-tasti">
    <button class="tondo" data-cr="${crono.va || !p ? 'giro' : 'azzera'}" ${crono.va || p ? '' : 'disabled'}>${crono.va || !p ? 'Giro' : 'Azzera'}</button>
    <button class="tondo ${crono.va ? 'ferma' : 'via'}" data-cr="via">${crono.va ? 'Interrompi' : 'Avvia'}</button>
  </div>
  ${crono.va || p ? `<ol class="cr-giri" reversed><li><span>Giro ${crono.giri.length + 1}</span><span id="cr-giro">${mmssCent(giroOra())}</span></li>${
    crono.giri.map((g, i) => `<li class="${classi[i]}"><span>Giro ${i + 1}</span><span>${mmssCent(g.parz)}</span></li>`).reverse().join('')}</ol>` : ''}`;
};

const vistaTimer = () => `<div class="cr-tempo" id="tm-tempo" role="timer">${mmssSu(mostra())}</div>
  <div class="cr-tasti">
    <button class="tondo" data-tm="azzera" ${timer.va || timer.resto ? '' : 'disabled'}>Azzera</button>
    <button class="tondo ${timer.va ? 'ferma' : 'via'}" data-tm="via">${timer.va ? 'Pausa' : timer.resto ? 'Riprendi' : 'Avvia'}</button>
  </div>
  <div class="cr-preset">${PRESET.map(s => `<button class="chip${timer.durata === s * 1000 ? ' scelto' : ''}" data-tm-durata="${s}">${s < 60 ? s + '"' : s % 60 ? `${Math.floor(s / 60)}'${s % 60}"` : s / 60 + "'"}</button>`).join('')}</div>
  <p class="secondario">Alla fine suona e vibra anche se sei nella seduta. Lo schermo resta acceso finché il tempo corre.</p>`;

function disegna() {
  if (!el || el.hidden) return;
  const tab = (id, nome) => `<button role="tab" aria-selected="${scheda === id}" data-scheda="${id}">${nome}</button>`;
  el.innerHTML = `<div class="tabs" role="tablist" aria-label="Cronometro o timer">${tab('crono', 'Cronometro')}${tab('timer', 'Timer')}</div>
    ${scheda === 'crono' ? vistaCrono() : vistaTimer()}`;
  scorri();
}

export function render(sezione) {
  el = sezione;
  disegna();
  el.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.scheda) {
      scheda = b.dataset.scheda;
    } else if (b.dataset.cr === 'via') {
      if (crono.va) { crono.accumulato = passato(); crono.va = false } else { crono.inizio = ora(); crono.va = true }
    } else if (b.dataset.cr === 'giro') {
      const tot = passato(); crono.giri.push({ tot, parz: tot - (crono.giri.at(-1)?.tot || 0) });
    } else if (b.dataset.cr === 'azzera') {
      Object.assign(crono, { accumulato: 0, va: false, giri: [] });
    } else if (b.dataset.tmDurata) {
      timer.durata = +b.dataset.tmDurata * 1000; Object.assign(timer, { va: false, resto: 0 });
    } else if (b.dataset.tm === 'via') {
      if (timer.va) { timer.resto = manca(); timer.va = false }
      else { audio ||= new AudioContext(); timer.fine = ora() + (timer.resto || timer.durata); timer.va = true } // l'audio si sblocca col tocco
    } else if (b.dataset.tm === 'azzera') {
      Object.assign(timer, { va: false, resto: 0 });
    } else return;
    salva();
    disegna();
    if (crono.va || timer.va) avvia(); else aggiorna();
  };
}
