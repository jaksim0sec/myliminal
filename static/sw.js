// 새 편지 알림. 신호만 받고 내용은 열어서 봄
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('새 편지', { body: '내 공간 우편통에 새 편지가 들어왔어요', tag: 'letter', icon: '/icon-192.png', badge: '/icon-192.png' })));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('/'))); });
