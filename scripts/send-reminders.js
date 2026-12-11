const admin = require('firebase-admin');

admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
});

const db = admin.firestore();
const messaging = admin.messaging();

function getLocalHHMM(date, timezone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(date);
  const h = parts.find(p => p.type === 'hour').value;
  const m = parts.find(p => p.type === 'minute').value;
  return `${h === '24' ? '00' : h}:${m}`;
}

function withinWindow(localHHMM, reminderHHMM, windowMin = 5) {
  const toMin = t => parseInt(t.split(':')[0]) * 60 + parseInt(t.split(':')[1]);
  const diff = toMin(localHHMM) - toMin(reminderHHMM);
  return diff >= 0 && diff < windowMin;
}

async function main() {
  const now = new Date();
  const usersSnap = await db.collection('users').get();

  const sends = [];

  for (const doc of usersSnap.docs) {
    const data = doc.data();
    const { fcmToken, timezone, state } = data;
    if (!fcmToken || !timezone || !state?.reminders) continue;

    const localHHMM = getLocalHHMM(now, timezone);
    const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(now);

    const types = [];
    if (withinWindow(localHHMM, state.reminders.desk)) types.push('desk');
    if (withinWindow(localHHMM, state.reminders.evening)) types.push('evening');

    for (const type of types) {
      const sentKey = `sent_${todayKey}_${type}`;
      if (data[sentKey]) continue;

      const body = type === 'desk'
        ? 'Time for your desk mobility reset. Five minutes beats zero.'
        : 'Evening session ready. Fifteen minutes, no negotiation.';

      sends.push(
        messaging.send({
          token: fcmToken,
          notification: { title: 'MicroGrind', body },
          webpush: {
            notification: {
              icon: 'https://yashmehta.github.io/microgrind/icon-192.png',
              vibrate: [100, 50, 100]
            }
          }
        })
        .then(() => db.collection('users').doc(doc.id).set({ [sentKey]: true }, { merge: true }))
        .catch(err => {
          if (err.code === 'messaging/registration-token-not-registered') {
            return db.collection('users').doc(doc.id).update({ fcmToken: admin.firestore.FieldValue.delete() });
          }
          console.error(`Send failed for ${doc.id}:`, err.message);
        })
      );
    }
  }

  await Promise.all(sends);
  console.log(`Users: ${usersSnap.size}, Sends: ${sends.length}`);
}

main().catch(err => { console.error(err); process.exit(1); });
