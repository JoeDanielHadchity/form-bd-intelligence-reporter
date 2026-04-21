# Step-By-Step: Connect The FORM Reporter To Make.com

This guide uses Make.com only as the scheduler/trigger. The reporting logic runs in the Node.js app.

## Overview

Final flow:

```text
Make Scheduler
  -> HTTP POST /run-report
  -> Node reporting app
  -> Perplexity research
  -> Claude audit and structured report
  -> SMTP/Gmail email
  -> saved report artifacts
```

## Part 1 - Prepare The Project Locally

1. Open the project folder:

```text
C:\Users\Joe\Documents\Codex\2026-04-20-can-you-check-a-make-com
```

2. Copy `.env.example` and rename the copy to `.env`.

3. Open `.env` and fill in:

```env
PERPLEXITY_API_KEY=your_perplexity_key
ANTHROPIC_API_KEY=your_anthropic_key
```

4. Keep email off for the first test:

```env
SEND_EMAIL=false
```

5. Install dependencies:

```bash
npm install
```

6. Check syntax:

```bash
npm run check
```

7. Run a local test:

```bash
npm start
```

8. Check the generated report folder:

```text
reports/
```

## Part 2 - Configure Email

Use Gmail SMTP with an App Password.

In `.env`, set:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password
EMAIL_FROM=FORM BD Intelligence <your_email@gmail.com>
EMAIL_TO=joedaniel@formbyblocks.com,george@formbyblocks.com
SEND_EMAIL=true
```

Run another local test:

```bash
npm start
```

Confirm the email arrives and renders correctly.

## Part 3 - Turn On Server Mode

Set a long random trigger secret in `.env`:

```env
REPORT_TRIGGER_SECRET=replace_with_a_long_random_secret
REQUIRE_TRIGGER_SECRET=true
PORT=3000
```

Start the server locally:

```bash
npm run server
```

Test health in a browser:

```text
http://localhost:3000/health
```

You should see:

```json
{"ok":true,"service":"form-bd-intelligence-reporter"}
```

## Part 4 - Host The App

Make.com cannot call `localhost`, so the app must be hosted.

Recommended beginner-friendly host: Render.

General hosting settings:

- Runtime: Node
- Build command: `npm install`
- Start command: `npm run server`
- Environment variables: copy the values from your `.env`

Required hosted environment variables:

```env
PERPLEXITY_API_KEY=...
ANTHROPIC_API_KEY=...
PERPLEXITY_MODEL=sonar-pro
ANTHROPIC_MODEL=claude-sonnet-4-20250514
REPORT_TIMEZONE=Asia/Riyadh
MAX_SEARCH_SECTIONS=
REPORT_TRIGGER_SECRET=your_long_random_secret
REQUIRE_TRIGGER_SECRET=true
SEND_EMAIL=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=...
SMTP_PASS=...
EMAIL_FROM=...
EMAIL_TO=...
```

After deployment, Render or your host will give you a public URL like:

```text
https://form-bd-reporter.onrender.com
```

Check:

```text
https://form-bd-reporter.onrender.com/health
```

## Part 5 - Create The Make.com Scenario

1. Log in to Make.com.
2. Go to Scenarios.
3. Click Create a new scenario.
4. Add the first module: Scheduler.
5. Set schedule:
   - Monday to Friday
   - Morning Riyadh time
   - Example: 7:00 AM
6. Add the next module: HTTP > Make a request.
7. Set Method:

```text
POST
```

8. Set URL:

```text
https://your-hosted-app-url/run-report
```

9. Add headers:

```text
Authorization: Bearer your_long_random_secret
Content-Type: application/json
```

10. Set body type to raw JSON.

11. Add body:

```json
{
  "sendEmail": true
}
```

12. Save the scenario.

13. Click Run once.

14. Check:
   - Make HTTP module returns status 200
   - response contains `"ok": true`
   - email arrives
   - hosted app logs show the report steps

## Part 6 - Turn On Scheduling

After one successful test:

1. Turn the scenario scheduling on.
2. Run it once per week.
3. Check the first 3-5 weekly reports manually before trusting the automation fully.

Recommended schedule:

- Once per week
- Sunday morning or Monday morning
- Before the weekly BD planning meeting

## Troubleshooting

### 401 Unauthorized

The `Authorization` header in Make does not match `REPORT_TRIGGER_SECRET`.

Expected header:

```text
Authorization: Bearer your_long_random_secret
```

### 409 Report run already in progress

The previous report is still running. Wait and try again.

### Missing environment variables

Your host is missing one of the `.env` values.

### Email not sent

Check:

- `SEND_EMAIL=true`
- SMTP password is a Gmail App Password
- `EMAIL_TO` is filled
- host logs for SMTP errors

### Perplexity or Claude error

Check:

- API key is correct
- account has credits
- model names are available
- API service is reachable

## Safer First Week Routine

For the first week:

1. Run manually from Make.
2. Review the email.
3. Check for unsupported facts.
4. Adjust prompts only after seeing repeated issues.
5. Then turn on the weekday schedule.
