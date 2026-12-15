// Encrypts dist/report.html for several users and writes site/index.html (login page + encrypted report).
//
// How it works:
//   - Each build makes a new random 256-bit key and encrypts the whole report with it (AES-256-GCM).
//   - For each user, that key is encrypted with a key derived from the user's password
//     (PBKDF2-SHA256, 600,000 iterations, per-user salt) and stored under a hash of the user name.
//   - The page holds no user names or passwords. Removing a user from the list and rebuilding
//     means their password no longer opens the page.
//
// Environment:
//   USUARIOS       JSON {"usuario": "contraseña", ...} (GitHub secret)
//   USUARIOS_CAMBIOS  optional JSON, same format: new users, or new passwords for some users of USUARIOS (the rest stay the same)
//   PAGE_PASSWORD  used only if USUARIOS is empty: a single user "inedit" with this password
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {webcrypto as crypto} from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ITER = 600000;
const enc = new TextEncoder();
const b64 = buf => Buffer.from(buf).toString('base64');
const S = crypto.subtle;

// ---- users
let users = {};
const raw = (process.env.USUARIOS || '').trim();
if (raw) {
  try { users = JSON.parse(raw); } catch (e) { throw new Error('El secret USUARIOS no es un JSON válido. Formato: {"usuario": "contraseña", ...}'); }
} else if (process.env.PAGE_PASSWORD) {
  users = {inedit: process.env.PAGE_PASSWORD};
  console.log('Sin secret USUARIOS: se usa un único usuario "inedit" con la contraseña PAGE_PASSWORD.');
}
const list = Object.entries(users).map(([u, p]) => [String(u).trim().toLowerCase(), String(p)]).filter(([u, p]) => u && p);
if (!list.length) throw new Error('No hay usuarios: crea el secret USUARIOS (o PAGE_PASSWORD).');
if (new Set(list.map(x => x[0])).size !== list.length) throw new Error('Hay usuarios repetidos en USUARIOS.');
// new users and password changes for single users, without having to rewrite the whole USUARIOS secret
// (the messages never name the user: the Action logs of a public repo are public)
const rawChanges = (process.env.USUARIOS_CAMBIOS || '').trim();
if (rawChanges) {
  let changes;
  try { changes = JSON.parse(rawChanges); } catch (e) { throw new Error('El secret USUARIOS_CAMBIOS no es un JSON válido. Formato: {"usuario": "contraseña nueva"}'); }
  let added = 0, changed = 0;
  for (const [u, p] of Object.entries(changes)) {
    const name = u.trim().toLowerCase(), user = list.find(x => x[0] === name);
    if (!name) throw new Error('USUARIOS_CAMBIOS contiene un usuario sin nombre.');
    if (typeof p !== 'string' || !p) throw new Error('USUARIOS_CAMBIOS contiene una contraseña vacía o no válida.');
    if (user) { user[1] = p; changed++; } else { list.push([name, p]); added++; }
  }
  console.log(`USUARIOS_CAMBIOS: ${added} usuario(s) añadido(s), ${changed} contraseña(s) cambiada(s).`);
}
const weak = list.filter(([, p]) => p.length < 12).length;

// ---- crypto helpers (same steps as the login page below)
const sha = async s => Buffer.from(await S.digest('SHA-256', enc.encode(s))).toString('hex');
const userId = u => sha('informe-ventas-inedit:user:' + u);
const userSalt = async u => Buffer.from(await S.digest('SHA-256', enc.encode('informe-ventas-inedit:salt:' + u))).subarray(0, 16);
async function wrapKey(u, p){
  const base = await S.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveKey']);
  return S.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: await userSalt(u), iterations: ITER}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt']);
}

const html = fs.readFileSync(path.join(ROOT, 'dist/report.html'));
const keyRaw = crypto.getRandomValues(new Uint8Array(32));
const key = await S.importKey('raw', keyRaw, 'AES-GCM', false, ['encrypt']);
const iv = crypto.getRandomValues(new Uint8Array(12));
const data = await S.encrypt({name: 'AES-GCM', iv}, key, html);
const access = {};
for (const [u, p] of list) {
  const wk = await wrapKey(u, p), wiv = crypto.getRandomValues(new Uint8Array(12));
  access[await userId(u)] = [b64(wiv), b64(await S.encrypt({name: 'AES-GCM', iv: wiv}, wk, keyRaw))];
}

