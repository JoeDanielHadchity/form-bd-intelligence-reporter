# FORM BD Intelligence Reporter

This is a standalone reporting system for FORM. It researches Saudi/Riyadh BD opportunities with Perplexity Sonar, audits and structures the findings with Anthropic Claude, renders a deterministic HTML report, saves all artifacts locally, and optionally emails the report.

It is designed to be safer than the Make.com-only version because the code separates:

- research
- audit
- structured report generation
- HTML rendering
- email delivery
- saved run history

## Why This Version Is Better

- API keys live in `.env`, not in prompts or exported blueprints.
- The report renderer is code-controlled, so the email HTML is less likely to break.
- The AI is told not to invent exact facts. Missing facts are rendered as `Not publicly verified`.
- Every run saves raw research, audit output, structured JSON, and final HTML in `reports/`.
- Email sending is optional. You can test safely without sending anything.
- Failed API calls retry before failing.

## Setup

1. Install Node.js 20 or newer.
2. Open this folder in a terminal.
3. Install dependencies:

```bash
npm install
```

4. Copy `.env.example` to `.env`.
5. Fill in:

- `PERPLEXITY_API_KEY`
- `ANTHROPIC_API_KEY`
- SMTP settings if you want email sending

For Gmail SMTP, use a Gmail App Password, not your normal Gmail password.

## Run Without Sending Email

Keep this in `.env`:

```env
SEND_EMAIL=false
```

Then run the report:

```bash
npm start
```

The report will be saved in:

```text
reports/
```

## Send Email

Set:

```env
SEND_EMAIL=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password
EMAIL_FROM=FORM BD Intelligence <your_email@gmail.com>
EMAIL_TO=joedaniel@formbyblocks.com,george@formbyblocks.com
```

Then run:

```bash
npm start
```

## Scheduling

Use Windows Task Scheduler to run it once per week:

```bash
npm start
```

Recommended schedule: Sunday morning or Monday morning before the weekly BD planning meeting.

## API References Used

- Perplexity Sonar API: `POST /v1/sonar`
- Anthropic Messages API: `POST /v1/messages`
- Nodemailer SMTP transport

## Important Limit

No automated reporting system can be genuinely perfect. APIs can fail, sources can disappear, models can make mistakes, and email providers can reject messages. This project is built to reduce those risks with retries, source rules, saved evidence, and manual review-friendly output.
