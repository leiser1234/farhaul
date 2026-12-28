// Saved games as files, to carry to another computer. Export asks where to put the file; import reads one back.
// A file holds one game: { game, version, time, note, data }. `data` is a snapshot from state.js, without the settings.
import { VERSION, clean } from './state.js';
export const GAME = 'far-haul';
// Browsers only open their file windows after a key or a mouse click. A controller button does not count.
export const mayAsk = () => navigator.userActivation ? navigator.userActivation.isActive : true;
// On claude.ai a page cannot write files itself; the site offers this instead. Anywhere else it stays empty.
let host = null; try { window.claude?.use?.('downloads').then(d => { host = d; }, () => { }); } catch { }
const two = n => String(n).padStart(2, '0');
export const fileName = (s, d = new Date(s.time)) => `far-haul-save-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`;
export function pack(s) { const { settings, ...data } = s.data; return JSON.stringify({ game: GAME, version: VERSION, time: s.time, note: s.note, data }); }

// Returns { ok, name, asked }: asked = the player chose the place. { ok: false } means they closed the window.
export async function exportSave(s) {
  const text = pack(s), name = fileName(s), blob = new Blob([text], { type: 'application/json' });
  if (window.showSaveFilePicker) try {
    const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Far Haul saved game', accept: { 'application/json': ['.json'] } }] });
    const w = await h.createWritable(); await w.write(blob); await w.close(); return { ok: true, name: h.name, asked: true };
  } catch (e) { if (e.name === 'AbortError') return { ok: false }; if (!['SecurityError', 'NotAllowedError'].includes(e.name)) throw e; }
  if (host) { try { await host.save({ filename: name, data: text }); return { ok: true, name }; } catch { return { ok: false }; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { ok: true, name };
}

// Opens the file window. Resolves to the text of the file, or null if nothing was picked.
export const pickFile = () => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.txt,application/json,text/plain'; i.oncancel = () => res(null); i.onchange = async () => { const f = i.files[0]; if (!f) return res(null); if (f.size > 4e6) return res(''); try { res(await f.text()); } catch { res(''); } }; i.click(); });

// Every game found in a file, as { time, note, data }. Also reads farhaul-save.txt, the first way saves were moved (lines of localStorage.setItem).
export function unpack(text) {
  const out = [], add = o => { const data = clean(o?.data); if (data) out.push({ time: Number.isFinite(o.time) ? o.time : Date.now(), note: String(o.note || 'Saved game').slice(0, 120), data }); };
  try { const o = JSON.parse(text); if (o?.game === GAME) add(o); return out; } catch { }
  const str = '"(?:[^"\\\\]|\\\\.)*"'; for (const m of String(text).matchAll(new RegExp(`localStorage\\.setItem\\((${str}),(${str})\\)`, 'g'))) try { if (JSON.parse(m[1]).startsWith('space-robot-slot-')) add(JSON.parse(JSON.parse(m[2]))); } catch { }
  return out;
}
