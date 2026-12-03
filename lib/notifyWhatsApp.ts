import type {RegistrationNotificationPayload} from './notifyEmail';

export interface WhatsAppRecipientResult {
  number: string;
  delivered: boolean;
  status: 'sent' | 'pending_config' | 'failed';
  provider?: 'meta_cloud' | 'twilio' | 'ultramsg' | 'callmebot';
}

export interface WhatsAppDispatchSummary {
  configured: boolean;
  status: 'sent' | 'partial' | 'pending_config' | 'failed';
  deliveredCount: number;
  recipients: WhatsAppRecipientResult[];
}

interface BureauWhatsAppTarget {
  local: string;
  international: string;
  callmebotEnvKey:
    | 'CALLMEBOT_APIKEY_03427314611'
    | 'CALLMEBOT_APIKEY_03416313726'
    | 'CALLMEBOT_APIKEY_03088402832';
}

export const BUREAU_WHATSAPP_TARGETS: readonly BureauWhatsAppTarget[] = [
  {
    local: '03427314611',
    international: '923427314611',
    callmebotEnvKey: 'CALLMEBOT_APIKEY_03427314611',
  },
  {
    local: '03416313726',
    international: '923416313726',
    callmebotEnvKey: 'CALLMEBOT_APIKEY_03416313726',
  },
  {
    local: '03088402832',
    international: '923088402832',
    callmebotEnvKey: 'CALLMEBOT_APIKEY_03088402832',
  },
] as const;

export function isWhatsAppDeliveryConfigured(): boolean {
  const hasMeta = Boolean(
    process.env.WHATSAPP_CLOUD_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
  const hasTwilio = Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_WHATSAPP_FROM?.trim()
  );
  const hasUltraMsg = Boolean(
    process.env.ULTRAMSG_INSTANCE_ID?.trim() &&
      process.env.ULTRAMSG_TOKEN?.trim()
  );
  const hasCallMeBot = Boolean(
    process.env.CALLMEBOT_APIKEY_03427314611?.trim() ||
      process.env.CALLMEBOT_APIKEY_03416313726?.trim() ||
      process.env.CALLMEBOT_APIKEY_03088402832?.trim()
  );
  return hasMeta || hasTwilio || hasUltraMsg || hasCallMeBot;
}

function buildWhatsAppAlertText(payload: RegistrationNotificationPayload): string {
  const genderLabel = payload.gender === 'bride' ? 'Bride' : 'Groom';
  const waNum = payload.whatsappNumber || payload.guardianPhone;
  return [
    `*Sufi Marriage Bureau — New ${genderLabel} Registration*`,
    `ID: ${payload.id}`,
    `Name: ${payload.displayName}`,
    `Caste / Sect: ${payload.caste} (${payload.sect})`,
    `Age / Height: ${payload.age} yrs | ${payload.height}`,
    `Status: ${payload.maritalStatus}`,
    `Education: ${payload.education}${payload.educationDetails ? ` (${payload.educationDetails})` : ''}`,
    `Occupation: ${payload.occupation} | Income: ${payload.monthlyIncome}`,
    `Location: ${payload.village}, ${payload.tehsil}, ${payload.district}`,
    `Phone: ${payload.guardianPhone}`,
    `WhatsApp: ${waNum}`,
    ...(payload.guardianEmail ? [`Email: ${payload.guardianEmail}`] : []),
    `Family: ${payload.familyDetails}`,
    `Preferences: ${payload.partnerPreference}`,
    ...(payload.photoDataUrl
      ? ['Photo: Attached in Admin Dashboard & Email']
      : []),
  ].join('\n');
}

const WHATSAPP_REQUEST_TIMEOUT_MS = 4500;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = WHATSAPP_REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {...init, signal: controller.signal});
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaMetaCloud(
  toIntl: string,
  text: string
): Promise<boolean> {
  const token = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) return false;

  const cleanPhoneId = encodeURIComponent(phoneNumberId);
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || 'en';

  const body = templateName
    ? {
        messaging_product: 'whatsapp',
        to: toIntl,
        type: 'template',
        template: {
          name: templateName,
          language: {code: templateLang},
          components: [
            {
              type: 'body',
              parameters: [{type: 'text', text: text.slice(0, 1000)}],
            },
          ],
        },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toIntl,
        type: 'text',
        text: {preview_url: false, body: text},
      };

  const res = await fetchWithTimeout(
    `https://graph.facebook.com/v21.0/${cleanPhoneId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) {
    console.error('Meta WhatsApp API delivery failed with status', res.status);
    return false;
  }
  return true;
}

async function sendViaTwilio(toIntl: string, text: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_WHATSAPP_FROM?.trim();
  if (!sid || !authToken || !fromNumber) return false;

  const fromVal = fromNumber.startsWith('whatsapp:')
    ? fromNumber
    : `whatsapp:${fromNumber.startsWith('+') ? fromNumber : `+${fromNumber}`}`;
  const toVal = `whatsapp:+${toIntl}`;

  const params = new URLSearchParams({
    From: fromVal,
    To: toVal,
    Body: text,
  });

  const basicAuth = Buffer.from(`${sid}:${authToken}`).toString('base64');
  const res = await fetchWithTimeout(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    }
  );
  if (!res.ok) {
    console.error('Twilio WhatsApp API failed with status', res.status);
    return false;
  }
  return true;
}

async function sendViaUltraMsg(toIntl: string, text: string): Promise<boolean> {
  const instanceId = process.env.ULTRAMSG_INSTANCE_ID?.trim();
  const token = process.env.ULTRAMSG_TOKEN?.trim();
  if (!instanceId || !token) return false;

  const params = new URLSearchParams({
    token,
    to: `+${toIntl}`,
    body: text,
  });

  const res = await fetchWithTimeout(
    `https://api.ultramsg.com/${encodeURIComponent(instanceId)}/messages/chat`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: params.toString(),
    }
  );
  if (!res.ok) {
    console.error('UltraMsg WhatsApp API failed with status', res.status);
    return false;
  }
  return true;
}

