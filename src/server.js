import http from 'node:http';
import { config } from './config.js';
import { runReport } from './runner.js';

let running = false;

function json(res, statusCode, body) {
  res.writeHead(statusCode, {
    'content-type': 'application/json'
  });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 10000) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!data) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Request body must be valid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function isAuthorized(req) {
  if (!config.report.triggerSecret) return true;
  const expected = `Bearer ${config.report.triggerSecret}`;
  return req.headers.authorization === expected;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/health') {
      json(res, 200, { ok: true, service: 'form-bd-intelligence-reporter' });
      return;
    }

    if (req.method === 'POST' && req.url === '/run-report') {
      if (!isAuthorized(req)) {
        json(res, 401, { ok: false, error: 'Unauthorized' });
        return;
      }

      if (running) {
        json(res, 409, { ok: false, error: 'Report run already in progress' });
        return;
      }

      const body = await readJson(req);
      running = true;

      try {
        const result = await runReport({
          sendEmail: body.sendEmail !== undefined ? Boolean(body.sendEmail) : config.email.send,
          reportType: 'weekly'
        });
        json(res, 200, result);
      } finally {
        running = false;
      }
      return;
    }

    json(res, 404, { ok: false, error: 'Not found' });
  } catch (error) {
    json(res, 500, { ok: false, error: error.message });
  }
});

server.listen(config.report.port, () => {
  console.log(`FORM BD reporter listening on port ${config.report.port}`);
});
