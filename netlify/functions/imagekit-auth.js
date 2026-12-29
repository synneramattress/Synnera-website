// Gives a short-lived upload signature to logged-in CMS users only.
// Set IMAGEKIT_PUBLIC_KEY and IMAGEKIT_PRIVATE_KEY in Netlify environment variables.
const crypto = require('crypto');
exports.handler = async (event, context) => {
  if (!context.clientContext || !context.clientContext.user) return { statusCode: 401, body: 'Please log in' };
  const { IMAGEKIT_PUBLIC_KEY: publicKey, IMAGEKIT_PRIVATE_KEY: privateKey } = process.env;
  if (!publicKey || !privateKey) return { statusCode: 500, body: 'ImageKit keys are not set' };
  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 600;
  const signature = crypto.createHmac('sha1', privateKey).update(token + expire).digest('hex');
  return { statusCode: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify({ token, expire, signature, publicKey }) };
};
