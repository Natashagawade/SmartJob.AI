const admin = require('firebase-admin');
let initialized = false;
let initFailed = false;

const init = () => {
  if (initFailed) return null;
  if (initialized) return admin;
  if (!process.env.FIREBASE_PROJECT_ID) return null;
  try {
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    // Only init if we have a real service account private key (starts with -----BEGIN)
    if (!privateKey || !privateKey.includes('BEGIN')) {
      console.warn('⚠️  Firebase Admin: no valid service account private key. Using JWT-decode fallback.');
      initFailed = true;
      return null;
    }
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
    initialized = true;
    console.log('✅ Firebase Admin initialized');
    return admin;
  } catch (e) {
    console.warn('⚠️  Firebase Admin init failed:', e.message, '— using fallback');
    initFailed = true;
    return null;
  }
};

// Decode a Firebase JWT without verifying signature (dev fallback)
function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid JWT');
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
    // Check expiry
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) throw new Error('Token expired');
    return payload;
  } catch (e) {
    throw new Error('Invalid token: ' + e.message);
  }
}

module.exports = {
  verifyToken: async (token) => {
    const adminSdk = init();
    if (adminSdk) {
      // Full verification with Firebase Admin SDK
      return await adminSdk.auth().verifyIdToken(token);
    }
    // Fallback: decode without verifying signature (works for dev with valid Firebase tokens)
    const payload = decodeJwtPayload(token);
    return {
      uid: payload.user_id || payload.sub,
      email: payload.email || '',
      name: payload.name || '',
      picture: payload.picture || '',
    };
  },
};
