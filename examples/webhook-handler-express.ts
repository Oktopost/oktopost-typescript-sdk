import express from 'express';
import { constructEvents, OktopostWebhookSignatureError } from 'oktopost/webhooks';

const app = express();
const WEBHOOK_SECRET = process.env.OKTOPOST_WEBHOOK_SECRET!;

// The signature covers the body bytes as sent, so the route reads them raw, not through
// express.json(). A delivery carries up to 100 payloads of up to 64 KB each, about 6.5 MB, so the
// limit sits above it: at Express's default of 100 KB a large delivery gets a 413, and Oktopost
// retries it and then drops its payloads.
const oktopostBody = express.raw({ type: 'application/json', limit: '7mb' });

app.post('/webhooks/oktopost', oktopostBody, (req, res) => {
  let payloads: Record<string, unknown>[];
  try {
    payloads = constructEvents(req.body, req.headers['x-oktopost-secret'], WEBHOOK_SECRET);
  } catch (err) {
    if (err instanceof OktopostWebhookSignatureError) {
      console.error('Rejected a webhook delivery:', err.message);
      res.sendStatus(401);
      return;
    }
    throw err;
  }

  console.log(`Webhook ${String(req.headers['x-oktopost-webhook'])}: ${payloads.length} payloads`);
  for (const payload of payloads) {
    console.log(JSON.stringify(payload, null, 2));
  }

  res.sendStatus(200);
});

app.listen(3000, () => console.log('Webhook server running on port 3000'));
