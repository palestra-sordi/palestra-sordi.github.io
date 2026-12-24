// Vista Piano: fase in corso, i giorni del programma (da leggere senza iniziare una seduta) e gli obiettivi.
// Il resto sta in Archivio.
import { weekOf } from '../logica.js';
import { esc, today, plurale, lista, SVG_GIU, SVG_INFO } from '../html.js';

const dm = iso => `${+iso.slice(8, 10)}/${+iso.slice(5, 7)}`;
const ARCHIVIO = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/></svg>';
const FRECCIA = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

function fase(P) {
  const n = Math.min(Math.max(weekOf(P.start, today()) || 1, 1), P.weeks);
  const seg = Array.from({ length: P.weeks }, (_, i) => `<div class="wkseg${i + 1 === n ? ' ora' : ''}"><i></i><span>${i + 1}</span></div>`).join('');
  return `<section class="fase"><div class="sez">Fase in corso</div><div class="nome">${esc(P.name)}</div>
    <div>Settimana <b>${n} di ${esc(P.weeks)}</b> · dal ${dm(P.start)} al ${dm(P.end)}</div>
    <div class="segmenti" role="img" aria-label="Settimana ${n} di ${esc(P.weeks)}">${seg}</div>
    <div class="regola">Esercizi fissi fino al ${dm(P.end)}: cambiano solo i carichi, secondo i criteri.</div></section>`;
}

// Un giorno: esercizi con dose, promemoria e istruzioni, raggruppati per blocco come in seduta.
function giorno(k, D) {
  let prev = null;
  const es = D.items.map(i => {
    const sez = i.block !== prev ? `<div class="sez">${esc(i.block)}</div>` : '';
    prev = i.block;
    const dose = [`${i.sets} × ${i.reps}`, i.load !== '–' && i.load, i.rest && 'recupero ' + i.rest].filter(Boolean).map(esc).join(' · ');
    return sez + `<div class="es"><strong>${esc(i.name)}</strong><span>${dose}</span>` +
      (i.tip ? `<div class="tip">${SVG_INFO}<span>${esc(i.tip)}</span></div>` : '') +
      (i.how ? `<details class="istruzioni"><summary>Istruzioni</summary><p>${esc(i.how)}</p></details>` : '') + '</div>';
  }).join('');
  return `<details class="riga-det"><summary class="riga"><span class="t"><strong>Giorno ${esc(k)} · ${esc(D.sub || D.title)}</strong>
    <span>${plurale(D.items.length, 'esercizio', 'esercizi')}</span></span>${SVG_GIU}</summary><div class="corpo">${es}</div></details>`;
}
const giorni = P => '<h2 class="sez">I giorni del programma</h2>' + lista('Riscaldamento', P.warmup) +
  Object.keys(P.days).sort().map(k => giorno(k, P.days[k])).join('') + lista('Defaticamento', P.cooldown);

const clamp = x => Math.min(1, Math.max(0, x));
function obiettivo(g) {
  if (g.expected === false) return `<div class="card tratteggio"><h3>${esc(g.title)}</h3><div class="when">${esc(g.when)}</div></div>`;
  const bar = [g.startNum, g.nowNum, g.targetNum].every(x => x != null) && g.targetNum !== g.startNum
    ? `<div class="barra"><i style="width:${Math.round(clamp((g.nowNum - g.startNum) / (g.targetNum - g.startNum)) * 100)}%"></i></div>` : '';
  return `<div class="card"><h3>${esc(g.title)}</h3>
    <div class="nums"><div><span>PARTENZA</span><b>${esc(g.start)}</b></div><div><span>ADESSO</span><b class="ora">${esc(g.now)}</b></div><div><span>OBIETTIVO</span><b>${esc(g.target)}</b></div></div>
    ${bar}<div class="when">${esc(g.when)}</div></div>`;
}

export function render(el, state, actions) {
  const d = state.data, goals = d.goals?.[d.currentProgram] || [];
  el.innerHTML = '<h1>Piano</h1>' + fase(d.program.current) + giorni(d.program.current) + '<h2 class="sez">Obiettivi di questa fase</h2>' +
    (goals.length ? goals.slice().sort((a, b) => a.pos - b.pos).map(obiettivo).join('')
      : '<p class="secondario">Gli obiettivi di questa fase arrivano con la prossima revisione.</p>') +
    `<button class="riga" id="vai-archivio">${ARCHIVIO}<span class="t"><strong>Archivio</strong><span>Regole, note, modifiche, programmi precedenti</span></span>${FRECCIA}</button>`;
  el.querySelector('#vai-archivio').addEventListener('click', () => actions.show('archivio'));
}
