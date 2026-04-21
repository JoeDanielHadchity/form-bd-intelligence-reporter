# FORM BD Intelligence Report v2 Setup

This is a safer Make.com reporting system for FORM's daily BD intelligence email.

## What It Produces

The scenario researches Saudi and Riyadh fit-out opportunities, audits the raw results with Claude, then sends a formatted Gmail report with:

- Executive summary
- High-priority projects
- Giga-project updates
- New market entrants
- Active tenders and RFPs
- Competitor intelligence
- BD actions for today
- Accounts to call this week

## Files

- `FORM_BD_Intelligence_Report_v2.blueprint.json` - import this into Make.com.
- `FORM_BD_Intelligence_Report_v2_Setup.md` - this setup guide.

## Required Setup In Make

1. Import `FORM_BD_Intelligence_Report_v2.blueprint.json`.
2. Replace every HTTP Authorization header value:
   - Current placeholder: `Bearer REPLACE_WITH_PERPLEXITY_API_KEY_OR_MAKE_SECRET`
   - Replace with your new Perplexity API key, ideally from a Make-managed secret or connection.
3. Reconnect the Claude modules to your Anthropic/Claude connection.
4. Reconnect the Gmail module to the sending Gmail account.
5. Confirm the recipient list in the Gmail module.
6. Run once manually and inspect every module output before scheduling.

## Important Security Step

The original blueprint contained a live Perplexity bearer token. Rotate or revoke that token before using this workflow again.

## Safety Rules Added In v2

The v2 prompts tell the AI:

- Never invent contact names, phone numbers, emails, LinkedIn URLs, tender deadlines, reference numbers, SAR values, or source URLs.
- Use `VERIFIED` only when a source URL supports the fact.
- Use `MARKET INTELLIGENCE` only for analysis, not for exact facts.
- Write `Not publicly verified` when a detail is missing.
- Prefer fewer credible items over filling the report with weak or invented information.

## Recommended Schedule

Run once each weekday morning before the BD team starts outreach.

Suggested Make schedule:

- Monday to Friday
- 7:00 AM Riyadh time

## First Test Checklist

Before trusting the report:

- Check that every HTTP module returns status `200`.
- Check that Perplexity responses include source URLs.
- Check that Claude audit flags unsupported items.
- Check that the final Gmail email renders as HTML.
- Check that the email does not contain fake phone numbers, fake emails, or fake LinkedIn links.
- Check that missing details say `Not publicly verified`.

## Known Limit

This workflow is designed to reduce errors, not eliminate all possible errors. Live APIs, search results, source availability, rate limits, and AI outputs can still fail. Keep the first few runs manual until the output quality is consistent.
