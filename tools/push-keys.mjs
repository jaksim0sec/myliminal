// 새 편지 알림용 열쇠 한 쌍을 만듦: npm run push-keys
const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
const pub = Buffer.from(await crypto.subtle.exportKey('raw', k.publicKey)).toString('base64url'),
  { d } = await crypto.subtle.exportKey('jwk', k.privateKey);
console.log('wrangler.toml 의 VAPID_PUBLIC 에:\n' + pub + '\n\nnpx wrangler secret put VAPID_PRIVATE 에 붙여넣기:\n' + d);
