// Runs when no route matches the request
export const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
};

const DATABASE_DOWN = ['MongooseServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError'];

// Runs whenever an error happens anywhere in the app
export const errorHandler = (err, req, res, next) => {
  // If the response already started, Express must finish it
  if (res.headersSent) return next(err);

  const isProduction = process.env.NODE_ENV === 'production';
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Controllers call res.status(400) before throwing. Libraries put the status on the error itself.
  const libraryStatus = err.status || err.statusCode;
  let statusCode = 500;
  if (res.statusCode >= 400) statusCode = res.statusCode;
  else if (Number.isInteger(libraryStatus) && libraryStatus >= 400 && libraryStatus < 600) statusCode = libraryStatus;

  let message = err.message;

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
  if (err.name === 'ValidationError' && err.errors) {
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

  // MongoDB cannot be reached (Atlas paused, network down, IP not allowed)
  if (DATABASE_DOWN.includes(err.name)) {
    statusCode = 503;
    message = 'The database is temporarily unavailable. Please try again in a moment.';
  }

  // Real server bugs: always print them in the backend terminal
  if (statusCode >= 500) {
    console.error(err);
    if (isProduction) message = 'Something went wrong on the server';
  }

  // The stack trace is only for developers, and only for real server errors
  res.status(statusCode).json({
    message,
    stack: isDevelopment && statusCode >= 500 ? err.stack : undefined,
  });
};
