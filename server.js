import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const distDir = path.join(__dirname, 'dist');

app.use(express.json({ limit: '32kb' }));

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
let claimedCred = null;

function constantTimeMatch(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function issueAdminToken() {
  const payload = JSON.stringify({ role: 'super_admin', exp: Date.now() + 2 * 60 * 60 * 1000 });
  const encoded = Buffer.from(payload).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [encoded, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!constantTimeMatch(sig, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    return data.role === 'super_admin' && typeof data.exp === 'number' && data.exp > Date.now();
  } catch {
    return false;
  }
}

app.get('/api/super-admin/status', (_req, res) => {
  const envConfigured = Boolean(process.env.SUPER_ADMIN_PASSCODE && process.env.SUPER_ADMIN_PASSCODE.trim());
  res.json({
    envConfigured,
    claimed: Boolean(claimedCred),
    needsClaim: !envConfigured && !claimedCred,
  });
});

app.post('/api/super-admin/claim', (req, res) => {
  const envPass = (process.env.SUPER_ADMIN_PASSCODE || '').trim();
  if (envPass || claimedCred) {
    return res.status(409).json({ error: 'Super Admin पासवर्ड आधीच सेट केलेला आहे.' });
  }
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 4 || passcode.length > 64) {
    return res.status(400).json({ error: 'पासवर्ड किमान 4 अक्षरांचा असावा.' });
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  claimedCred = { salt, hash };
  return res.json({ ok: true, token: issueAdminToken() });
});

app.post('/api/super-admin/verify', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!passcode) {
    return res.status(400).json({ error: 'कृपया पासवर्ड टाका.' });
  }
  const envPass = (process.env.SUPER_ADMIN_PASSCODE || '').trim();
  if (envPass) {
    if (!constantTimeMatch(passcode, envPass)) {
      return res.status(401).json({ error: 'चुकीचा Super Admin पासवर्ड!' });
    }
    return res.json({ ok: true, token: issueAdminToken() });
  }
  if (!claimedCred) {
    return res.status(409).json({ error: 'पासवर्ड अद्याप सेट केलेला नाही.' });
  }
  const derived = crypto.scryptSync(passcode, claimedCred.salt, 64).toString('hex');
  if (!constantTimeMatch(derived, claimedCred.hash)) {
    return res.status(401).json({ error: 'चुकीचा Super Admin पासवर्ड!' });
  }
  return res.json({ ok: true, token: issueAdminToken() });
});

app.get('/api/super-admin/check', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!verifyAdminToken(token)) {
    return res.status(401).json({ ok: false });
  }
  return res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { index: 'index.html' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server running at http://${HOST}:${PORT}`);
  });
}

startServer();
