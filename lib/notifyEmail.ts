import nodemailer from 'nodemailer';
import {
  WhatsAppDispatchSummary,
  sendBureauWhatsAppNotifications,
} from './notifyWhatsApp';

export interface RegistrationNotificationPayload {
  id: string;
  gender: 'bride' | 'groom';
  displayName: string;
  caste: string;
  age: number;
  height: string;
  maritalStatus: string;
  education: string;
  educationDetails?: string;
  occupation: string;
  monthlyIncome: string;
  district: string;
  tehsil: string;
  village: string;
  sect: string;
  familyDetails: string;
  partnerPreference: string;
  guardianPhone: string;
  whatsappNumber: string;
  guardianEmail?: string;
  photoDataUrl?: string;
}

export interface EmailNotificationResult {
  ok: boolean;
  delivered: boolean;
  provider?: 'smtp' | 'resend' | 'web3forms';
  reason?: 'email_not_configured' | 'delivery_failed' | 'invalid_payload';
  message?: string;
}

export const DEFAULT_ADMIN_EMAIL = 'mianmuaraj0@gmail.com';
export const DEFAULT_PUBLIC_SITE_URL = 'https://sufi-marriage-bureau.vercel.app';

export function resolvePublicSiteUrl(): string {
  const candidates = [
    process.env.PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
  ];
  for (const raw of candidates) {
    const trimmed = raw?.trim().replace(/\/+$/, '');
    if (trimmed && /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(trimmed)) {
      return trimmed;
    }
  }
  return DEFAULT_PUBLIC_SITE_URL;
}

export function buildProfileUrl(id: string): string {
  return `${resolvePublicSiteUrl()}/profile/${encodeURIComponent(id)}`;
}

export function resolveAdminNotificationEmail(): string {
  const candidate = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || '';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) {
    return candidate;
  }
  return DEFAULT_ADMIN_EMAIL;
}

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
  if (digits.startsWith('0092')) {
    return digits.slice(2);
  }
  if (digits.startsWith('0')) {
    return `92${digits.slice(1)}`;
  }
  if (digits.startsWith('92')) {
    return digits;
  }
  return `92${digits}`;
}

export function getEmailTransportDiagnostics() {
  const hasSmtp = Boolean(
    process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
  );
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasVerifiedResendFrom = Boolean(process.env.RESEND_FROM_EMAIL?.trim());
  const hasWeb3Forms = Boolean(process.env.WEB3FORMS_ACCESS_KEY?.trim());
  return {
    emailConfigured: hasSmtp || hasResend || hasWeb3Forms,
    emailReady:
      hasSmtp || hasWeb3Forms || (hasResend && hasVerifiedResendFrom),
    hasSmtp,
    hasResend,
    hasVerifiedResendFrom,
    hasWeb3Forms,
  };
}

export function isEmailDeliveryConfigured(): boolean {
  return getEmailTransportDiagnostics().emailConfigured;
}

