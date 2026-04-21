import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { config, validateConfig } from './config.js';
import { researchSections, runResearchSection } from './perplexity.js';
import { auditResearch, composeStructuredReport, renderFallbackHtml, renderHtmlReport } from './report.js';
import { sendReportEmail } from './email.js';

function getRiyadhDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: config.report.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function safeStamp() {
  return new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
}

async function saveJson(path, value) {
  await writeFile(path, JSON.stringify(value, null, 2), 'utf8');
}

function normalizeReportType(reportType) {
  const value = String(reportType || config.report.defaultType || 'weekly').toLowerCase();
  return value === 'weekly' ? 'weekly' : 'weekly';
}

export async function runReport({ sendEmail = config.email.send, reportType } = {}) {
  validateConfig();

  const type = normalizeReportType(reportType);
  const originalSendSetting = config.email.send;
  config.email.send = sendEmail;

  try {
    const today = getRiyadhDate();
    const runId = safeStamp();
    const reportDir = join(process.cwd(), 'reports', runId);
    await mkdir(reportDir, { recursive: true });

    console.log(`Starting FORM BD ${type} report for ${today}`);

    const selectedSections = config.report.maxSearchSections
      ? researchSections.slice(0, config.report.maxSearchSections)
      : researchSections;
    const research = [];

    for (const section of selectedSections) {
      console.log(`Researching: ${section.title}`);
      try {
        research.push(await runResearchSection(section, today));
      } catch (error) {
        research.push({
          id: section.id,
          title: section.title,
          query: section.query,
          answer: '',
          citations: [],
          searchResults: [],
          error: error.message
        });
      }
    }

    await saveJson(join(reportDir, '01-research.json'), research);

    console.log('Auditing research');
    const audit = await auditResearch(research, today);
    await saveJson(join(reportDir, '02-audit.json'), audit);

    let structuredReport;
    let html;

    try {
      console.log('Composing structured report');
      structuredReport = await composeStructuredReport(research, audit, today, type);
      await saveJson(join(reportDir, '03-structured-report.json'), structuredReport);
      html = renderHtmlReport(structuredReport, audit, today, type);
    } catch (error) {
      console.error(`Structured report failed: ${error.message}`);
      structuredReport = null;
      html = renderFallbackHtml({ research, audit, today, error });
    }

    const htmlPath = join(reportDir, 'FORM-BD-Intelligence-Report.html');
    await writeFile(htmlPath, html, 'utf8');

    const subject = `FORM Weekly BD Intelligence Report - ${today}`;
    console.log('Email step');
    const emailResult = await sendReportEmail({ subject, html });
    await saveJson(join(reportDir, '04-email-result.json'), emailResult);

    console.log(`Done. Report saved to: ${htmlPath}`);
    if (emailResult.skipped) {
      console.log(`Email not sent: ${emailResult.reason}`);
    } else {
      console.log(`Email sent: ${emailResult.messageId || 'sent'}`);
    }

    return {
      ok: true,
      today,
      reportType: type,
      runId,
      reportDir,
      htmlPath,
      email: emailResult
    };
  } finally {
    config.email.send = originalSendSetting;
  }
}
