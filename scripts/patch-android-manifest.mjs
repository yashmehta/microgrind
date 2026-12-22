// Ensure notification + exact-alarm permissions in the generated Android project.
// android/ is generated in CI (not committed), so this runs after `cap add android`.
import { readFileSync, writeFileSync } from 'node:fs';

const path = 'android/app/src/main/AndroidManifest.xml';
let xml = readFileSync(path, 'utf8');
const perms = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  // Auto-granted exact alarms; fine for a personal sideloaded APK (not Play Store).
  'android.permission.USE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
];
for (const perm of perms) {
  if (!xml.includes(perm)) {
    xml = xml.replace('</manifest>', `    <uses-permission android:name="${perm}" />\n</manifest>`);
    console.log('added', perm);
  }
}
writeFileSync(path, xml);
