import type {IncomingMessage, ServerResponse} from 'http';
import {
  getEmailTransportDiagnostics,
  resolveAdminNotificationEmail,
} from '../lib/notifyEmail';
import {
  BUREAU_WHATSAPP_TARGETS,
  isWhatsAppDeliveryConfigured,
} from '../lib/notifyWhatsApp';

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(data: unknown): void;
}

export default function handler(_req: IncomingMessage, res: VercelResponse) {
  res.status(200).json({
    ok: true,
    adminEmail: resolveAdminNotificationEmail(),
    whatsappTargets: BUREAU_WHATSAPP_TARGETS.map((t) => t.local),
    ...getEmailTransportDiagnostics(),
    whatsappConfigured: isWhatsAppDeliveryConfigured(),
  });
}
