const required = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL'];
const missing = required.filter((name) => !process.env[name]);

if (missing.length > 0) {
  console.error(`Missing required settings in .env: ${missing.join(', ')}`);
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is too short. Use at least 32 random characters.');
  process.exit(1);
}