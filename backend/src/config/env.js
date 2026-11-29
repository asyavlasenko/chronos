import dotenv from 'dotenv';

dotenv.config();

const { env: e } = process;

const numberOr = (value, fallback) =>
  value === undefined || value === '' || Number.isNaN(Number(value)) ? fallback : Number(value);

const env = Object.freeze({
  nodeEnv: e.NODE_ENV || 'development',
  isProduction: e.NODE_ENV === 'production',
  isTest: e.NODE_ENV === 'test',
  port: Number(e.PORT) || 4000,
  mongoUri: e.MONGO_URI || 'mongodb://localhost:27017/chronos',
  mongoUriTest: e.MONGO_URI_TEST || 'mongodb://localhost:27017',
  clientUrl: e.CLIENT_URL || 'http://localhost:5173',
  trustProxy: numberOr(e.TRUST_PROXY, 0),
  jwt: {
    accessSecret: e.JWT_ACCESS_SECRET || 'dev-only-access-secret',
    refreshSecret: e.JWT_REFRESH_SECRET || 'dev-only-refresh-secret',
    accessTtl: e.JWT_ACCESS_TTL || '15m',
    refreshTtl: e.JWT_REFRESH_TTL || '30d',
  },
  cookie: {
    secure: e.COOKIE_SECURE === 'true',
  },
  passwordResetTtlMinutes: Number(e.PASSWORD_RESET_TTL_MINUTES) || 60,
  emailVerificationTtlHours: Number(e.EMAIL_VERIFICATION_TTL_HOURS) || 24,
  authRateLimit: {
    max: numberOr(e.AUTH_RATE_LIMIT_MAX, e.NODE_ENV === 'test' ? 0 : 30),
    windowMinutes: numberOr(e.AUTH_RATE_LIMIT_WINDOW_MINUTES, 10),
  },
  assistant: {
    apiKey: e.ANTHROPIC_API_KEY || '',
    model: e.ASSISTANT_MODEL || 'claude-opus-5-5',
    rateLimitMax: numberOr(e.ASSISTANT_RATE_LIMIT_MAX, e.NODE_ENV === 'test' ? 0 : 20),
    rateLimitWindowMinutes: numberOr(e.ASSISTANT_RATE_LIMIT_WINDOW_MINUTES, 10),
  },
  telegram: {
    botToken: e.TELEGRAM_BOT_TOKEN || '',
    linkTtlMinutes: numberOr(e.TELEGRAM_LINK_TTL_MINUTES, 15),
    rateLimitMax: numberOr(e.TELEGRAM_RATE_LIMIT_MAX, e.NODE_ENV === 'test' ? 0 : 20),
    rateLimitWindowMinutes: numberOr(e.TELEGRAM_RATE_LIMIT_WINDOW_MINUTES, 10),
  },
  smtp: {
    host: e.SMTP_HOST || '',
    port: Number(e.SMTP_PORT) || 587,
    secure: e.SMTP_SECURE === 'true',
    user: e.SMTP_USER || '',
    pass: e.SMTP_PASS || '',
    from: e.SMTP_FROM || 'Chronos <no-reply@chronos.local>',
  },
  holidays: {
    apiUrl: e.HOLIDAYS_API_URL || 'https://date.nager.at/api/v3',
    defaultCountry: e.DEFAULT_COUNTRY || 'UA',
    cacheTtlDays: 30,
  },
});

if (env.isProduction && (!e.JWT_ACCESS_SECRET || !e.JWT_REFRESH_SECRET)) {
  throw new Error('У production обов’язкові JWT_ACCESS_SECRET і JWT_REFRESH_SECRET');
}

export default env;
