// Copy the PWA (served from repo root by GitHub Pages) into www/ for Capacitor.
// Root index.html stays the single source of truth; www/ is generated, never edited.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www', { recursive: true });
for (const f of ['index.html', 'manifest.json', 'sw.js', 'firebase-messaging-sw.js', 'icon-192.png', 'icon-512.png']) {
  if (existsSync(f)) { cpSync(f, `www/${f}`); console.log('copied', f); }
}
