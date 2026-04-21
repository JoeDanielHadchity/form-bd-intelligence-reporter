import 'dotenv/config';

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function parseInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseOptionalInteger(value) {
  if (value === undefined || value === '') return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function splitCsv(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export const config = {
  perplexity: {
    apiKey: process.env.PERPLEXITY_API_KEY || '',
    model: process.env.PERPLEXITY_MODEL || 'sonar-pro',
    endpoint: 'https://api.perplexity.ai/v1/sonar'
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
    endpoint: 'https://api.anthropic.com/v1/messages',
    version: '2023-06-01'
  },
  email: {
    send: parseBoolean(process.env.SEND_EMAIL, false),
    host: process.env.SMTP_HOST || '',
    port: parseInteger(process.env.SMTP_PORT, 465),
    secure: parseBoolean(process.env.SMTP_SECURE, true),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || '',
    to: splitCsv(process.env.EMAIL_TO)
  },
  report: {
    timezone: process.env.REPORT_TIMEZONE || 'Asia/Riyadh',
    maxSearchSections: parseOptionalInteger(process.env.MAX_SEARCH_SECTIONS),
    triggerSecret: process.env.REPORT_TRIGGER_SECRET || '',
    port: parseInteger(process.env.PORT, 3000),
    defaultType: 'weekly'
  }
};

export function validateConfig() {
  const missing = [];

  if (!config.perplexity.apiKey) missing.push('PERPLEXITY_API_KEY');
  if (!config.anthropic.apiKey) missing.push('ANTHROPIC_API_KEY');

  if (config.email.send) {
    if (!config.email.host) missing.push('SMTP_HOST');
    if (!config.email.user) missing.push('SMTP_USER');
    if (!config.email.pass) missing.push('SMTP_PASS');
    if (!config.email.from) missing.push('EMAIL_FROM');
    if (!config.email.to.length) missing.push('EMAIL_TO');
  }

  if (process.env.REQUIRE_TRIGGER_SECRET === 'true' && !config.report.triggerSecret) {
    missing.push('REPORT_TRIGGER_SECRET');
  }

  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
