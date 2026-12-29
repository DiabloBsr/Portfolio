// Reconstruit demo/collecte depuis le dépôt de Collecte (après `npm ci` dans celui-ci).
// Usage : node outils/construire-demo-collecte.mjs <chemin du dépôt collecte>
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = resolve(process.argv[2] ?? "../collecte");
if (!existsSync(join(source, "vite.config.ts"))) throw new Error(`Dépôt Collecte introuvable : ${source}`);
const sortie = fileURLToPath(new URL("../demo/collecte/", import.meta.url));
const construit = mkdtempSync(join(tmpdir(), "collecte-demo-"));

// Variables vides : elles priment sur un éventuel .env, la démo ne touche donc jamais la vraie base.
execSync(`npx vite build --base=./ --outDir "${construit}" --emptyOutDir`, { cwd: source, stdio: "inherit", env: { ...process.env, VITE_SUPABASE_URL: "", VITE_SUPABASE_KEY: "" } });

rmSync(join(sortie, "assets"), { recursive: true, force: true });
cpSync(join(construit, "assets"), join(sortie, "assets"), { recursive: true });

// Sans service worker (la démo reste une simple page) et sans l'assistant IA, qui a besoin d'un serveur.
const ajout = `<meta name="robots" content="noindex" />
    <style>.ai-card { display: none; }</style>
    <script src="./donnees-demo.js"></script>
  </head>`;
const html = readFileSync(join(construit, "index.html"), "utf8")
  .replace(/<link rel="manifest"[^>]*>/, "")
  .replace(/<script id="vite-plugin-pwa:register-sw"[^>]*><\/script>/, "")
  .replace("<title>Collecte — carnet de collecte de données</title>", "<title>Collecte (démo) — carnet de collecte de données</title>")
  .replace("</head>", ajout);
if (/registerSW|manifest\.webmanifest/.test(html)) throw new Error("Le service worker est resté dans la page.");
writeFileSync(join(sortie, "index.html"), html);
rmSync(construit, { recursive: true, force: true });
console.log("Démo reconstruite dans", sortie);
