// CLIENT_URL can hold one address or several, separated by commas:
//   CLIENT_URL=http://localhost:5173,http://192.168.1.20:5173
export const parseOrigins = (value) =>
  String(value || '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);

export const buildAllowedOrigins = (env = process.env) => {
  const allowed = new Set(parseOrigins(env.CLIENT_URL));

  // While developing, localhost and 127.0.0.1 are the same computer, so allow both
  if (env.NODE_ENV !== 'production') {
    for (const origin of [...allowed]) {
      try {
        const url = new URL(origin);
        const port = url.port ? `:${url.port}` : '';
        if (url.hostname === 'localhost') allowed.add(`${url.protocol}//127.0.0.1${port}`);
        if (url.hostname === '127.0.0.1') allowed.add(`${url.protocol}//localhost${port}`);
      } catch {
        // validateEnv reports invalid addresses
      }
    }
  }
  return allowed;
};

export const buildCorsOptions = (env = process.env) => {
  const allowed = buildAllowedOrigins(env);
  return {
    origin(origin, callback) {
      // No Origin header = not a browser page (curl, tests, server-to-server)
      if (!origin || allowed.has(origin)) return callback(null, true);
      console.warn(`CORS blocked a request from ${origin}. Allowed: ${[...allowed].join(', ')}`);
      return callback(null, false);
    },
    credentials: true,
  };
};
