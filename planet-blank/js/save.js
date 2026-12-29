const KEY = 'planet-blank-1';
const pipe = async (a, S) => new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(S)).arrayBuffer());
export const pack = async a => { const z = await pipe(a, new CompressionStream('gzip')); let s = ''; for (let i = 0; i < z.length; i += 8192) s += String.fromCharCode(...z.subarray(i, i + 8192)); return btoa(s); };
export const unpack = s => pipe(Uint8Array.from(atob(s), c => c.charCodeAt(0)), new DecompressionStream('gzip'));
export async function toText(state, peel) { return JSON.stringify({ s: { ...state, last: Date.now() }, p: await pack(peel.serialize()) }); }
export async function fromText(t) { const o = JSON.parse(t); if (!o.s || o.s.v !== 1 || typeof o.p !== 'string') throw Error('Kein Spielstand'); return { s: o.s, p: await unpack(o.p) }; }
export async function save(state, peel) { try { localStorage.setItem(KEY, await toText(state, peel)); return true; } catch { return false; } }
export async function load() { try { const t = localStorage.getItem(KEY); return t ? await fromText(t) : null; } catch { return null; } }
export const wipe = () => { try { localStorage.removeItem(KEY); } catch { /* kein Speicher */ } };
