const admin = require('firebase-admin');

const DESK_LINES = [
  "Your spine currently resembles a question mark. Five minutes will fix it.",
  "Five minutes of mobility work: significantly cheaper than physiotherapy.",
  "Your hip flexors have been in that chair longer than you have.",
  "The meeting that just ended will not remember you. Your back will.",
  "Thoracic stiffness is optional. Standing up is free.",
  "Your chair is comfortable. That is the trap.",
  "Blood is meant to circulate. Help it out.",
  "Every hour seated is a vote for future physiotherapy bills.",
  "Your glutes have forgotten their purpose. Remind them.",
  "The deadline can wait. Your intervertebral discs cannot.",
  "Mobility is the currency of longevity. You can afford five minutes.",
  "Stretch now or regret it at 50. That is not a threat, it is arithmetic.",
  "Three screens, zero movement. Time to fix one of those.",
  "A standing ovation for anyone who stands right now.",
  "Five minutes of movement is worth more than twenty of scrolling.",
  "Your body sent a message. This is the reply.",
  "Your posture is a slow investment. Time to compound.",
  "You survived the morning. Now make the afternoon survivable.",
  "The desk will be there when you return. So will the work.",
  "Your neck is at 47 degrees. That is 47 degrees too many.",
  "Atomic Habits rule: make the daily minimum so small you cannot say no.",
  "Small load. High frequency. That is the whole programme.",
  "The body adapts to what you repeatedly ask of it. Ask more.",
  "Hydrate before your focus evaporates.",
  "Five minutes standing is a full reset. Prove it wrong.",
  "Your lumbar spine filed a complaint. Here it is.",
  "Movement is not a reward for finishing work. It is part of doing it.",
  "The screen will dim. Your body will not auto-recover.",
  "Desk break. Because your 70-year-old self is watching.",
  "One minute of hip flexor work undoes one hour of sitting. Do the maths."
];

const EVENING_LINES = [
  "You do not need a surge of motivation—just fifteen minutes and zero negotiation.",
  "Your dumbbells are starting to suspect they are decorative paperweights.",
  "The couch will still be there in sixteen minutes.",
  "Level up or level off. The choice is made in the next two minutes.",
  "Your future self has strong opinions about what happens next.",
  "Progressive overload only works if you show up. Tonight counts.",
  "The streak does not maintain itself. This is the work.",
  "Consistency is not glamorous. It is also not optional.",
  "Fifteen minutes of effort. The rest of the evening is guilt-free.",
  "Momentum is easier to keep than to restart. Keep it.",
  "The hardest part is starting. That part is now.",
  "Fifteen minutes is 1% of your day. Invest it.",
  "Skip the scroll. Do the reps.",
  "Discipline is just a habit that survived enough evenings.",
  "The weight does not care how you feel about lifting it.",
  "One session. That is all. The rest is optional.",
  "You have eaten today. You have worked today. Now train.",
  "Recovery starts after you do the work.",
  "Dinner deserves to be earned. Fifteen minutes.",
  "Your evening session is the reason tomorrow morning feels different.",
  "The body you want is built in evenings like this one.",
  "One session done is worth ten sessions planned.",
  "Prove last night's rest was worth it.",
  "Comfort is a loan. Movement pays it back.",
  "No heroics required. Just show up and move weight.",
  "Grace shield active: missing one day is recovery; missing two is a habit.",
  "Fifteen minutes to close the day properly.",
  "The last rep of the day is the most important one.",
  "Your level does not go up by itself. Neither does your strength.",
  "Fifteen minutes. Then the evening is fully yours."
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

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

function withinWindow(localHHMM, reminderHHMM, windowMin = 16) {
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

    if (!fcmToken) { console.log(`[${doc.id}] SKIP: no fcmToken`); continue; }
    if (!timezone) { console.log(`[${doc.id}] SKIP: no timezone`); continue; }
    if (!state?.reminders) { console.log(`[${doc.id}] SKIP: no state.reminders`); continue; }

    const localHHMM = getLocalHHMM(now, timezone);
    const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(now);
    console.log(`[${doc.id}] tz=${timezone} local=${localHHMM} desk=${state.reminders.desk} evening=${state.reminders.evening}`);

    const deskTimes = Array.isArray(state.reminders?.desk) ? state.reminders.desk : [state.reminders?.desk].filter(Boolean);
    const eveningTimes = Array.isArray(state.reminders?.evening) ? state.reminders.evening : [state.reminders?.evening].filter(Boolean);
    const slots = [
      ...deskTimes.map(t => ({ type: 'desk', time: t })),
      ...eveningTimes.map(t => ({ type: 'evening', time: t })),
    ].filter(s => withinWindow(localHHMM, s.time));

    if (slots.length === 0) console.log(`[${doc.id}] no window match`);

    for (const { type, time } of slots) {
      const sentKey = `sent_${todayKey}_${type}_${time.replace(':', '')}`;
      if (data[sentKey]) { console.log(`[${doc.id}] already sent ${type} ${time} today`); continue; }

      const body = type === 'desk' ? pick(DESK_LINES) : pick(EVENING_LINES);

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
