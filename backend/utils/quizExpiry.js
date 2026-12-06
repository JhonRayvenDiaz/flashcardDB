// Rules for when an UNFINISHED quiz stops being usable.
// MongoDB removes expired unfinished quizzes in the background, but that can take a minute or more.
// So the API also checks the time itself before a quiz is resumed, answered or completed.

export const EXPIRED_QUIZ_MESSAGE = 'This quiz has expired. Start a new quiz to keep practicing.';

export const quizTtlMs = () => (Number(process.env.QUIZ_ATTEMPT_TTL_HOURS) || 24) * 60 * 60 * 1000;

// The time an unfinished quiz runs out. Each answer moves it forward.
export const attemptExpiry = () => new Date(Date.now() + quizTtlMs());

// True only for an UNFINISHED quiz whose time has run out.
// Finished quizzes never expire. Old unfinished quizzes without expiresAt use createdAt + TTL.
export const isAttemptExpired = (attempt, now = Date.now()) => {
  if (!attempt || attempt.status !== 'in_progress') return false;
  const expiry = attempt.expiresAt
    ? new Date(attempt.expiresAt).getTime()
    : new Date(attempt.createdAt).getTime() + quizTtlMs();
  return expiry <= now;
};