export function validateNotificationPayload(
  raw: unknown
): RegistrationNotificationPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const id = cleanField(obj.id, 24);
  const gender = obj.gender === 'bride' || obj.gender === 'groom' ? obj.gender : null;
  const displayName = cleanField(obj.displayName, 80);
  const caste = cleanField(obj.caste, 50);
  const age = typeof obj.age === 'number' ? obj.age : Number(obj.age);
  const height = cleanField(obj.height, 24);
  const maritalStatus = cleanField(obj.maritalStatus, 30) || 'Single';
  const education = cleanField(obj.education, 60);
  const educationDetails = cleanField(obj.educationDetails, 120);
  const occupation = cleanField(obj.occupation, 120);
  const monthlyIncome = cleanField(obj.monthlyIncome, 80);
  const district = cleanField(obj.district, 40);
  const tehsil = cleanField(obj.tehsil, 60);
  const village = cleanField(obj.village, 120);
  const sect = cleanField(obj.sect, 40) || 'Sunni';
  const familyDetails = cleanField(obj.familyDetails, 400);
  const partnerPreference = cleanField(obj.partnerPreference, 600);
  const guardianPhone = cleanField(obj.guardianPhone, 20);
  const rawWhatsapp = cleanField(obj.whatsappNumber, 20) || guardianPhone;
  const guardianEmail = cleanField(obj.guardianEmail, 120);
  const rawPhoto =
    typeof obj.photoDataUrl === 'string' ? obj.photoDataUrl.trim() : '';
  const photoDataUrl =
    rawPhoto &&
    rawPhoto.length <= 150000 &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(rawPhoto)
      ? rawPhoto
      : undefined;

  if (
    !/^[a-zA-Z0-9_-]{4,24}$/.test(id) ||
    !gender ||
    displayName.length < 2 ||
    !caste ||
    Number.isNaN(age) ||
    age < 18 ||
    age > 65 ||
    !height ||
    !education ||
    !occupation ||
    !monthlyIncome ||
    !district ||
    !tehsil ||
    !village ||
    familyDetails.length < 2 ||
    partnerPreference.length < 2 ||
    !/^(\+92|0092|0)?[0-9\s-]{9,18}$/.test(guardianPhone) ||
    !/^(\+92|0092|0)?[0-9\s-]{9,18}$/.test(rawWhatsapp)
  ) {
    return null;
  }

  return {
    id,
    gender,
    displayName,
    caste,
    age,
    height,
    maritalStatus,
    education,
    ...(educationDetails ? {educationDetails} : {}),
    occupation,
    monthlyIncome,
    district,
    tehsil,
    village,
    sect,
    familyDetails,
    partnerPreference,
    guardianPhone,
    whatsappNumber: rawWhatsapp,
    ...(guardianEmail ? {guardianEmail} : {}),
    ...(photoDataUrl ? {photoDataUrl} : {}),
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

  const recipientEmail = resolveAdminNotificationEmail();
  const genderLabel = payload.gender === 'bride' ? 'Bride Profile' : 'Groom Profile';
  const profileUrl = buildProfileUrl(payload.id);
  const waDigits = toWhatsAppDigits(payload.whatsappNumber);
  const replyWaText = encodeURIComponent(
    `Assalam-o-Alaikum, this is Sufi Marriage Bureau regarding your registered profile ${payload.id} (${payload.displayName}).`
  );
  const replyWaUrl = `https://wa.me/${waDigits}?text=${replyWaText}`;

  const subject = `New ${genderLabel} Registered: ${payload.id} — ${payload.displayName} (${payload.tehsil}, ${payload.district})`;

  const textBody = [
    `نیا رشتہ موصول ہوا — Sufi Marriage Bureau`,
    `================================================`,
    `View Profile: ${profileUrl}`,
    `Registration ID: ${payload.id}`,
    `Category: ${genderLabel}`,
    `Name: ${payload.displayName}`,
    `Caste / Sect: ${payload.caste} (${payload.sect})`,
    `Age / Height: ${payload.age} yrs | ${payload.height}`,
    `Marital Status: ${payload.maritalStatus}`,
    `Education: ${payload.education}${payload.educationDetails ? ` (${payload.educationDetails})` : ''}`,
    `Occupation: ${payload.occupation}`,
    `Monthly Income: ${payload.monthlyIncome}`,
    `District: ${payload.district}`,
    `Tehsil / City: ${payload.tehsil}`,
    `Village / Chak: ${payload.village}`,
    `Family Details: ${payload.familyDetails}`,
    `Partner Preferences: ${payload.partnerPreference}`,
    `Private Photo: ${payload.photoDataUrl ? 'Attached & stored in Admin Dashboard' : 'Not provided'}`,
    ``,
    `Confidential Contact Details:`,
    `Phone Number: ${payload.guardianPhone}`,
    `WhatsApp Number: ${payload.whatsappNumber}`,
    ...(payload.guardianEmail ? [`Email: ${payload.guardianEmail}`] : []),
    `Message Applicant on WhatsApp: ${replyWaUrl}`,
  ].join('\n');

  const htmlBody = `
  <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #FAF9F5; border: 1px solid #D8B45A; border-radius: 12px; overflow: hidden;">
    <div style="background: #071D15; color: #FAF9F5; padding: 24px 28px; border-bottom: 3px solid #E8C86E;">
      <p style="margin: 0; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #E8C86E;">Sufi Marriage Bureau Punjab</p>
      <h1 style="margin: 6px 0 0; font-size: 22px; font-weight: 600;">New ${escapeHtml(genderLabel)} Submitted (${escapeHtml(payload.id)})</h1>
      <p style="margin: 14px 0 0;">
        <a href="${escapeHtml(profileUrl)}" style="display: inline-block; background: #E8C86E; color: #071D15; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px;">View Full Profile &amp; Print / PDF</a>
      </p>
    </div>
    <div style="padding: 24px 28px; color: #10241C; font-size: 14px; line-height: 1.6;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 6px 0; color: #556; width: 170px;"><strong>Registration ID</strong></td><td>${escapeHtml(payload.id)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Profile Link</strong></td><td><a href="${escapeHtml(profileUrl)}" style="color: #0A2E22; font-weight: bold;">${escapeHtml(profileUrl)}</a></td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Name</strong></td><td>${escapeHtml(payload.displayName)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Caste &amp; Sect</strong></td><td>${escapeHtml(payload.caste)} (${escapeHtml(payload.sect)})</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Age &amp; Height</strong></td><td>${escapeHtml(payload.age)} years | ${escapeHtml(payload.height)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Marital Status</strong></td><td>${escapeHtml(payload.maritalStatus)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Education</strong></td><td>${escapeHtml(payload.education)}${payload.educationDetails ? ` (${escapeHtml(payload.educationDetails)})` : ''}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Occupation</strong></td><td>${escapeHtml(payload.occupation)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Monthly Income</strong></td><td>${escapeHtml(payload.monthlyIncome)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>District</strong></td><td>${escapeHtml(payload.district)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Tehsil / City</strong></td><td>${escapeHtml(payload.tehsil)}</td></tr>
        <tr><td style="padding: 6px 0; color: #556;"><strong>Village / Chak</strong></td><td>${escapeHtml(payload.village)}</td></tr>
      </table>

      <div style="margin-top: 16px; padding: 14px; background: #FFFFFF; border: 1px solid #E5E0D0; border-radius: 8px;">
        <strong style="display: block; margin-bottom: 4px; color: #0A2E22;">Family Details</strong>
        <span>${escapeHtml(payload.familyDetails)}</span>
      </div>

      <div style="margin-top: 12px; padding: 14px; background: #FFFFFF; border: 1px solid #E5E0D0; border-radius: 8px;">
        <strong style="display: block; margin-bottom: 4px; color: #0A2E22;">Partner Preferences</strong>
        <span>${escapeHtml(payload.partnerPreference)}</span>
      </div>

      <div style="margin-top: 16px; padding: 16px; background: #0A2E22; color: #FAF9F5; border-radius: 8px;">
        <p style="margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #E8C86E;">Confidential Applicant Contact</p>
        <p style="margin: 0; font-size: 15px; font-weight: bold;">Phone Number: ${escapeHtml(payload.guardianPhone)}</p>
        <p style="margin: 4px 0 0; font-size: 15px; font-weight: bold;">WhatsApp Number: ${escapeHtml(payload.whatsappNumber)}</p>
        ${payload.guardianEmail ? `<p style="margin: 4px 0 0; font-size: 13px;">Email: ${escapeHtml(payload.guardianEmail)}</p>` : ''}
        <p style="margin: 14px 0 0;">
          <a href="${escapeHtml(replyWaUrl)}" style="display: inline-block; background: #E8C86E; color: #071D15; padding: 10px 16px; border-radius: 6px; text-decoration: none; font-weight: bold; margin-right: 8px;">Message on WhatsApp</a>
          <a href="${escapeHtml(profileUrl)}" style="display: inline-block; border: 1px solid #E8C86E; color: #E8C86E; padding: 9px 15px; border-radius: 6px; text-decoration: none; font-weight: bold;">View Profile</a>
        </p>
      </div>
    </div>
  </div>`;

  const parsedPhoto = payload.photoDataUrl?.match(
    /^data:(image\/(jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/
  );
  const photoExt = parsedPhoto?.[2] === 'png' ? 'png' : parsedPhoto?.[2] === 'webp' ? 'webp' : 'jpg';
  const photoFilename = `${payload.id}-photo.${photoExt}`;

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || '465');
  const resendApiKey = process.env.RESEND_API_KEY?.trim();

  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 6000,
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
        ...(parsedPhoto
          ? {
              attachments: [
                {
                  filename: photoFilename,
                  content: Buffer.from(parsedPhoto[3], 'base64'),
                  contentType: parsedPhoto[1],
                },
              ],
            }
          : {}),
      });

      return {ok: true, delivered: true, provider: 'smtp'};
    } catch (err) {
      console.error('SMTP email delivery failed:', err);
      if (!resendApiKey) {
        return {
          ok: true,
          delivered: false,
          provider: 'smtp',
          reason: 'delivery_failed',
          message: 'Email delivery failed on SMTP transport.',
        };
      }
    }
  }

  if (resendApiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const customFrom = process.env.RESEND_FROM_EMAIL?.trim();
      const fromAddress =
        customFrom || 'Sufi Marriage Bureau <onboarding@resend.dev>';
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: controller.signal,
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
          ...(parsedPhoto
            ? {
                attachments: [
                  {
                    filename: photoFilename,
                    content: parsedPhoto[3],
                  },
                ],
              }
            : {}),
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('Resend API delivery failed:', response.status, errText);
        let parsedErrMsg = '';
        try {
          const parsed = JSON.parse(errText) as {message?: string};
          parsedErrMsg = parsed.message ? ` (${parsed.message})` : '';
        } catch {
          // Ignore non-JSON body
        }
        const needsDomain = !customFrom && response.status === 403;
        if (!process.env.WEB3FORMS_ACCESS_KEY?.trim()) {
          return {
            ok: true,
            delivered: false,
            provider: 'resend',
            reason: 'delivery_failed',
            message: needsDomain
              ? `Resend requires a verified RESEND_FROM_EMAIL domain or Gmail SMTP credentials${parsedErrMsg}.`
              : `Resend API rejected request [${response.status}]${parsedErrMsg}. Configure Gmail SMTP_USER + SMTP_PASS or a valid RESEND_API_KEY.`,
          };
        }
      } else {
        return {ok: true, delivered: true, provider: 'resend'};
      }
    } catch (err) {
      console.error('Resend API request failed:', err);
      if (!process.env.WEB3FORMS_ACCESS_KEY?.trim()) {
        return {
          ok: true,
          delivered: false,
          provider: 'resend',
          reason: 'delivery_failed',
          message: 'Email request timed out or failed on Resend transport.',
        };
      }
    } finally {
      clearTimeout(timer);
    }
  }

  const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  if (web3formsKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: web3formsKey,
          subject,
          from_name: 'Sufi Marriage Bureau',
          email: payload.guardianEmail || recipientEmail,
          message: textBody,
        }),
      });
      if (response.ok) {
        const resultJson = (await response.json()) as {success?: boolean};
        if (resultJson.success) {
          return {ok: true, delivered: true, provider: 'web3forms'};
        }
      }
      return {
        ok: true,
        delivered: false,
        provider: 'web3forms',
        reason: 'delivery_failed',
        message: 'Web3Forms email delivery failed.',
      };
    } catch (err) {
      console.error('Web3Forms delivery failed:', err);
      return {
        ok: true,
        delivered: false,
        provider: 'web3forms',
        reason: 'delivery_failed',
        message: 'Web3Forms email request timed out or failed.',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ok: true,
    delivered: false,
    reason: 'email_not_configured',
    message: 'Email transport credentials are not configured on the server.',
  };
}

