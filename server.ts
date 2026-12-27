import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const FAST_MODEL = 'gemini-3.5-flash-lite';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_QUESTION_LENGTH = 800;
const MAX_HISTORY_TURNS = 6;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VALID_CATEGORIES = ['Pets', 'Birds', 'Ocean_Animals', 'Other'] as const;
type CategoryKey = (typeof VALID_CATEGORIES)[number];

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const CLASSIFY_SYSTEM_INSTRUCTION = `Classify the image into one or more of: "Pets", "Birds", "Ocean_Animals", "Other".
- Pets: domestic companion animals (dogs, cats, rabbits, hamsters, pet horses, indoor pets).
- Birds: any wild or domestic bird (songbirds, parrots, eagles, owls, ducks, penguins, etc.).
- Ocean_Animals: marine/sea creatures (sea turtles, dolphins, whales, fish, sharks, octopuses, jellyfish, coral reef animals, seals, crabs).
- Other: wild land animals (lions, deer, foxes, bears), insects, landscapes, people, food, objects.
Rules:
- Return one object per distinct matching category (never duplicate a category).
- If Pets, Birds, or Ocean_Animals match, only include Other if there is a separate non-matching main subject.
- If none match, return one "Other" entry.
- Keep "objects" concise (1-4 items) and "reason" very short (under 14 words).`;

const ASK_SYSTEM_INSTRUCTION = `You are Sortly's friendly wildlife and image guide.
Answer the user's question about the uploaded image clearly, accurately, and concisely in plain text (2-4 short sentences unless they ask for more detail).
Do not use markdown bullet spam or headings. Match the user's language naturally (if they ask in Roman Urdu, reply in simple Roman Urdu; if in Urdu, Hindi, or English, reply in that language).`;

const CLASSIFY_RESPONSE_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      category: {
        type: 'string',
        enum: ['Pets', 'Birds', 'Ocean_Animals', 'Other'],
        description: 'The matching category name.',
      },
      objects: {
        type: 'array',
        items: { type: 'string' },
        description: 'Specific subjects detected for this category.',
      },
      reason: {
        type: 'string',
        description: 'Brief natural sentence explaining why the image fits this category.',
      },
    },
    required: ['category', 'objects', 'reason'],
  },
} as const;

function sanitizeFilename(raw: unknown): string {
  if (typeof raw !== 'string') return 'uploaded-image';
  const cleaned = raw
    .replaceAll('\\', '/')
    .split('/')
    .pop()
    ?.replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
  if (!cleaned) return 'uploaded-image';
  return cleaned.slice(0, 180);
}

function normalizeCategory(raw: unknown): CategoryKey {
  if (typeof raw !== 'string') return 'Other';
  const trimmed = raw.trim();
  if (VALID_CATEGORIES.includes(trimmed as CategoryKey)) {
    return trimmed as CategoryKey;
  }
  const lower = trimmed.toLowerCase().replace(/[\s-]+/g, '_');
  if (lower === 'pet' || lower === 'pets') return 'Pets';
  if (lower === 'bird' || lower === 'birds') return 'Birds';
  if (
    lower === 'ocean_animal' ||
    lower === 'ocean_animals' ||
    lower === 'marine' ||
    lower === 'sea_animals'
  ) {
    return 'Ocean_Animals';
  }
  return 'Other';
}

function extractBase64(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;
  const commaIdx = trimmed.indexOf(',');
  if (trimmed.startsWith('data:') && commaIdx !== -1) {
    trimmed = trimmed.slice(commaIdx + 1).trim();
  }
  // Remove whitespace and validate base64 characters
  const compact = trimmed.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact) || compact.length % 4 === 1) {
    return null;
  }
  return compact;
}

function parseErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    if (typeof obj.status === 'number') return obj.status;
    if (typeof obj.statusCode === 'number') return obj.statusCode;
  }
  return 500;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/classify', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'Gemini API key is not configured yet. Please check Settings > Secrets and try again.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({
        error: 'Unsupported image format. Please upload a JPG, PNG, or WEBP image.',
      });
      return;
    }

    const imageBase64 = extractBase64(body.imageBase64);
    if (!imageBase64) {
      res.status(400).json({ error: 'Image data is missing or invalid.' });
      return;
    }

    const byteLength = Buffer.byteLength(imageBase64, 'base64');
    if (byteLength === 0) {
      res.status(400).json({ error: 'Uploaded image is empty.' });
      return;
    }
    if (byteLength > MAX_IMAGE_BYTES) {
      res.status(413).json({
        error: 'Image exceeds the 10 MB upload limit.',
      });
      return;
    }

    const safeFilename = sanitizeFilename(body.filename);

    try {
      const interaction = await ai.interactions.create({
        model: FAST_MODEL,
        system_instruction: CLASSIFY_SYSTEM_INSTRUCTION,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: 'text',
            text: `Classify (${safeFilename}).`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CLASSIFY_RESPONSE_SCHEMA,
        },
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'No classification text was returned for this image. Please retry.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: 'Classification output could not be parsed. Please retry.',
        });
        return;
      }

      const rawItems = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && 'category' in parsed
          ? [parsed]
          : null;

      if (!rawItems || rawItems.length === 0) {
        res.status(502).json({
          error: 'Classification returned no matching categories. Please retry.',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const seenCategories = new Set<CategoryKey>();
      const results = [];

      for (const entry of rawItems) {
        const row = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
        const category = normalizeCategory(row.category);
        if (seenCategories.has(category)) continue;
        seenCategories.add(category);

        const objects = Array.isArray(row.objects)
          ? row.objects
              .map((item) => (typeof item === 'string' ? item.trim() : ''))
              .filter(Boolean)
              .slice(0, 8)
          : [];

        const reason =
          typeof row.reason === 'string' && row.reason.trim()
            ? row.reason.trim().slice(0, 300)
            : `Identified as ${category.replace('_', ' ')} based on visible subjects.`;

        results.push({
          date: nowIso,
          filename: safeFilename,
          category,
          objects,
          checked_by: 'Gemini AI',
          reason,
        });
      }

      res.json(results);
    } catch (err) {
      const status = parseErrorStatus(err);
      const message = err instanceof Error ? err.message : '';
      const lower = message.toLowerCase();

      if (
        status === 403 ||
        lower.includes('api_key_invalid') ||
        lower.includes('permission_denied') ||
        lower.includes('invalid api key')
      ) {
        res.status(403).json({
          error:
            'Your Gemini API key could not be verified. Please check Settings > Secrets and retry.',
        });
        return;
      }

      if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
        res.status(429).json({
          error:
            'Classification quota was temporarily reached. Wait a moment and click Retry.',
        });
        return;
      }

      console.error('Classification error:', status, message);
      res.status(502).json({
        error: 'Unable to classify this image right now. Please click Retry.',
      });
    }
  });

  app.post('/api/ask', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'Gemini API key is not configured yet. Please check Settings > Secrets and try again.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({
        error: 'Unsupported image format. Please use a JPG, PNG, or WEBP image.',
      });
      return;
    }

    const imageBase64 = extractBase64(body.imageBase64);
    if (!imageBase64) {
      res.status(400).json({ error: 'Image data is missing or invalid.' });
      return;
    }

    const byteLength = Buffer.byteLength(imageBase64, 'base64');
    if (byteLength === 0 || byteLength > MAX_IMAGE_BYTES) {
      res.status(byteLength === 0 ? 400 : 413).json({
        error: byteLength === 0 ? 'Image is empty.' : 'Image exceeds the 10 MB upload limit.',
      });
      return;
    }

    const question =
      typeof body.question === 'string' ? body.question.trim().slice(0, MAX_QUESTION_LENGTH) : '';
    if (!question) {
      res.status(400).json({ error: 'Please type a question about this image.' });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY_TURNS) : [];
    const formattedHistory = rawHistory
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const turn = item as Record<string, unknown>;
        const q = typeof turn.question === 'string' ? turn.question.trim().slice(0, 500) : '';
        const a = typeof turn.answer === 'string' ? turn.answer.trim().slice(0, 900) : '';
        if (!q || !a) return null;
        return `User: ${q}\nAssistant: ${a}`;
      })
      .filter((line): line is string => Boolean(line));

    const promptText =
      formattedHistory.length > 0
        ? `Previous conversation about this same image:\n${formattedHistory.join('\n')}\n\nUser's new question: ${question}`
        : question;

    try {
      const interaction = await ai.interactions.create({
        model: FAST_MODEL,
        system_instruction: ASK_SYSTEM_INSTRUCTION,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'No answer was returned. Please try again.' });
        return;
      }

      res.json({
        answer,
        askedAt: new Date().toISOString(),
      });
    } catch (err) {
      const status = parseErrorStatus(err);
      const message = err instanceof Error ? err.message : '';
      const lower = message.toLowerCase();

      if (
        status === 403 ||
        lower.includes('api_key_invalid') ||
        lower.includes('permission_denied') ||
        lower.includes('invalid api key')
      ) {
        res.status(403).json({
          error:
            'Your Gemini API key could not be verified. Please check Settings > Secrets and try again.',
        });
        return;
      }

      if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
        res.status(429).json({
          error: 'Quota was temporarily reached. Wait a moment and ask again.',
        });
        return;
      }

      console.error('Ask error:', status, message);
      res.status(502).json({
        error: 'Could not answer right now. Please try again.',
      });
    }
  });

  // Mount Vite middleware in development or serve static build in production
  const isProduction = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sortly server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Sortly server:', err);
  process.exit(1);
});
