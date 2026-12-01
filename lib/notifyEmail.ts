import nodemailer from 'nodemailer';

export interface RegistrationNotificationPayload {
  id: string;
  gender: 'bride' | 'groom';
  displayName: string;
  age: number;
  height: string;
  city: string;
  area: string;
  maritalStatus: string;
  education: string;
  educationCategory: string;
  profession: string;
  professionCategory: string;
  caste: string;
  sect: string;
  fatherOccupation: string;
  siblings: string;
  residence: string;
  partnerPreference: string;
  guardianPhone: string;
  guardianEmail?: string;
}

export interface EmailNotificationResult {
  ok: boolean;
  delivered: boolean;
  provider?: 'smtp' | 'resend';
  reason?: 'email_not_configured' | 'delivery_failed' | 'invalid_payload';
  message?: string;
}

export const DEFAULT_ADMIN_EMAIL = 'mianmuaraj0@gmail.com';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanField(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `92${digits.slice(1)}`;
  }
  if (digits.startsWith('92')) {
    return digits;
  }
  return `92${digits}`;
}

export function isEmailDeliveryConfigured(): boolean {
  const hasSmtp = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  return hasSmtp || hasResend;
}

export function validateNotificationPayload(
  raw: unknown
): RegistrationNotificationPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const id = cleanField(obj.id, 24);
  const gender = obj.gender === 'bride' || obj.gender === 'groom' ? obj.gender : null;
  const displayName = cleanField(obj.displayName, 80);
  const age = typeof obj.age === 'number' ? obj.age : Number(obj.age);
  const height = cleanField(obj.height, 20);
  const city = cleanField(obj.city, 40);
  const area = cleanField(obj.area, 80);
  const maritalStatus = cleanField(obj.maritalStatus, 30);
  const education = cleanField(obj.education, 120);
  const educationCategory = cleanField(obj.educationCategory, 60);
  const profession = cleanField(obj.profession, 120);
  const professionCategory = cleanField(obj.professionCategory, 60);
  const caste = cleanField(obj.caste, 50);
  const sect = cleanField(obj.sect, 40);
  const fatherOccupation = cleanField(obj.fatherOccupation, 120);
  const siblings = cleanField(obj.siblings, 120) || 'Not specified';
  const residence = cleanField(obj.residence, 140) || `${area}, ${city}`;
  const partnerPreference = cleanField(obj.partnerPreference, 600);
  const guardianPhone = cleanField(obj.guardianPhone, 20);
  const guardianEmail = cleanField(obj.guardianEmail, 120);

  if (
    !/^[a-zA-Z0-9_-]{4,24}$/.test(id) ||
    !gender ||
    displayName.length < 2 ||
    Number.isNaN(age) ||
    age < 18 ||
    age > 65 ||
    !height ||
    !city ||
    !area ||
    !education ||
    !profession ||
    !caste ||
    !fatherOccupation ||
    partnerPreference.length < 5 ||
    !/^(\+92|0)?[0-9\s-]{9,18}$/.test(guardianPhone)
  ) {
    return null;
  }

  return {
    id,
    gender,
    displayName,
    age,
    height,
    city,
    area,
    maritalStatus,
    education,
    educationCategory,
    profession,
    professionCategory,
    caste,
    sect,
    fatherOccupation,
    siblings,
    residence,
    partnerPreference,
    guardianPhone,
    ...(guardianEmail ? {guardianEmail} : {}),
  };
}

