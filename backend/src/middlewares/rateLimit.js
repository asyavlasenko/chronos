import ApiError from '../utils/ApiError.js';

const MAX_TRACKED_KEYS = 10000;
const SECOND_MS = 1000;
const FIRST_ERROR_STATUS = 400;

const byIp = (req) => req.ip;

export default function rateLimit({
  windowMs,
  max,
  message,
  keyOf = byIp,
  countsSuccess = true,
  maxKeys = MAX_TRACKED_KEYS,
}) {
  if (!(max > 0)) return (req, res, next) => next();

  const hits = new Map();

  const makeRoom = (now) => {
    hits.forEach((entry, key) => {
      if (entry.resetAt <= now) hits.delete(key);
    });
    if (hits.size >= maxKeys) hits.delete(hits.keys().next().value);
  };

  const forgiveSuccess = (res, entry) => {
    res.on('finish', () => {
      if (res.statusCode < FIRST_ERROR_STATUS) Object.assign(entry, { count: entry.count - 1 });
    });
  };

  return function limit(req, res, next) {
    const now = Date.now();
    const key = keyOf(req);
    const current = hits.get(key);
    const isFresh = !current || current.resetAt <= now;
    if (isFresh && hits.size >= maxKeys) makeRoom(now);

    const entry = isFresh ? { count: 0, resetAt: now + windowMs } : current;
    if (isFresh) hits.set(key, entry);

    entry.count += 1;
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / SECOND_MS)));
      next(new ApiError(429, message));
      return;
    }

    if (!countsSuccess) forgiveSuccess(res, entry);
    next();
  };
}
