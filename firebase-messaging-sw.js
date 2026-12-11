importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch (e) {
    payload = { notification: { title: 'MicroGrind', body: event.data.text() } };
  }
  const title = payload.notification?.title || 'MicroGrind Reminder';
  const options = {
    body: payload.notification?.body || 'Five minutes of movement beats zero. Ready when you are.',
    vibrate: [100, 50, 100]
  };
  event.waitUntil(self.registration.showNotification(title, options));
});