// ---- login page
const asset = f => fs.readFileSync(path.join(ROOT, 'src/assets', f)).toString('base64');
const fonts = [400, 700].map(w => `@font-face{font-family:"Exo 2";font-weight:${w};src:url(data:font/woff2;base64,${asset(`Exo2-${w}.woff2`)}) format("woff2")}`).join('\n');
const page = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Informe de ventas</title>
<style>
${fonts}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f2f3f4;font-family:"Exo 2","Segoe UI",sans-serif;color:#3f3f3f;padding:16px}
form{background:#fff;border:1px solid rgba(0,37,120,.18);border-radius:16px;padding:40px 32px;width:100%;max-width:400px}
.logo{display:block;height:44px;width:auto;margin:0 auto 28px}
h1{color:#002578;font-size:24px;font-weight:700;text-align:center;margin:0 0 8px}
p{text-align:center;margin:0 0 24px;line-height:1.5}
label{display:block;font-size:14px;font-weight:700;color:#002578;margin:16px 0 6px}
input[type=text],input[type=password]{width:100%;font:inherit;font-size:16px;padding:12px;border:1px solid rgba(0,37,120,.35);border-radius:4px;color:#3f3f3f}
input:focus-visible,button:focus-visible{outline:2px solid #0076cb;outline-offset:2px}
.rem{display:flex;align-items:center;gap:8px;font-weight:400;color:#3f3f3f;margin-top:16px}
button{width:100%;margin-top:24px;font:inherit;font-size:16px;font-weight:700;padding:12px;border:0;border-radius:8px;background:#002578;color:#fff;cursor:pointer}
button[disabled]{opacity:.6;cursor:wait}
.auto form{visibility:hidden}
.err{color:#c8102e;font-weight:700;margin:16px 0 0;min-height:1.5em}
</style></head><body>
<form id="f" autocomplete="on">
<img class="logo" src="data:image/png;base64,${asset('fiery-inedit_logo.png')}" alt="Fiery Inèdit">
<h1>Informe de ventas</h1>
<p>Informe comercial interno de Fiery Inèdit. Introduce tu usuario y tu contraseña.</p>
<label for="u">Usuario</label><input id="u" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required>
<label for="p">Contraseña</label><input id="p" type="password" autocomplete="current-password" required>
<label class="rem"><input id="r" type="checkbox" checked> Recordarme en este equipo</label>
<button id="b" type="submit">Entrar</button>
<p class="err" id="e" role="alert"></p>
</form>
<script>
(() => {
const ACCESS = ${JSON.stringify(access)};
const DATA = ${JSON.stringify([b64(iv), b64(data)])};
const ITER = ${ITER}, LS = 'informe-acceso', DAYS = 30;
const S = crypto.subtle, enc = new TextEncoder();
const unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function open(id, wrapRaw, remember){
  const a = ACCESS[id]; if (!a) throw 0;
  const wk = await S.importKey('raw', wrapRaw, 'AES-GCM', false, ['decrypt']);
  const k = await S.importKey('raw', await S.decrypt({name: 'AES-GCM', iv: unb(a[0])}, wk, unb(a[1])), 'AES-GCM', false, ['decrypt']);
  const html = new TextDecoder().decode(await S.decrypt({name: 'AES-GCM', iv: unb(DATA[0])}, k, unb(DATA[1])));
  if (remember) { try { localStorage.setItem(LS, JSON.stringify({id, k: btoa(String.fromCharCode(...wrapRaw)), exp: Date.now() + DAYS * 864e5})); } catch (x) {} }
  document.open(); document.write(html); document.close();
}
async function login(u, p){
  u = u.trim().toLowerCase();
  const id = hex(await S.digest('SHA-256', enc.encode('informe-ventas-inedit:user:' + u)));
  const salt = new Uint8Array(await S.digest('SHA-256', enc.encode('informe-ventas-inedit:salt:' + u))).slice(0, 16);
  const base = await S.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']);
  const wrapRaw = new Uint8Array(await S.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER}, base, 256));
  if (!ACCESS[id]) throw 0;
  return [id, wrapRaw];
}
const saved = (() => { try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); return s && s.exp > Date.now() ? s : null; } catch (e) { return null; } })();
// remembered session: open the report only once the login page has finished loading, otherwise the
// browser ignores document.open() and mixes the login page's styles into the report
if (saved) {
  document.documentElement.classList.add('auto');
  const go = () => open(saved.id, unb(saved.k)).catch(() => { document.documentElement.classList.remove('auto'); try { localStorage.removeItem(LS); } catch (e) {} });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, {once: true}); else go();
}
document.getElementById('f').addEventListener('submit', async ev => {
  ev.preventDefault();
  const b = document.getElementById('b'), e = document.getElementById('e');
  b.disabled = true; b.textContent = 'Comprobando…'; e.textContent = '';
  try {
    const remember = document.getElementById('r').checked;
    const [id, k] = await login(document.getElementById('u').value, document.getElementById('p').value);
    await open(id, k, remember);
  } catch (x) {
    b.disabled = false; b.textContent = 'Entrar'; e.textContent = 'Usuario o contraseña incorrectos';
  }
});
})();
</script>
</body></html>
`;
fs.mkdirSync(path.join(ROOT, 'site'), {recursive: true});
fs.writeFileSync(path.join(ROOT, 'site/index.html'), page);
fs.writeFileSync(path.join(ROOT, 'site/robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.rmSync(path.join(ROOT, 'dist/report.html'));
console.log(`Cifrado para ${list.length} usuario(s).` + (weak ? ` Aviso: ${weak} contraseña(s) con menos de 12 caracteres.` : ''));
