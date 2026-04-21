import { askClaude, askClaudeJson, parseJsonFromModel } from './anthropic.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function listItem(label, value) {
  return `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value || 'Not publicly verified')}</p>`;
}

function isEmptyPublicValue(value) {
  if (value === null || value === undefined) return true;
  const text = Array.isArray(value) ? value.join(', ') : String(value);
  return !text.trim() || text.trim().toLowerCase() === 'not publicly verified';
}

function renderCards(items = [], accent = '#C04828', background = '#FFFAF9') {
  if (!items.length) {
    return `<div class="card" style="border-left-color:${accent};background:${background}"><p>No source-supported items found today.</p></div>`;
  }

  return items.map((item) => {
    const fields = Object.entries(item)
      .filter(([key]) => key !== 'title')
      .filter(([, value]) => !isEmptyPublicValue(value))
      .map(([key, value]) => listItem(key.replaceAll('_', ' '), Array.isArray(value) ? value.join(', ') : value))
      .join('');

    return `<div class="card" style="border-left-color:${accent};background:${background}">
      <h3>${escapeHtml(item.title || item.project || item.company || item.account || 'Opportunity')}</h3>
      ${fields}
    </div>`;
  }).join('\n');
}

function compactResearchForModel(research, { answerLimit = 1400, searchResultsLimit = 3 } = {}) {
  return (research || []).map((item) => ({
    id: item.id,
    title: item.title,
    query: item.query,
    answer: String(item.answer || '').slice(0, answerLimit),
    citations: (item.citations || []).slice(0, 6),
    searchResults: (item.searchResults || []).slice(0, searchResultsLimit).map((result) => ({
      title: result.title,
      url: result.url,
      date: result.date,
      snippet: result.snippet
    })),
    error: item.error || null
  }));
}

