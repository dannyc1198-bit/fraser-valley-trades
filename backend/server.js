require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const LEADS_FILE = path.resolve(process.env.LEADS_FILE || './leads.json');

// Middleware
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json({ limit: '1mb' }));

// Nodemailer transporter
let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('[WARN] SMTP not configured — email notifications disabled.');
    return null;
  }
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  return transporter;
}

function readLeads() {
  try {
    if (fs.existsSync(LEADS_FILE)) {
      return JSON.parse(fs.readFileSync(LEADS_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('[ERROR] Failed to read leads file:', err.message);
  }
  return [];
}

function storeLead(lead) {
  const leads = readLeads();
  leads.push(lead);
  fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2), 'utf-8');
  return leads.length;
}

async function sendEmailNotification(lead) {
  const transport = getTransporter();
  if (!transport) return;

  const notificationEmail = process.env.NOTIFICATION_EMAIL;
  if (!notificationEmail) return;

  const urgencyLabels = {
    low: 'Low - No rush', medium: 'Medium - Within a few weeks',
    high: 'HIGH - Within a week', emergency: 'EMERGENCY - ASAP'
  };
  const urgencyDisplay = urgencyLabels[lead.urgency] || lead.urgency || 'Not specified';
  const isUrgent = ['high', 'emergency'].includes(lead.urgency);

  const subject = `${isUrgent ? '[URGENT] ' : ''}New Lead: ${lead.firstName} ${lead.lastName} — ${lead.service || 'General Inquiry'}`;

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e293b; border-bottom: 2px solid #f59e0b; padding-bottom: 10px;">
        New Quote Request — Fraser Valley Trades
      </h2>
      <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
        <tr><td style="padding: 8px 12px; font-weight: bold; background: #f4f4f4; width: 150px;">Name</td><td style="padding: 8px 12px;">${lead.firstName} ${lead.lastName}</td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold; background: #f4f4f4;">Phone</td><td style="padding: 8px 12px;"><a href="tel:${lead.phone}">${lead.phone}</a></td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold; background: #f4f4f4;">Email</td><td style="padding: 8px 12px;"><a href="mailto:${lead.email}">${lead.email}</a></td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold; background: #f4f4f4;">Service</td><td style="padding: 8px 12px;">${lead.service || 'N/A'}</td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold; background: #f4f4f4;">Urgency</td><td style="padding: 8px 12px; ${isUrgent ? 'color: #d32f2f; font-weight: bold;' : ''}">${urgencyDisplay}</td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold; background: #f4f4f4;">Contractor</td><td style="padding: 8px 12px;">${lead.contractorName || 'Not specified'}</td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold; background: #f4f4f4;">Submitted</td><td style="padding: 8px 12px;">${new Date(lead.submittedAt).toLocaleString()}</td></tr>
      </table>
      <div style="margin-top: 15px; padding: 12px; background: #f9f9f9; border-left: 4px solid #f59e0b;">
        <strong>Project Description:</strong><br>${lead.description || 'No description provided.'}
      </div>
      <p style="margin-top: 20px; font-size: 12px; color: #888;">Lead #${lead.id} | Source: ${lead.source || 'Direct'}</p>
    </div>`;

  try {
    await transport.sendMail({
      from: `"${process.env.FROM_NAME || 'Fraser Valley Trades'}" <${process.env.FROM_EMAIL || process.env.SMTP_USER}>`,
      to: notificationEmail,
      subject,
      html: htmlBody
    });
    console.log(`[INFO] Email sent to ${notificationEmail}`);
  } catch (err) {
    console.error('[ERROR] Failed to send email:', err.message);
  }
}

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/leads', async (req, res) => {
  try {
    const { firstName, lastName, phone, email, service, description, urgency, contractorName, source } = req.body;

    const missing = [];
    if (!firstName) missing.push('firstName');
    if (!lastName) missing.push('lastName');
    if (!phone) missing.push('phone');
    if (!email) missing.push('email');

    if (missing.length > 0) {
      return res.status(400).json({ success: false, error: 'Missing required fields', missingFields: missing });
    }

    const lead = {
      id: `FVT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      firstName, lastName, phone, email,
      service: service || '',
      description: description || '',
      urgency: urgency || 'medium',
      contractorName: contractorName || '',
      source: source || '',
      submittedAt: new Date().toISOString(),
      status: 'new'
    };

    const totalLeads = storeLead(lead);
    console.log(`[INFO] Lead ${lead.id} stored (total: ${totalLeads})`);

    sendEmailNotification(lead).catch(err => console.error('[ERROR] Email failed:', err.message));

    return res.status(201).json({ success: true, message: 'Lead received successfully', leadId: lead.id });
  } catch (err) {
    console.error('[ERROR] POST /api/leads failed:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.get('/api/leads', (req, res) => {
  const leads = readLeads();
  res.json({ success: true, count: leads.length, leads });
});

app.listen(PORT, () => {
  console.log(`\n  Fraser Valley Trades — Lead Backend\n  Running on http://localhost:${PORT}\n`);
  console.log(`  Leads file: ${LEADS_FILE}`);
  console.log(`  SMTP: ${!!process.env.SMTP_HOST ? 'configured' : 'not configured'}\n`);
});
