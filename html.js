// Aiuti per scrivere HTML. Testo dell'utente dentro innerHTML: sempre passato da esc (anche dentro attributi tra '…' o "…").
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => MAP[c]);

const pad = n => String(n).padStart(2, '0');
const cap = s => s[0].toUpperCase() + s.slice(1);
const at = iso => new Date(iso + 'T12:00:00');
// Data locale del telefono (Europe/Rome), YYYY-MM-DD
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// "Venerdì 30 ottobre" (titoli) e "Ven 30/10" (elenchi)
export const dataLunga = iso => cap(at(iso).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }));
export const dataBreve = iso => { const d = at(iso); return cap(d.toLocaleDateString('it-IT', { weekday: 'short' }).replace('.', '')) + ' ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1) };
export const plurale = (n, uno, molti) => n + ' ' + (n === 1 ? uno : molti);

export const SVG_GIU = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
export const SVG_INFO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16v.5"/></svg>';
// Riscaldamento e defaticamento ({name, dose, why}): riga che si apre (seduta e Piano).
export const lista = (titolo, xs) => !xs?.length ? '' : `<details class="riga-det"><summary class="riga"><span class="t"><strong>${titolo}</strong>
  <span>${plurale(xs.length, 'esercizio', 'esercizi')}</span></span>${SVG_GIU}</summary><ul class="elenco">${xs.map(w =>
  `<li><strong>${esc(w.name)}</strong> · ${esc(w.dose)}${String(w.why ?? '').trim() ? `<small>${esc(w.why)}</small>` : ''}</li>`).join('')}</ul></details>`;