function buildTenderCardsFromResearch(research) {
  const sections = (research || []).filter((item) => String(item.id || '').startsWith('active_tenders_'));
  const cards = [];

  for (const section of sections) {
    for (const result of section.searchResults || []) {
      const title = String(result.title || '').trim();
      const snippet = String(result.snippet || '').trim();
      const url = String(result.url || '').trim();
      if (!title || !url) continue;

      cards.push({
        title,
        badge: /etimad|gov|ncp|rcrc|diriyah|roshn|redseaglobal|kafd|neom|qiddiya/i.test(url)
          ? 'OFFICIAL PROCUREMENT SIGNAL'
          : 'PROCUREMENT SIGNAL',
        sector: 'Commercial / Hospitality / Workplace',
        location: 'Saudi Arabia / Riyadh',
        stage: 'Tender / EOI / Prequalification / Procurement Watchlist',
        why_pursue: snippet || 'Named procurement signal surfaced in weekly research.',
        source_url: url,
        first_step: /etimad|gov|ncp|rcrc|diriyah|roshn|redseaglobal|kafd|neom|qiddiya/i.test(url)
          ? 'Review the official procurement source, confirm submission route, and map the owner-side procurement team.'
          : 'Review source, verify procurement route against official channels, and map the target procurement or project team.'
      });
    }
  }

  const deduped = [];
  const seen = new Set();
  for (const card of cards) {
    const key = `${card.title}|${card.source_url}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(card);
  }

  return deduped.slice(0, 10);
}

export async function auditResearch(research, today) {
  const compactResearch = compactResearchForModel(research, {
    answerLimit: 1200,
    searchResultsLimit: 2
  });
  const system = 'You are a strict BD intelligence quality-control auditor. You reject unsupported exact facts and protect the user from fabricated sales intelligence.';
  const prompt = `Today is ${today}.

Audit this research package for FORM.

Return only JSON with this shape:
{
  "quality_score": 0,
  "recommendation": "SEND AS IS | SEND AFTER CORRECTIONS | DO NOT SEND",
  "approved_summary": [],
  "flagged_issues": [
    {
      "section": "",
      "issue": "",
      "severity": "HIGH | MEDIUM | LOW",
      "correction_rule": ""
    }
  ]
}

Strictly flag invented or unsupported exact contact details, deadlines, SAR values, tender references, and source URLs.
quality_score must be an integer from 0 to 10 only.

Research package:
${JSON.stringify(compactResearch, null, 2)}`;

  const text = await askClaude({ system, prompt, maxTokens: 4000 });
  return parseJsonFromModel(text);
}

function getReportProfile(reportType) {
  if (reportType === 'daily') {
    return {
      label: 'Daily Short',
      summaryLines: 4,
      priorityProjects: 3,
      gigaProjects: 0,
      marketEntrants: 5,
      officeEntrants: 5,
      activeTenders: 5,
      competitors: 0,
      bdActions: 10,
      accounts: 10
    };
  }

  return {
    label: 'Weekly Deep',
    summaryLines: 5,
    priorityProjects: 5,
    gigaProjects: 7,
    marketEntrants: 10,
    officeEntrants: 10,
    activeTenders: 10,
    competitors: 5,
    bdActions: 10,
    accounts: 10
  };
}

export async function composeStructuredReport(research, audit, today, reportType = 'weekly') {
  const profile = getReportProfile(reportType);
  const system = 'You are a senior BD intelligence editor for FORM in Riyadh. You produce concise, useful, source-safe sales intelligence.';
  const baseRules = `Today is ${today}.
Report type: ${profile.label}.

Rules:
- Never invent exact facts.
- If a factual field is missing or unsupported, write "Not publicly verified".
- Use VERIFIED only when a source URL supports the item.
- Use MARKET INTELLIGENCE only for interpretation or prioritization.
- Keep each item concise.
- Do not create empty filler cards.
- Every card must be anchored to a real named company, brand, project, platform, developer, operator, consultant, or source-supported account.
- Prefer practical contact route information over blank direct contact details.

Required counts:
- high_priority_projects: up to ${profile.priorityProjects} items.
- giga_project_updates: ${profile.gigaProjects} items when possible. For weekly, use one each for NEOM, Qiddiya, Diriyah, Red Sea Global, King Salman Park, ROSHN, and KAFD. For daily, skip if not directly actionable.
- new_market_entrants: ${profile.marketEntrants} items when possible. Use restaurants, cafes, hotels, retail brands, luxury brands, entertainment operators, and hospitality operators entering or expanding in Saudi/Riyadh.
- new_office_entrants: ${profile.officeEntrants} items when possible. Use companies opening or expanding Riyadh/Saudi offices, regional headquarters, branches, professional-services offices, tech offices, finance offices, healthcare corporate offices, and industrial/energy corporate offices.
- active_tenders: ${profile.activeTenders} items when possible. Use fit-out, interiors, commercial packages, hospitality, retail, F&B, office, procurement, and RFP opportunities.
- competitor_intelligence: ${profile.competitors} items when possible.
- bd_actions_today: ${profile.bdActions} items, make them weekly actions and label them as this_week_priority.
- accounts_to_call: ${profile.accounts} items tied directly to either new_market_entrants, new_office_entrants, or active_tenders.

Do not create blank filler cards. A card is blank filler if its title/account/project/brand/client is "Not publicly verified". If you cannot find 10 fully verified entrants or tenders, use credible MARKET INTELLIGENCE cards based on a real source-supported company, project owner, developer, hotel operator, mall, brand group, or tender platform. It is acceptable for fields like phone, email, SAR value, or exact deadline to be "Not publicly verified", but the card itself must be anchored to a real named account, project, brand, or platform.

For cards, use clear keys such as title, client, sector, location, value, stage, badge, why_pursue, source_url, first_step, deadline, office_signal, likely_workplace_need, contact_name, contact_title, contact_company, phone, email, linkedin, target_role_if_contact_not_verified.

Contact rules:
- Include public contact names and titles when source-supported.
- If a direct phone/email/LinkedIn is not source-supported, write "Not publicly verified".
- If no person is source-supported, provide the most relevant target role or team, such as "Procurement Director", "Development Director", "Leasing Manager", "Franchise Development", or "Projects Department".
- Do not invent private mobile numbers or personal emails.`;

  async function composePart({ name, instructions, researchIds, maxTokens = 5000 }) {
    const scopedResearch = compactResearchForModel(
      research.filter((item) => researchIds.includes(item.id)),
      { answerLimit: 1000, searchResultsLimit: 2 }
    );
    const prompt = `${baseRules}

Task: ${name}

${instructions}

Research package:
${JSON.stringify(scopedResearch, null, 2)}

Audit:
${JSON.stringify(audit, null, 2)}`;

    return askClaudeJson({ system, prompt, maxTokens });
  }

  const overview = await composePart({
    name: 'Create executive summary, high-priority projects, and giga-project updates.',
    researchIds: ['executive_summary', 'priority_projects', 'giga_projects'],
    instructions: `Return an object with exactly these keys:
{
  "summary_lines": [],
  "high_priority_projects": [],
  "giga_project_updates": [],
  "sources_researched": []
}

summary_lines: ${profile.summaryLines} lines.
high_priority_projects: up to ${profile.priorityProjects} cards.
giga_project_updates: ${profile.gigaProjects} cards when possible. For weekly, one each for NEOM, Qiddiya, Diriyah, Red Sea Global, King Salman Park, ROSHN, and KAFD. For daily, return an empty array unless there is a directly actionable current update.`,
    maxTokens: 5000
  });

  const pipeline = await composePart({
    name: 'Create new market entrants, new office entrants, and active tenders.',
    researchIds: [
      'market_entrants_fb',
      'market_entrants_franchise',
      'market_entrants_hotels',
      'market_entrants_retail',
      'market_entrants_entertainment',
      'office_entrants_rhq',
      'office_entrants_finance',
      'office_entrants_professional_services',
      'office_entrants_industrial_healthcare',
      'office_entrants_hiring_signals',
      'active_tenders_public',
      'active_tenders_government',
      'active_tenders_giga',
      'active_tenders_developers',
      'active_tenders_commercial',
      'active_tenders_hospitality',
      'active_tenders_workplace'
    ],
    instructions: `Return an object with exactly these keys:
{
  "new_market_entrants": [],
  "new_office_entrants": [],
  "active_tenders": [],
  "sources_researched": []
}

new_market_entrants: ${profile.marketEntrants} cards when possible.
new_office_entrants: ${profile.officeEntrants} cards when possible. Focus on early workplace fit-out signals: new Saudi/Riyadh office, regional HQ, office relocation, leased space, hiring wave, country launch, executive appointment, or branch opening. Each card should include company, sector, office_signal, location, likely_workplace_need, target_role_if_contact_not_verified, source_url, and first_step.
active_tenders: ${profile.activeTenders} cards when possible.
For active_tenders, it is acceptable to include named EOI, prequalification, procurement signal, contractor prequalification, package award, or near-term procurement watchlist items when a formal RFP is not yet public. Mark those as MARKET INTELLIGENCE if needed, but keep them named, sourced, and practical for BD.
Do not use cards whose title, brand, client, company, or project is "Not publicly verified".`,
    maxTokens: 6500
  });

  const actions = await composePart({
    name: 'Create competitor intelligence, weekly BD actions, and accounts to call.',
    researchIds: [
      'competitors_saudi',
      'competitors_gcc',
      'bd_actions',
      'accounts',
      'office_entrants_rhq',
      'office_entrants_finance',
      'office_entrants_professional_services',
      'office_entrants_industrial_healthcare',
      'office_entrants_hiring_signals',
      'market_entrants_fb',
      'market_entrants_franchise',
      'market_entrants_hotels',
      'market_entrants_retail',
      'market_entrants_entertainment',
      'active_tenders_public',
      'active_tenders_government',
      'active_tenders_giga',
      'active_tenders_developers',
      'active_tenders_commercial',
      'active_tenders_hospitality',
      'active_tenders_workplace'
    ],
    instructions: `Return an object with exactly these keys:
{
  "competitor_intelligence": [],
  "bd_actions_today": [],
  "accounts_to_call": [],
  "sources_researched": []
}

competitor_intelligence: ${profile.competitors} cards when possible. For daily, return an empty array unless there is a high-signal competitor move.
bd_actions_today: ${profile.bdActions} weekly action cards. Each card should include this_week_priority, target_account, target_role, opening_line, reason_now, and source_url when available.
accounts_to_call: ${profile.accounts} cards tied to new entrants, new office entrants, or active tenders. Include account, reason, contact_name if public, contact_title if public, contact_company, target_role_if_contact_not_verified, source_url, and first_step.
At least 4 accounts_to_call should be workplace/office-entry targets when source-supported. For those, use target roles like Country Manager, Real Estate Director, Workplace Director, Facilities Director, Office Manager, Procurement Director, or Head of Operations.
Do not create blank accounts. If no named person is public, use a named company/account and the best target role.`,
    maxTokens: 6500
  });

  const sources = [
    ...(overview.sources_researched || []),
    ...(pipeline.sources_researched || []),
    ...(actions.sources_researched || [])
  ];

  const fallbackTenderCards = buildTenderCardsFromResearch(research);
  const activeTenders = (pipeline.active_tenders || []).length
    ? pipeline.active_tenders
    : fallbackTenderCards;

  return {
    summary_lines: overview.summary_lines || [],
    high_priority_projects: overview.high_priority_projects || [],
    giga_project_updates: overview.giga_project_updates || [],
    new_market_entrants: pipeline.new_market_entrants || [],
    new_office_entrants: pipeline.new_office_entrants || [],
    active_tenders: activeTenders,
    competitor_intelligence: actions.competitor_intelligence || [],
    bd_actions_today: actions.bd_actions_today || [],
    accounts_to_call: actions.accounts_to_call || [],
    sources_researched: [...new Set(sources.filter(Boolean))]
  };
}

export function renderHtmlReport(report, audit, today, reportType = 'weekly') {
  const profile = getReportProfile(reportType);
  const summary = (report.summary_lines || [])
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('\n');

  const sources = (report.sources_researched || [])
    .map((source) => `<li>${escapeHtml(source)}</li>`)
    .join('');

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>FORM BD Intelligence Report</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 760px; margin: 0 auto; color: #333; background: #fff; }
    .header { background: linear-gradient(135deg, #C04828, #E8593C); color: #fff; padding: 28px 24px; border-radius: 8px 8px 0 0; text-align: center; }
    .header h1 { margin: 0; font-size: 26px; }
    .header p { margin: 8px 0 0; color: rgba(255,255,255,.85); font-size: 13px; }
    .banner { background: #F6FFF8; border-bottom: 1px solid #D7EEDB; color: #2E7D32; padding: 12px 24px; font-weight: bold; font-size: 13px; }
    .section { padding: 20px 24px; border-bottom: 1px solid #eee; }
    h2 { color: #C04828; font-size: 14px; text-transform: uppercase; letter-spacing: .5px; margin: 0 0 12px; }
    h3 { margin: 0 0 8px; font-size: 15px; color: #333; }
    p { font-size: 13px; line-height: 1.6; margin: 5px 0; }
    .card { border-left: 4px solid #C04828; padding: 10px 14px; border-radius: 0 8px 8px 0; margin: 10px 0; }
    .footer { background: #FFF8F6; border-top: 2px solid #C04828; padding: 16px 24px; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${reportType === 'daily' ? 'FORM Daily BD Actions' : 'FORM Weekly BD Intelligence Report'}</h1>
    <p>${escapeHtml(profile.label)} - Riyadh, Saudi Arabia - ${escapeHtml(today)}</p>
  </div>
  <div class="banner">Quality score: ${escapeHtml(audit.quality_score)}/10 - ${escapeHtml(audit.recommendation)} - Unsupported facts are marked Not publicly verified.</div>

  <div class="section">
    <h2>Executive Summary</h2>
    ${summary || '<p>No source-supported executive summary was generated.</p>'}
  </div>

  <div class="section"><h2>High-Priority Projects</h2>${renderCards(report.high_priority_projects)}</div>
  <div class="section"><h2>Giga-Project Updates</h2>${renderCards(report.giga_project_updates)}</div>
  <div class="section"><h2>New Market Entrants</h2>${renderCards(report.new_market_entrants)}</div>
  <div class="section"><h2>New Office Entrants And Workplace Pipeline</h2>${renderCards(report.new_office_entrants)}</div>
  <div class="section"><h2>Active Tenders And RFPs</h2>${renderCards(report.active_tenders)}</div>
  <div class="section"><h2>Competitor Intelligence</h2>${renderCards(report.competitor_intelligence)}</div>
  <div class="section"><h2>BD Actions For The Week</h2>${renderCards(report.bd_actions_today, '#2E7D32', '#F6FFF8')}</div>
  <div class="section"><h2>Accounts To Call This Week</h2>${renderCards(report.accounts_to_call, '#3B5EA6', '#F8F9FF')}</div>

  <div class="footer">
    <strong>Sources researched</strong>
    <ul>${sources}</ul>
    <p>Generated at ${escapeHtml(new Date().toISOString())}</p>
  </div>
</body>
</html>`;
}

export function renderFallbackHtml({ research, audit, today, error }) {
  const approved = (audit?.approved_summary || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  const flagged = (audit?.flagged_issues || [])
    .map((issue) => `<div style="border-left:4px solid #C04828;background:#FFFAF9;padding:10px 14px;border-radius:0 8px 8px 0;margin:10px 0;">
      <p><strong>Section:</strong> ${escapeHtml(issue.section)}</p>
      <p><strong>Issue:</strong> ${escapeHtml(issue.issue)}</p>
      <p><strong>Severity:</strong> ${escapeHtml(issue.severity)}</p>
      <p><strong>Correction:</strong> ${escapeHtml(issue.correction_rule)}</p>
    </div>`)
    .join('');

  const researchSummary = (research || [])
    .map((item) => `<div style="border-left:4px solid #C04828;background:#FFFAF9;padding:10px 14px;border-radius:0 8px 8px 0;margin:10px 0;">
      <p><strong>${escapeHtml(item.title)}</strong></p>
      <p><strong>Sources found:</strong> ${escapeHtml((item.searchResults || []).length)}</p>
      <p><strong>Top citations:</strong> ${escapeHtml((item.citations || []).slice(0, 3).join(', ') || 'None')}</p>
      <p>${escapeHtml(String(item.answer || '').slice(0, 500))}${String(item.answer || '').length > 500 ? '...' : ''}</p>
    </div>`)
    .join('');

  return `<!doctype html>
<html>
<body style="font-family:Arial,sans-serif;max-width:760px;margin:0 auto;color:#333;background:#fff">
  <div style="background:linear-gradient(135deg,#C04828,#E8593C);color:#fff;padding:28px 24px;border-radius:8px 8px 0 0;text-align:center">
    <h1 style="margin:0;font-size:26px">FORM Weekly BD Intelligence Report</h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,.85);font-size:13px">Manual Review Needed - Riyadh, Saudi Arabia - ${escapeHtml(today)}</p>
  </div>
  <div style="background:#FFF8F6;border-bottom:1px solid #f0e0dc;padding:14px 24px">
    <p style="margin:0;font-size:13px"><strong>Issue:</strong> ${escapeHtml(error.message)}</p>
    <p style="margin:8px 0 0;font-size:13px">The report engine hit a formatting or rate-limit problem, so this fallback email shows the useful findings without dumping raw code.</p>
  </div>
  <div style="padding:20px 24px;border-bottom:1px solid #eee">
    <h2 style="color:#C04828;font-size:14px;text-transform:uppercase;margin:0 0 12px">Approved Highlights</h2>
    <ul style="padding-left:18px;margin:0">${approved || '<li>No approved highlights were returned.</li>'}</ul>
  </div>
  <div style="padding:20px 24px;border-bottom:1px solid #eee">
    <h2 style="color:#C04828;font-size:14px;text-transform:uppercase;margin:0 0 12px">Corrections Needed</h2>
    ${flagged || '<p>No specific flagged issues were returned.</p>'}
  </div>
  <div style="padding:20px 24px;border-bottom:1px solid #eee">
    <h2 style="color:#C04828;font-size:14px;text-transform:uppercase;margin:0 0 12px">Research Snapshot</h2>
    ${researchSummary || '<p>No research snapshot available.</p>'}
  </div>
  <div style="background:#FFF8F6;border-top:2px solid #C04828;padding:16px 24px;font-size:12px">
    <p style="margin:0">The full raw research and audit files are saved locally in the matching report folder.</p>
  </div>
</body>
</html>`;
}
