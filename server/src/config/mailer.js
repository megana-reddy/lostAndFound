import nodemailer from 'nodemailer';
import env from './env.js';

let transporter = null;

/**
 * Checks whether SMTP settings are provided for Nodemailer.
 */
export function isMailerConfigured() {
  const { host, user, pass } = env.mailer;
  return Boolean(host && user && pass);
}

/**
 * Lazily creates and returns the Nodemailer transporter.
 * Notification templates and dispatch logic are implemented in Phase 4.
 */
export function getMailTransporter() {
  if (!isMailerConfigured()) {
    throw new Error('SMTP environment variables are not fully configured for Nodemailer.');
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.mailer.host,
      port: env.mailer.port,
      secure: env.mailer.secure,
      auth: {
        user: env.mailer.user,
        pass: env.mailer.pass,
      },
    });
  }

  return transporter;
}
