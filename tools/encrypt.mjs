// Verschlüsselt die persönlichen Botschaften für index.html.
//
//   node tools/encrypt.mjs <people.json> <tokens.json>
//
// people.json: { "<kürzel>": { name, hi, msg, ... }, ... }   (privat, nicht ins Repo!)
// tokens.json: { "<kürzel>": "<geheimer Link-Code>" }      (wird bei Bedarf ergänzt, privat)
//
// Jede Botschaft wird mit AES-GCM verschlüsselt. Der Schlüssel wird per PBKDF2 aus dem
// Link-Code abgeleitet, der nur im persönlichen Link steht (…/xmas/#<code>).
// Im Repo landen nur Prüf-IDs und Chiffretext, keine Namen und keine Texte.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";

const [peoplePath, tokensPath] = process.argv.slice(2);
if (!peoplePath || !tokensPath) { console.error("Aufruf: node tools/encrypt.mjs <people.json> <tokens.json>"); process.exit(1); }

const SALT = "swen-xmas-2026", ITER = 150000;
const enc = new TextEncoder();
const b64 = (buf) => Buffer.from(buf).toString("base64");
const hex = (buf) => Buffer.from(buf).toString("hex");
const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(14)), (x) => ALPHA[x % ALPHA.length]).join("");

const people = JSON.parse(readFileSync(peoplePath, "utf8"));
const tokens = existsSync(tokensPath) ? JSON.parse(readFileSync(tokensPath, "utf8")) : {};

const vault = {};
for (const [slug, person] of Object.entries(people)) {
  tokens[slug] ||= newToken();
  const token = tokens[slug];
  const id = hex(await crypto.subtle.digest("SHA-256", enc.encode("id:" + token))).slice(0, 16);
  const base = await crypto.subtle.importKey("raw", enc.encode(token), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: enc.encode(SALT), iterations: ITER, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(person)));
  vault[id] = [b64(iv), b64(ct)];
}
writeFileSync(tokensPath, JSON.stringify(tokens, null, 2));

const html = readFileSync("index.html", "utf8");
const start = "/*VAULT*/", end = "/*/VAULT*/";
const a = html.indexOf(start), b = html.indexOf(end);
if (a < 0 || b < 0) { console.error("VAULT-Markierung in index.html fehlt"); process.exit(1); }
writeFileSync("index.html", html.slice(0, a + start.length) + JSON.stringify(vault) + html.slice(b));

for (const [slug, token] of Object.entries(tokens)) if (people[slug]) console.log(`${(people[slug].name || slug).padEnd(18)} https://swenfx.github.io/xmas/#${token}`);
