'use strict';

const nodemailer = require('nodemailer');
const env = require('../config/env');
const logger = require('./logger');

let transporter;

const getTransporter = async () => {
  if (transporter) return transporter;

  if (env.NODE_ENV === 'development' && (!env.SMTP_HOST || env.SMTP_HOST === 'smtp.ethereal.email')) {
    // Auto-create Ethereal test account in development
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    logger.info(`📧  Ethereal test email account: ${testAccount.user}`);
    logger.info(`📧  Preview URL base: https://ethereal.email`);
  } else {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: parseInt(env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return transporter;
};

/**
 * Send an email.
 * @param {Object} opts - { to, subject, html, text }
 */
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transport = await getTransporter();
    const info = await transport.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      html,
      text,
    });

    if (env.NODE_ENV === 'development') {
      logger.info(`📧  Email sent: ${nodemailer.getTestMessageUrl(info)}`);
    }

    return info;
  } catch (err) {
    logger.error('Email send error:', err);
    // Non-critical — don't throw; log and continue
  }
};

// ─── Email Templates ──────────────────────────────────────────────────────────

const sendWelcomeEmail = (user) =>
  sendEmail({
    to: user.email,
    subject: 'Welcome to FinPlatform 🎉',
    html: `<h2>Welcome, ${user.full_name || user.email}!</h2>
           <p>Your account and wallet have been created successfully.</p>
           <p>Start by depositing funds and exploring our services.</p>`,
  });

const sendTransactionEmail = (user, transaction) =>
  sendEmail({
    to: user.email,
    subject: `Transaction ${transaction.type} — ${transaction.status}`,
    html: `<h3>Transaction Update</h3>
           <p>Type: <strong>${transaction.type}</strong></p>
           <p>Amount: <strong>${transaction.amount}</strong></p>
           <p>Status: <strong>${transaction.status}</strong></p>
           <p>Reference: ${transaction.id}</p>`,
  });

const sendSubscriptionEmail = (user, plan, expiresAt) =>
  sendEmail({
    to: user.email,
    subject: `Subscription Active — ${plan.name}`,
    html: `<h3>Subscription Activated</h3>
           <p>Plan: <strong>${plan.name}</strong></p>
           <p>Expires: <strong>${new Date(expiresAt).toDateString()}</strong></p>`,
  });

module.exports = { sendEmail, sendWelcomeEmail, sendTransactionEmail, sendSubscriptionEmail };
