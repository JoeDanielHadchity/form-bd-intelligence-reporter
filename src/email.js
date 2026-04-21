import nodemailer from 'nodemailer';
import { config } from './config.js';

export async function sendReportEmail({ subject, html }) {
  if (!config.email.send) {
    return { skipped: true, reason: 'SEND_EMAIL is false' };
  }

  const transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: {
      user: config.email.user,
      pass: config.email.pass
    }
  });

  return transporter.sendMail({
    from: config.email.from,
    to: config.email.to,
    subject,
    html
  });
}