async function sendViaCallMeBot(
  target: BureauWhatsAppTarget,
  text: string
): Promise<boolean | null> {
  const apiKey = process.env[target.callmebotEnvKey]?.trim();
  if (!apiKey) return null;

  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
    `+${target.international}`
  )}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apiKey)}`;

  const res = await fetchWithTimeout(url, {method: 'GET'});
  if (!res.ok) {
    console.error('CallMeBot WhatsApp API failed with status', res.status);
    return false;
  }
  return true;
}

async function dispatchToSingleTarget(
  target: BureauWhatsAppTarget,
  text: string
): Promise<WhatsAppRecipientResult> {
  if (
    process.env.WHATSAPP_CLOUD_TOKEN?.trim() &&
    process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  ) {
    try {
      const ok = await sendViaMetaCloud(target.international, text);
      return {
        number: target.local,
        delivered: ok,
        status: ok ? 'sent' : 'failed',
        provider: 'meta_cloud',
      };
    } catch {
      return {
        number: target.local,
        delivered: false,
        status: 'failed',
        provider: 'meta_cloud',
      };
    }
  }

  if (
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
    process.env.TWILIO_AUTH_TOKEN?.trim() &&
    process.env.TWILIO_WHATSAPP_FROM?.trim()
  ) {
    try {
      const ok = await sendViaTwilio(target.international, text);
      return {
        number: target.local,
        delivered: ok,
        status: ok ? 'sent' : 'failed',
        provider: 'twilio',
      };
    } catch {
      return {
        number: target.local,
        delivered: false,
        status: 'failed',
        provider: 'twilio',
      };
    }
  }

  if (
    process.env.ULTRAMSG_INSTANCE_ID?.trim() &&
    process.env.ULTRAMSG_TOKEN?.trim()
  ) {
    try {
      const ok = await sendViaUltraMsg(target.international, text);
      return {
        number: target.local,
        delivered: ok,
        status: ok ? 'sent' : 'failed',
        provider: 'ultramsg',
      };
    } catch {
      return {
        number: target.local,
        delivered: false,
        status: 'failed',
        provider: 'ultramsg',
      };
    }
  }

  if (process.env[target.callmebotEnvKey]?.trim()) {
    try {
      const ok = await sendViaCallMeBot(target, text);
      return {
        number: target.local,
        delivered: Boolean(ok),
        status: ok ? 'sent' : 'failed',
        provider: 'callmebot',
      };
    } catch {
      return {
        number: target.local,
        delivered: false,
        status: 'failed',
        provider: 'callmebot',
      };
    }
  }

  return {
    number: target.local,
    delivered: false,
    status: 'pending_config',
  };
}

export async function sendBureauWhatsAppNotifications(
  payload: RegistrationNotificationPayload
): Promise<WhatsAppDispatchSummary> {
  const configured = isWhatsAppDeliveryConfigured();
  const text = buildWhatsAppAlertText(payload);

  const recipients = await Promise.all(
    BUREAU_WHATSAPP_TARGETS.map((target) =>
      dispatchToSingleTarget(target, text)
    )
  );

  const deliveredCount = recipients.filter((r) => r.delivered).length;
  const anyConfiguredForRecipients = recipients.some(
    (r) => r.status !== 'pending_config'
  );

  let status: WhatsAppDispatchSummary['status'] = 'pending_config';
  if (!anyConfiguredForRecipients) {
    status = 'pending_config';
  } else if (deliveredCount === recipients.length) {
    status = 'sent';
  } else if (deliveredCount > 0) {
    status = 'partial';
  } else {
    status = 'failed';
  }

  return {
    configured,
    status,
    deliveredCount,
    recipients,
  };
}
