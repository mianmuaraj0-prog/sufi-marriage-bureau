import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  dispatchBureauRegistrationNotifications,
  getEmailTransportDiagnostics,
  resolveAdminNotificationEmail,
} from './lib/notifyEmail';
import {
  BUREAU_WHATSAPP_TARGETS,
  isWhatsAppDeliveryConfigured,
} from './lib/notifyWhatsApp';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({limit: '256kb'}));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      adminEmail: resolveAdminNotificationEmail(),
      whatsappTargets: BUREAU_WHATSAPP_TARGETS.map((t) => t.local),
      ...getEmailTransportDiagnostics(),
      whatsappConfigured: isWhatsAppDeliveryConfigured(),
    });
  });

  app.post('/api/notify-registration', async (req, res) => {
    try {
      const result = await dispatchBureauRegistrationNotifications(req.body);
      if (result.reason === 'invalid_payload') {
        res.status(400).json(result);
        return;
      }
      res.json(result);
    } catch (error) {
      console.error('Unexpected notification route error:', error);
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
  });

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