export async function sendRegistrationNotificationEmail(
  rawPayload: unknown
): Promise<EmailNotificationResult> {
  const payload = validateNotificationPayload(rawPayload);
  if (!payload) {
    return {
      ok: false,
      delivered: false,
      reason: 'invalid_payload',
      message: 'Invalid registration details supplied.',
    };
  }

  const recipientEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;
  const genderLabel = payload.gender === 'bride' ? 'Bride Profile' : 'Groom Profile';
  const waDigits = toWhatsAppDigits(payload.guardianPhone);
  const replyWaText = encodeURIComponent(
    `Assalam-o-Alaikum, this is Sufi Marriage Bureau regarding your registered profile ${payload.id} (${payload.displayName}).`
  );
  const replyWaUrl = `https://wa.me/${waDigits}?text=${replyWaText}`;

  const subject = `New ${genderLabel} Registered: ${payload.id} — ${payload.displayName} (${payload.city})`;

  const textBody = [
    `Sufi Marriage Bureau — New Registration Alert`,
    `================================================`,
    `Dossier Code: ${payload.id}`,
    `Category: ${genderLabel}`,
    `Candidate Name: ${payload.displayName}`,
    `Age / Height: ${payload.age} yrs | ${payload.height}`,
    `Marital Status: ${payload.maritalStatus}`,
    `City & Locality: ${payload.city} (${payload.area})`,
    `Education: ${payload.education} [${payload.educationCategory}]`,
    `Profession: ${payload.profession} [${payload.professionCategory}]`,
    `Caste & Sect: ${payload.caste} (${payload.sect})`,
    `Father's Occupation: ${payload.fatherOccupation}`,
    `Siblings: ${payload.siblings}`,
    `Residence: ${payload.residence}`,
    `Partner Expectations: ${payload.partnerPreference}`,
    ``,
    `Confidential Guardian Contact:`,
    `Mobile / WhatsApp: ${payload.guardianPhone}`,
    ...(payload.guardianEmail ? [`Email: ${payload.guardianEmail}`] : []),
    `Message Guardian on WhatsApp: ${replyWaUrl}`,
  ].join('\n');

  const htmlBody = `
  <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #FAF9F5; border: 1px solid #D8B45A; border-radius: 12px; overflow: hidden;">
    <div style="background: #071D15; color: #FAF9F5; padding: 24px 28px; border-bottom: 3px solid #E8C86E;">
      <p style="margin: 0; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #E8C86E;">Sufi Marriage Bureau Pakistan</p>
      <h1 style="margin: 6px 0 0; font-size: 22px; font-weight: 600;">New ${escapeHtml(genderLabel)} Submitted (${escapeHtml(payload.id)})</h1>
    </div>
    <div style="padding: 24px 28px; color: #10241C; font-size: 14px; line-height: 1.6;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 6px 0; color: #556; width: 170px;"><strong>Dossier ID</strong></td><td>${escapeHtml(payload.id)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Candidate Name</strong></td><td>${escapeHtml(payload.displayName)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Age &amp; Height</strong></td><td>${escapeHtml(payload.age)} years | ${escapeHtml(payload.height)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Marital Status</strong></td><td>${escapeHtml(payload.maritalStatus)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>City &amp; Area</strong></td><td>${escapeHtml(payload.city)} — ${escapeHtml(payload.area)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Education</strong></td><td>${escapeHtml(payload.education)} (${escapeHtml(payload.educationCategory)})</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Profession</strong></td><td>${escapeHtml(payload.profession)} (${escapeHtml(payload.professionCategory)})</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Caste &amp; Sect</strong></td><td>${escapeHtml(payload.caste)} (${escapeHtml(payload.sect)})</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Father's Occupation</strong></td><td>${escapeHtml(payload.fatherOccupation)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Siblings</strong></td><td>${escapeHtml(payload.siblings)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Residence</strong></td><td>${escapeHtml(payload.residence)}</td></tr>
      </table>

      <div style="margin-top: 16px; padding: 14px; background: #FFFFFF; border: 1px solid #E5E0D0; border-radius: 8px;">
        <strong style="display: block; margin-bottom: 4px; color: #0A2E22;">Partner &amp; Family Expectations</strong>
        <span>${escapeHtml(payload.partnerPreference)}</span>
      </div>

      <div style="margin-top: 16px; padding: 16px; background: #0A2E22; color: #FAF9F5; border-radius: 8px;">
        <p style="margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #E8C86E;">Confidential Guardian Contact</p>
        <p style="margin: 0; font-size: 16px; font-weight: bold;">Mobile / WhatsApp: ${escapeHtml(payload.guardianPhone)}</p>
        ${payload.guardianEmail ? `<p style="margin: 4px 0 0; font-size: 13px;">Email: ${escapeHtml(payload.guardianEmail)}</p>` : ''}
        <p style="margin: 14px 0 0;">
          <a href="${escapeHtml(replyWaUrl)}" style="display: inline-block; background: #E8C86E; color: #071D15; padding: 10px 16px; border-radius: 6px; text-decoration: none; font-weight: bold;">Message Guardian on WhatsApp</a>
        </p>
      </div>
    </div>
  </div>`;

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || '465');

  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: `"Sufi Marriage Bureau" <${smtpUser}>`,
        to: recipientEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });

      return {ok: true, delivered: true, provider: 'smtp'};
    } catch (err) {
      console.error('SMTP email delivery failed:', err);
      return {
        ok: true,
        delivered: false,
        provider: 'smtp',
        reason: 'delivery_failed',
        message: 'Email delivery failed on SMTP transport.',
      };
    }
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (resendApiKey) {
    try {
      const fromAddress =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        'Sufi Marriage Bureau <onboarding@resend.dev>';
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [recipientEmail],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('Resend API delivery failed:', errText);
        return {
          ok: true,
          delivered: false,
          provider: 'resend',
          reason: 'delivery_failed',
        };
      }

      return {ok: true, delivered: true, provider: 'resend'};
    } catch (err) {
      console.error('Resend API request failed:', err);
      return {
        ok: true,
        delivered: false,
        provider: 'resend',
        reason: 'delivery_failed',
      };
    }
  }

  return {
    ok: true,
    delivered: false,
    reason: 'email_not_configured',
    message: 'Email transport credentials are not configured on the server.',
  };
}