export interface CombinedBureauNotificationResult {
  ok: boolean;
  delivered: boolean;
  provider?: 'smtp' | 'resend' | 'web3forms';
  reason?: 'email_not_configured' | 'delivery_failed' | 'invalid_payload';
  message?: string;
  emailDelivered: boolean;
  emailStatus: 'sent' | 'pending_config' | 'failed';
  whatsapp: WhatsAppDispatchSummary;
}

export async function dispatchBureauRegistrationNotifications(
  rawPayload: unknown
): Promise<CombinedBureauNotificationResult> {
  const payload = validateNotificationPayload(rawPayload);
  if (!payload) {
    return {
      ok: false,
      delivered: false,
      reason: 'invalid_payload',
      message: 'Invalid registration details supplied.',
      emailDelivered: false,
      emailStatus: 'failed',
      whatsapp: {
        configured: false,
        status: 'failed',
        deliveredCount: 0,
        recipients: [],
      },
    };
  }

  const [emailResult, whatsappResult] = await Promise.all([
    sendRegistrationNotificationEmail(payload),
    sendBureauWhatsAppNotifications(payload),
  ]);

  const emailStatus: 'sent' | 'pending_config' | 'failed' = emailResult.delivered
    ? 'sent'
    : emailResult.reason === 'email_not_configured'
      ? 'pending_config'
      : 'failed';

  return {
    ok: true,
    delivered: emailResult.delivered,
    ...(emailResult.provider ? {provider: emailResult.provider} : {}),
    ...(emailResult.reason ? {reason: emailResult.reason} : {}),
    ...(emailResult.message ? {message: emailResult.message} : {}),
    emailDelivered: emailResult.delivered,
    emailStatus,
    whatsapp: whatsappResult,
  };
}
