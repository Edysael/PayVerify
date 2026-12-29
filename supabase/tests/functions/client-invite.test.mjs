// client-invite: solo se invita con enlaces hacia direcciones propias del panel (sin red, cliente simulado).
import assert from 'node:assert/strict';
let handler; const invites = [];
globalThis.Deno = { serve: h => { handler = h; }, env: { get: () => 'x' } };
const { ctx } = await import('./functions/_shared/auth.ts');
ctx.invite = (email, options) => { invites.push(options.redirectTo); return { data: null, error: { message: 'simulado' } }; };
await import('./functions/client-invite/index.ts');
const call = async appUrl => {
  const r = await handler(new Request('http://x', { method: 'POST', headers: { Authorization: 'Bearer t' },
    body: JSON.stringify({ organizationName: 'Tienda', ownerEmail: 'a@b.co', appUrl }) }));
  return (await r.json()).error;
};
for (const host of ['payverify.legaltech-it.com', 'payverify-2.legaltech-it.com', 'payverify-nine.vercel.app']) {
  assert.equal(await call(`https://${host}/admin`), 'invite_failed', host);
  assert.equal(invites.at(-1), `https://${host}/auth/confirm`);
}
const sent = invites.length;
for (const bad of ['http://payverify.legaltech-it.com', 'https://otra.legaltech-it.com', 'https://payverify.legaltech-it.com.malo.com', 'https://malo.com', 'x', null]) {
  assert.equal(await call(bad), 'invalid_app_url', String(bad));
}
assert.equal(invites.length, sent);
console.log('OK   client-invite solo acepta direcciones propias');
