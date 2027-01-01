// Assemble la fonction Supabase en un seul fichier, à coller dans le tableau de bord.
// Lancer après tout changement de js/logic.js, js/reminders.js ou de ce dossier : node tools/build-push.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const plain = (p) => read(p).replace(/^import .*\n/gm, '').replace(/^export /gm, '');
const dir = 'supabase/functions/dr-push/';
const out = ['// @ts-nocheck', '// FICHIER GÉNÉRÉ par tools/build-push.mjs : ne pas modifier ici.', read(dir + 'server.ts'),
  plain(dir + 'webpush.js'), plain('js/logic.js'), plain('js/reminders.js')].join('\n');
// Les constantes partagées doivent exister avant le premier appel : le serveur démarre en dernier.
const at = out.indexOf('Deno.serve(');
const end = out.indexOf('\n});\n', at) + 5;
writeFileSync(new URL('../' + dir + 'index.ts', import.meta.url), out.slice(0, at) + out.slice(end) + '\n' + out.slice(at, end));
