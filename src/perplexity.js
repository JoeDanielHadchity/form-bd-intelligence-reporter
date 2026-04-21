import { config } from './config.js';
import { postJson } from './http.js';

const SYSTEM_PROMPT = `You are a Saudi business-development research analyst for FORM, a premium fit-out and design-build company in Riyadh.

FORM cares about commercial interiors, turnkey fit-out, offices, F&B restaurants, hospitality, retail, and high-end commercial spaces.

Rules:
- Use web-grounded facts only.
- Never invent project names, client names, SAR values, emails, phone numbers, LinkedIn URLs, tender deadlines, reference numbers, or source URLs.
- If a factual detail is not source-supported, write "Not publicly verified".
- Label facts as VERIFIED only when a credible source supports them.
- Label interpretation as MARKET INTELLIGENCE.
- Prefer fewer strong findings over many weak findings.`;

export const researchSections = [
  {
    id: 'executive_summary',
    title: 'Executive Summary Signals',
    query: 'Saudi Arabia Riyadh construction fit-out commercial interiors office hospitality retail project awards tenders current 2026'
  },
  {
    id: 'priority_projects',
    title: 'High-Priority Projects',
    query: 'Riyadh commercial development office hotel retail F&B fit-out project tender award Saudi Arabia 2026'
  },
  {
    id: 'giga_projects',
    title: 'Giga-Project Updates',
    query: 'NEOM Qiddiya Diriyah Red Sea Global King Salman Park ROSHN KAFD fit-out interiors hospitality retail office updates 2026'
  },
  {
    id: 'market_entrants_fb',
    title: 'New F&B Market Entrants',
    query: 'new restaurant hotel cafe retail luxury brand hotel operator entering Riyadh Saudi Arabia 2026 expansion opening fit-out opportunity'
  },
  {
    id: 'market_entrants_franchise',
    title: 'New Restaurant And Cafe Franchise Entrants',
    query: 'new restaurant franchise cafe chain entering Riyadh Saudi Arabia 2026 opening expansion master franchise'
  },
  {
    id: 'market_entrants_hotels',
    title: 'New Hotel And Hospitality Entrants',
    query: 'new hotel resort hospitality operator opening Riyadh Saudi Arabia 2026 announced signed pipeline branded residences'
  },
  {
    id: 'market_entrants_retail',
    title: 'New Retail And Luxury Entrants',
    query: 'new retail luxury fashion beauty entertainment brand entering Riyadh Saudi Arabia 2026 mall opening store expansion'
  },
  {
    id: 'market_entrants_entertainment',
    title: 'New Entertainment And Lifestyle Entrants',
    query: 'new entertainment leisure lifestyle operator entering Riyadh Saudi Arabia 2026 opening expansion venue'
  },
  {
    id: 'office_entrants_rhq',
    title: 'New Office Entrants And Regional Headquarters',
    query: 'company opens regional headquarters Riyadh Saudi Arabia 2026 new office expansion workplace office fit-out'
  },
  {
    id: 'office_entrants_finance',
    title: 'Finance And Fintech Office Expansions',
    query: 'bank fintech financial services opens office regional headquarters Riyadh Saudi Arabia 2026 workplace'
  },
  {
    id: 'office_entrants_professional_services',
    title: 'Professional Services And Tech Office Expansions',
    query: 'consulting technology finance company opens office Riyadh Saudi Arabia 2026 regional headquarters workplace'
  },
  {
    id: 'office_entrants_industrial_healthcare',
    title: 'Industrial Healthcare And Corporate Office Expansions',
    query: 'international company expands Saudi Arabia Riyadh office headquarters healthcare industrial energy 2026 workplace fit-out'
  },
  {
    id: 'office_entrants_hiring_signals',
    title: 'Office Expansion Hiring Signals',
    query: 'company hiring Riyadh Saudi Arabia new office regional headquarters country manager facilities manager 2026'
  },
  {
    id: 'active_tenders_public',
    title: 'Public Active Tenders and RFPs',
    query: 'Saudi Arabia Riyadh fit-out interior design commercial office hospitality retail tender RFP procurement deadline 2026 Etimad MEED BNC'
  },
  {
    id: 'active_tenders_government',
    title: 'Government Procurement And Official Tender Sources',
    query: 'site:etimad.sa OR site:ncp.gov.sa OR site:rcrc.gov.sa OR site:misa.gov.sa OR site:momrah.gov.sa OR site:mos.gov.sa Riyadh Saudi tender EOI prequalification procurement office retail hospitality fit-out 2026'
  },
  {
    id: 'active_tenders_giga',
    title: 'Giga-Project Tender Packages',
    query: 'NEOM Qiddiya Diriyah Red Sea Global KAFD ROSHN Riyadh tender package interior fit-out retail hospitality office 2026'
  },
  {
    id: 'active_tenders_developers',
    title: 'Developer And Project Owner Procurement Sources',
    query: 'site:diriyah.sa OR site:redseaglobal.com OR site:roshn.sa OR site:kafd.sa OR site:neom.com OR site:qiddiya.com OR site:newmurabba.com tender procurement EOI prequalification retail hospitality office fit-out 2026'
  },
  {
    id: 'active_tenders_commercial',
    title: 'Commercial Fit-Out Tender Signals',
    query: 'Riyadh commercial office retail hospitality mall restaurant fit-out tender contractor prequalification award 2026 Saudi Arabia'
  },
  {
    id: 'active_tenders_hospitality',
    title: 'Hospitality And F&B Procurement Signals',
    query: 'Saudi Arabia Riyadh hotel restaurant cafe hospitality fit-out tender procurement prequalification 2026'
  },
  {
    id: 'active_tenders_workplace',
    title: 'Office And Workplace Fit-Out Procurement Signals',
    query: 'Riyadh Saudi Arabia office workplace fit-out tender RFP procurement office interiors prequalification 2026'
  },
  {
    id: 'competitors_saudi',
    title: 'Saudi Competitor Intelligence',
    query: 'Saudi Arabia Riyadh fit-out interior design contractor award commercial hospitality retail office competitor 2026'
  },
  {
    id: 'competitors_gcc',
    title: 'GCC Competitor Intelligence',
    query: 'GCC UAE Saudi fit-out interior contractor award hospitality retail office 2026 competitor expansion Riyadh'
  },
  {
    id: 'bd_actions',
    title: 'BD Actions',
    query: 'Riyadh commercial real estate hospitality retail office development announcements 2026 business development contacts public sources'
  },
  {
    id: 'accounts',
    title: 'Accounts To Call',
    query: 'Riyadh Saudi Arabia developers hospitality retail office giga project procurement public contacts 2026'
  }
];

