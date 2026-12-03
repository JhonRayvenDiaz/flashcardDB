const clean = (value) => {
  if (!value || typeof value !== 'object') return;
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete value[key];
    } else {
      clean(value[key]);
    }
  }
};

export const sanitizeInput = (req, res, next) => {
  clean(req.body);
  next();
};