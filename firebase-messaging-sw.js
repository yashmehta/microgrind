importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

self.addEventListener('message', (event) => {
  if (event.data?.type === 'INIT_FIREBASE' && !firebase.apps.length) {
    firebase.initializeApp(event.data.config);
    firebase.messaging();
  }
});

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch (e) {
    payload = { notification: { body: event.data.text() } };
  }
  const title = payload.notification?.title || 'MicroGrind';
  const options = {
    body: payload.notification?.body || 'Five minutes of movement beats zero.',
    icon: '/microgrind/icon-192.png',
    badge: '/microgrind/icon-192.png',
    vibrate: [100, 50, 100]
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
