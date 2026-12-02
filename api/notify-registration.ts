import type {IncomingMessage, ServerResponse} from 'http';
import {
  dispatchBureauRegistrationNotifications,
  isEmailDeliveryConfigured,
} from '../lib/notifyEmail';
import {isWhatsAppDeliveryConfigured} from '../lib/notifyWhatsApp';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(data: unknown): void;
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '512kb',
    },
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    res.status(200).json({
      ok: true,
      emailConfigured: isEmailDeliveryConfigured(),
      whatsappConfigured: isWhatsAppDeliveryConfigured(),
    });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ok: false, message: 'Method Not Allowed'});
    return;
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      body = JSON.parse(body);
    }
    const result = await dispatchBureauRegistrationNotifications(body);
    if (result.reason === 'invalid_payload') {
      res.status(400).json(result);
      return;
    }
    res.status(200).json(result);
  } catch (error) {
    console.error('Vercel notify-registration error:', error);
    res.status(500).json({
      ok: false,
      delivered: false,
      emailDelivered: false,
      emailStatus: 'failed',
      reason: 'delivery_failed',
      whatsapp: {
        configured: isWhatsAppDeliveryConfigured(),
        status: 'failed',
        deliveredCount: 0,
        recipients: [],
      },
    });
  }
}
