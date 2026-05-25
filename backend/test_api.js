/**
 * SENTRIYA — Full End-to-End Live API Test
 * Tests against real Neon PostgreSQL database
 */

const http = require('http');
const crypto = require('crypto');

const BASE = 'localhost';
const PORT = 5000;
const JWT_SECRET = 'super-secure-jwt-signing-secret-key-sentriya-2025';

// Generate a properly signed JWT matching the server secret
function generateJWT(userId, role) {
  const header  = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    userId, role,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function request(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = data ? JSON.stringify(data) : null;
    const opts = {
      hostname: BASE, port: PORT, path, method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (payload) opts.headers['Content-Length'] = Buffer.byteLength(payload);
    if (token)   opts.headers['Authorization']  = `Bearer ${token}`;

    const req = http.request(opts, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(body) }); }
        catch { resolve({ status: res.statusCode, body }); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

let passed = 0, failed = 0;
const results = [];

function pass(label, detail = '') {
  passed++;
  results.push({ label, status: 'PASS', detail });
  console.log(`  ✅ PASS  ${label}${detail ? ' — ' + detail : ''}`);
}
function fail(label, detail = '') {
  failed++;
  results.push({ label, status: 'FAIL', detail });
  console.log(`  ❌ FAIL  ${label}${detail ? ' — ' + detail : ''}`);
}

async function runTests() {
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('  🛡️  SENTRIYA — Full Live DB Integration Test (Neon Cloud)');
  console.log('════════════════════════════════════════════════════════════\n');

  // Generate unique test user to avoid duplicate key errors
  const ts    = Date.now();
  const email = `test.${ts}@sentriya.app`;
  const phone = `+9190000${String(ts).slice(-5)}`;
  let authToken = null;
  let alertId   = null;

  // ── TC-01: Server health ───────────────────────────────────────────────
  console.log('[TC-01] Health Endpoint');
  try {
    const r = await request('GET', '/health');
    r.status === 200 && r.body.status === 'healthy'
      ? pass('Server healthy', r.body.timestamp)
      : fail('Unexpected response', JSON.stringify(r.body));
  } catch (e) { fail('Cannot reach server', e.message); }

  // ── TC-02: Register (real DB write) ───────────────────────────────────
  console.log('\n[TC-02] Register New User → Neon DB');
  const TEST_PIN = '7291'; // PIN used across TC-02 and TC-10
  try {
    const r = await request('POST', '/api/auth/register', {
      name: 'Sentriya Test User',
      email, phone,
      password: 'Test@12345',
      role: 'NORMAL_USER',
      pinCode: TEST_PIN
    });
    if (r.status === 201 && r.body.success) {
      pass('User registered in Neon DB', `email: ${email}`);
    } else {
      fail(`Register failed`, `status ${r.status} — ${JSON.stringify(r.body)}`);
    }
  } catch (e) { fail('Register error', e.message); }

  // ── TC-03: Login (real DB read + JWT issue) ────────────────────────────
  console.log('\n[TC-03] Login → Get JWT Token');
  try {
    const r = await request('POST', '/api/auth/login', { email, password: 'Test@12345' });
    if (r.status === 200 && r.body.token) {
      authToken = r.body.token;
      pass('Login successful — JWT received', `token: ${authToken.substring(0, 30)}...`);
    } else {
      fail(`Login failed`, `status ${r.status} — ${JSON.stringify(r.body)}`);
    }
  } catch (e) { fail('Login error', e.message); }

  // ── TC-04: Reject unauthenticated SOS ─────────────────────────────────
  console.log('\n[TC-04] SOS Trigger — Reject unauthenticated');
  try {
    const r = await request('POST', '/api/sos/trigger', { latitude: 13.08, longitude: 80.27 });
    r.status === 401
      ? pass('Correctly rejected (401)', '')
      : fail(`Expected 401, got ${r.status}`);
  } catch (e) { fail('Error', e.message); }

  // ── TC-05: Reject bad JWT ──────────────────────────────────────────────
  console.log('\n[TC-05] SOS Trigger — Reject malformed JWT');
  try {
    const r = await request('POST', '/api/sos/trigger', { latitude: 13.08, longitude: 80.27 }, 'bad.token.here');
    r.status === 403
      ? pass('Malformed JWT rejected (403)', '')
      : fail(`Expected 403, got ${r.status}`);
  } catch (e) { fail('Error', e.message); }

  // ── TC-06: Trigger SOS with real JWT ──────────────────────────────────
  console.log('\n[TC-06] SOS Trigger — With valid JWT (real DB write)');
  if (authToken) {
    try {
      const r = await request('POST', '/api/sos/trigger', {
        latitude: 13.0827, longitude: 80.2707,
        silentMode: false, triggerSource: 'PANIC_BUTTON'
      }, authToken);
      if (r.status === 201 && r.body.alertId) {
        alertId = r.body.alertId;
        pass('SOS alert created in Neon DB', `alertId: ${alertId}`);
      } else {
        fail(`SOS trigger failed`, `status ${r.status} — ${JSON.stringify(r.body)}`);
      }
    } catch (e) { fail('SOS error', e.message); }
  } else {
    fail('Skipped — no auth token from TC-03');
  }

  // ── TC-07: OTP dispatch ───────────────────────────────────────────────
  console.log('\n[TC-07] OTP Request — Dispatch code');
  try {
    const r = await request('POST', '/api/auth/otp/request', { phone });
    r.status === 200 && r.body.success
      ? pass('OTP dispatched', r.body.otpCodeMock ? `Code: ${r.body.otpCodeMock}` : 'sent')
      : fail('OTP failed', `status ${r.status}`);
  } catch (e) { fail('OTP error', e.message); }

  // ── TC-08: Evidence upload guard ──────────────────────────────────────
  console.log('\n[TC-08] Evidence Upload — Reject unauthenticated');
  try {
    const r = await request('POST', '/api/sos/evidence', { alertId: 'x', type: 'AUDIO' });
    r.status === 401
      ? pass('Evidence upload blocked (401)', '')
      : fail(`Expected 401, got ${r.status}`);
  } catch (e) { fail('Error', e.message); }

  // ── TC-09: SOS Deactivate guard ───────────────────────────────────────
  console.log('\n[TC-09] SOS Deactivate — Reject unauthenticated');
  try {
    const r = await request('POST', '/api/sos/deactivate', { alertId: 'x', pinCode: '0000' });
    r.status === 401
      ? pass('Deactivation blocked (401)', '')
      : fail(`Expected 401, got ${r.status}`);
  } catch (e) { fail('Error', e.message); }

  // ── TC-10: Deactivate live SOS alert ─────────────────────────────────
  console.log('\n[TC-10] SOS Deactivate — Resolve live alert (full lifecycle)');
  if (authToken && alertId) {
    try {
      const r = await request('POST', '/api/sos/deactivate', { alertId, pinCode: TEST_PIN }, authToken);
      if (r.status === 200 && r.body.success) {
        pass('SOS alert resolved in Neon DB ✅ Full lifecycle complete!', `alertId: ${alertId}`);
      } else {
        fail(`Deactivate failed`, `status ${r.status} — ${JSON.stringify(r.body)}`);
      }
    } catch (e) { fail('Deactivate error', e.message); }
  } else {
    fail('Skipped — no alertId from TC-06');
  }

  // ── Summary ───────────────────────────────────────────────────────────
  console.log('\n════════════════════════════════════════════════════════════');
  console.log(`  Results:  ${passed} passed  |  ${failed} failed  |  ${passed + failed} total`);
  if (failed === 0) {
    console.log('  🎉 All SENTRIYA flows verified against live Neon database!');
  } else {
    console.log('  ⚠️  Some tests failed — see details above.');
  }
  console.log('════════════════════════════════════════════════════════════\n');
}

runTests();
