const required = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL'];
const missing = required.filter((name) => !process.env[name]);

if (missing.length > 0) {
  console.error(`Missing required settings in .env: ${missing.join(', ')}`);
  process.exit(1);
}

if (!/^mongodb(\+srv)?:\/\//.test(process.env.MONGO_URI)) {
  console.error('MONGO_URI must start with mongodb:// or mongodb+srv://');
  process.exit(1);
}

if (process.env.MONGO_URI.includes('<db-password>') || process.env.MONGO_URI.includes('<password>')) {
  console.error('MONGO_URI still contains a placeholder. Put your real database password in backend/.env.');
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is too short. Use at least 32 random characters.');
  process.exit(1);
}

if (/change.?me|your.?secret|example|password/i.test(process.env.JWT_SECRET)) {
  console.error('JWT_SECRET looks like a placeholder. Generate a random one (see backend/.env.example).');
  process.exit(1);
}

for (const origin of process.env.CLIENT_URL.split(',').map((item) => item.trim()).filter(Boolean)) {
  try {
    const url = new URL(origin);
    if (!/^https?:$/.test(url.protocol) || url.pathname.replace(/\/+$/, '') !== '') throw new Error('bad');
  } catch {
    console.error(`CLIENT_URL has an invalid address: "${origin}". Use something like http://localhost:5173 (several addresses are separated by commas).`);
    process.exit(1);
  }
}
