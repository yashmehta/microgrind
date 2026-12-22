# MicroGrind Android APK (personal use)

The PWA at the repo root is unchanged and still served by GitHub Pages.
The APK is the same `index.html` wrapped with Capacitor, so reminders are
scheduled on-device via `@capacitor/local-notifications` and fire even when
the app is closed. No Play Store, no hosting cost.

## Get the APK
GitHub repo → **Actions** tab → latest **Build Android APK** run →
download the **MicroGrind-apk** artifact, unzip, install `app-debug.apk`
(allow "install unknown apps" for your browser/file manager when asked).

## First run
1. Open the app → Daily Reminders → **Allow Alerts** → allow notifications.
2. If asked, allow **Alarms & reminders** (exact alarms) for MicroGrind.
3. Recommended: Settings → Apps → MicroGrind → Battery → **Unrestricted**,
   so Android battery optimisation doesn't delay reminders.
4. Tap **Send Test Notification** to verify.

Reminder times are rescheduled automatically whenever they change in the app.
Note: the APK has its own local storage — enter the Firebase config and sign
in again inside the APK to sync with the PWA data.

## Rebuild
Every push to `main` builds a new APK in Actions (or run the workflow manually).
Install the new APK over the old one; data is kept.
