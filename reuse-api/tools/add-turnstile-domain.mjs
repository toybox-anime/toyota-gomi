// ゆずりますのロボット確認（Turnstile）で使えるアドレスを足す。
//   node tools/add-turnstile-domain.mjs toybox-anime.github.io
// 先に npx wrangler login が要る（そのログインの鍵を使う）。
// 返ってくるウィジェットの情報には秘密の値が入っているので、画面には「足したアドレス」だけ出す。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SITEKEY = "0x4AAAAAAExf5RIFYt4U9_Bn";
const host = String(process.argv[2] || "").trim().toLowerCase();
if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) { console.error("使い方: node tools/add-turnstile-domain.mjs toybox-anime.github.io"); process.exit(1); }

const cfgDirs = [
  process.env.APPDATA && path.join(process.env.APPDATA, "xdg.config", ".wrangler", "config", "default.toml"),
  path.join(os.homedir(), ".config", ".wrangler", "config", "default.toml"),
  path.join(os.homedir(), ".wrangler", "config", "default.toml"),
].filter(Boolean);
const cfg = cfgDirs.find(f => fs.existsSync(f));
const tok = cfg && (fs.readFileSync(cfg, "utf8").match(/^oauth_token\s*=\s*"([^"]+)"/m) || [])[1];
if (!tok) { console.error("wrangler のログインが見つかりません。npx wrangler login をしてから、もう一度実行してください"); process.exit(1); }

const api = async (p, init = {}) => {
  const r = await fetch("https://api.cloudflare.com/client/v4" + p, { ...init, headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.success) throw new Error(`${r.status} ${(j.errors || []).map(e => e.message).join(" / ") || "error"}`);
  return j.result;
};

try {
  const accounts = await api("/accounts");
  let acct = null, w = null;
  for (const a of accounts) {
    try { w = await api(`/accounts/${a.id}/challenges/widgets/${SITEKEY}`); acct = a; break; } catch {}
  }
  if (!w) throw new Error("ウィジェット gomi-reuse が見つかりません");
  if (w.domains.includes(host)) { console.log(`もう入っています: ${w.domains.join(", ")}`); process.exit(0); }
  const domains = [...w.domains, host];
  const u = await api(`/accounts/${acct.id}/challenges/widgets/${SITEKEY}`, { method: "PUT",
    body: JSON.stringify({ name: w.name, domains, mode: w.mode }) });
  console.log(`足しました。今のアドレス: ${u.domains.join(", ")}`);
} catch (e) {
  console.error("できませんでした:", e.message);
  process.exit(1);
}
