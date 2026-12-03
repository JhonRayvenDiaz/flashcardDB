// Runs when no route matches the request
export const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
};

// Runs whenever an error happens anywhere in the app
export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message;
  const isProduction = process.env.NODE_ENV === 'production';

  // Broken JSON or a request that is too large
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON in the request';
  }
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'The request is too large';
  }

  // Invalid MongoDB ObjectId (for example /api/decks/abc)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
  }

  // Mongoose validation error (for example a required field is missing)
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // Duplicate value (for example an email that is already registered)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `That ${field} is already in use`;
  }

  // Real server bugs: always print them in the backend terminal
  if (statusCode >= 500) {
    console.error(err);
    if (isProduction) message = 'Something went wrong on the server';
  }

  res.status(statusCode).json({
    message,
    stack: isProduction ? undefined : err.stack,
  });
};