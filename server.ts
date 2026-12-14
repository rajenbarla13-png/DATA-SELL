import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'data-sell-pro', timestamp: new Date().toISOString() });
  });

  // Masked UPI Checkout Session & Redirect Builder (hides raw UPI ID from DOM)
  app.post('/api/payments/upi-intent', (req, res) => {
    const body = req.body as { amountInr?: unknown; userId?: unknown };
    const amount = typeof body?.amountInr === 'number' ? body.amountInr : Number(body?.amountInr);
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';

    if (!Number.isFinite(amount) || amount < 10 || amount > 100000) {
      res.status(400).json({ error: 'Amount must be between ₹10 and ₹100,000.' });
      return;
    }
    if (!userId || userId.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(userId)) {
      res.status(400).json({ error: 'Invalid user identifier.' });
      return;
    }

    const sessionId = `DSP-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const merchantUpi = (process.env.MERCHANT_UPI_ID || '').trim();
    const merchantName = (process.env.MERCHANT_NAME || 'DATA SELL PRO').trim();

    let upiRedirectUrl: string | null = null;
    if (merchantUpi.length > 3 && merchantUpi.includes('@')) {
      const params = new URLSearchParams({
        pa: merchantUpi,
        pn: merchantName,
        tr: sessionId,
        tn: `DSP Wallet Topup ${sessionId}`,
        am: amount.toFixed(2),
        cu: 'INR',
      });
      upiRedirectUrl = `upi://pay?${params.toString()}`;
    }

    res.json({
      gatewaySessionId: sessionId,
      amountInr: Math.round(amount * 100) / 100,
      merchantLabel: 'DATA SELL PRO Verified Gateway',
      upiIdMasked: 'HIDDEN · PROTECTED MERCHANT VPA',
      qrImageUrl: '/assets/aistudio/IMG_20261206_192202_a8adc6ad.jpg',
      hasDeepLink: Boolean(upiRedirectUrl),
      upiRedirectUrl,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });
  });

  // Instant Digital Redemption Receipt Generator
  app.post('/api/redemptions/issue-receipt', (req, res) => {
    const body = req.body as {
      category?: unknown;
      costInr?: unknown;
      targetAccountId?: unknown;
      mode?: unknown;
    };
    const allowedCategories = new Set([
      'google_gift_card',
      'free_fire_diamonds',
      'bgmi_uc',
      'weekly_membership',
      'monthly_membership',
    ]);

    const category = typeof body?.category === 'string' ? body.category : '';
    const cost = typeof body?.costInr === 'number' ? body.costInr : Number(body?.costInr);
    const targetAccountId = typeof body?.targetAccountId === 'string' ? body.targetAccountId.trim() : '';
    const mode = body?.mode === 'demo' ? 'demo' : 'live';

    if (!allowedCategories.has(category)) {
      res.status(400).json({ error: 'Unsupported redemption category.' });
      return;
    }
    if (!Number.isFinite(cost) || cost < 10 || cost > 50000) {
      res.status(400).json({ error: 'Invalid redemption amount.' });
      return;
    }
    if (targetAccountId.length < 3 || targetAccountId.length > 80) {
      res.status(400).json({ error: 'Target Player ID or delivery account must be 3–80 characters.' });
      return;
    }

    const prefixMap: Record<string, string> = {
      google_gift_card: 'GPLAY',
      free_fire_diamonds: 'FFDM',
      bgmi_uc: 'BGMI',
      weekly_membership: 'WKLY',
      monthly_membership: 'MNTH',
    };
    const token = crypto.randomBytes(6).toString('hex').toUpperCase();
    const deliveryCode =
      mode === 'demo'
        ? `DEMO-${prefixMap[category]}-${token.slice(0, 8)}`
        : `DSP-${prefixMap[category]}-${token.slice(0, 4)}-${token.slice(4, 8)}-${token.slice(8, 12)}`;

    res.json({
      deliveryCode,
      status: 'delivered',
      mode,
      issuedAt: new Date().toISOString(),
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DATA SELL PRO server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