export async function runResearchSection(section, today) {
  const prompt = `Today is ${today}.

Research area: ${section.title}
Search query: ${section.query}

Return a concise research brief for FORM. Include:
1. Top source-supported findings.
2. Why each finding matters to a fit-out/design-build BD manager.
3. Source URLs.
4. Missing details explicitly marked as "Not publicly verified".
5. For new entrants, search broadly enough to find specific brands, operators, hotels, restaurants, cafes, retailers, mall tenants, and franchise groups.
6. For active tenders, search broadly enough to find current fit-out/interiors/commercial package opportunities and serious tender signals, including EOI, prequalification, RFP, procurement, package award, and upcoming package intelligence.
7. For contacts, include public names and titles when source-supported; otherwise include the most relevant public team or role to target.
8. Preferred source types include official announcements, project owner sites, hotel operator announcements, mall/developer news, Saudi and GCC business media, MEED, Zawya, Construction Week, Hotelier Middle East, Caterer Middle East, Arabian Business, Argaam, Etimad references, and public company pages.
9. For workplace opportunities, look for companies announcing Saudi/Riyadh offices, regional headquarters, branch openings, country launches, hiring waves, leased space, office moves, and executive appointments. These are early signals for workplace strategy, office design, and fit-out.
10. For tender and procurement searches, prioritize official and owner-side sources first: Etimad, NCP, RCRC, MISA, ministries, project-owner sites, developer procurement/vendor-registration pages, and official tender portals. Use media sites as secondary confirmation, not as the only source when an official source exists.

Do not fabricate contacts, deadlines, values, or URLs.`;

  const data = await postJson(config.perplexity.endpoint, {
    headers: {
      authorization: `Bearer ${config.perplexity.apiKey}`
    },
    body: {
      model: config.perplexity.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      max_tokens: 2600,
      temperature: 0.2,
      search_recency_filter: 'month',
      search_language_filter: ['en', 'ar'],
      web_search_options: {
        search_context_size: 'high',
        user_location: {
          country: 'SA',
          city: 'Riyadh'
        }
      }
    }
  });

  return {
    id: section.id,
    title: section.title,
    query: section.query,
    answer: data?.choices?.[0]?.message?.content || '',
    citations: data?.citations || [],
    searchResults: data?.search_results || [],
    usage: data?.usage || null
  };
}
