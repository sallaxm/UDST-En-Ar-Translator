# Lecture Translator · مترجم المحاضرات

A small Next.js app that helps Arabic-speaking students understand English lecture material.
Upload a photo, screenshot, PDF, Word (`.docx`) or PowerPoint (`.pptx`) file, or paste text, and get:

- a simple English explanation
- an explanation in Arabic
- a full Arabic translation
- the key academic terms with their Arabic meaning

The interface is available in Arabic (default) and English, in light and dark mode. Dark mode follows the device setting until the user picks one with the header button. Both choices are remembered between visits.

## Getting started

```bash
npm install
cp .env.example .env.local   # then add your Gemini and Groq or Cerebras API key
npm run dev
```

Open <http://localhost:3000>.

## Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) | recommended | | Free Google AI Studio key (the only provider that reads photos and scanned PDFs) |
| `GROQ_API_KEY` | recommended | | Free Groq key, used first for text and as the backup when Gemini is busy |
| `GROQ_MODELS` | no | `openai/gpt-oss-120b,openai/gpt-oss-20b` | Comma-separated Groq models to try in order |
| `CEREBRAS_API_KEY` | optional | | Free Cerebras key; same role as Groq (use either or both, Groq is tried first) |
| `CEREBRAS_MODELS` | no | `gpt-oss-120b` | Comma-separated Cerebras models to try in order |
| `GEMINI_MODELS` | no | `gemini-flash-latest,gemini-flash-lite-latest,gemini-2.5-flash` | Comma-separated models to try in order |
| `GEMINI_MODEL` | no | | A single preferred model, tried first |
| `API_RATE_LIMIT_MAX_REQUESTS` | no | `10` | Requests allowed per client per window |
| `API_RATE_LIMIT_WINDOW_MS` | no | `60000` | Rate-limit window in milliseconds |

## Free AI usage

Translations use two free AI services, so the app costs nothing to run and keeps working when one
of them is busy. At least one key is required; set both for the best experience.

| What the student sends | Tried first | Backup |
| --- | --- | --- |
| Pasted text, Word, PowerPoint | Groq / Cerebras | Gemini |
| PDF | Gemini (reads the whole page, scanned PDFs too) | Groq / Cerebras, using the text pulled out of the PDF on the server |
| Photo | Gemini | none (the Groq and Cerebras free models read text only) |

### Gemini (Google)


1. Create a key at <https://aistudio.google.com/apikey> with a Google account.
2. **Do not attach a billing account** to that Google Cloud project. Without billing the key stays on
   the free tier and can never be charged; when a free limit is reached Gemini simply returns
   "quota exceeded" (HTTP 429).
3. Add the key to Vercel (or `.env.local`) as `GEMINI_API_KEY`.

Free quotas are counted per model, so the server tries several free Flash models in order. When one
model's quota is used up (or Google retires a model), the next one answers. If all are used up, users
see a "free quota used up, try again in a few minutes" message. Daily quotas reset at midnight Pacific
time. The default chain uses Google's `-latest` aliases so it keeps working as models are replaced;
check the free models and limits for your project in AI Studio and set `GEMINI_MODELS` if needed.

### Groq

1. Sign up at <https://console.groq.com> (no credit card needed) and create a key under **API Keys**.
2. Stay on the free plan: free keys are rate limited, never charged. When a limit is reached Groq
   returns HTTP 429 and the server moves on to Gemini.
3. Add the key to Vercel (or `.env.local`) as `GROQ_API_KEY`.

The default Groq models (`openai/gpt-oss-120b`, then `openai/gpt-oss-20b`) support strict JSON
schemas. Very long documents can be bigger than Groq's free per-minute token limit; those requests
go to Gemini automatically. Check current limits at <https://console.groq.com/settings/limits>.

### Cerebras (alternative or addition to Groq)

If you cannot sign up for Groq, Cerebras works the same way: sign up at <https://cloud.cerebras.ai>
(free, no card), create an API key and add it as `CEREBRAS_API_KEY`. With both keys set, Groq is
tried first and Cerebras is its backup.

Note: on Gemini's free tier Google may use submitted content to improve its products. The About page says so.

## How files are handled

- **Images and PDFs** are sent directly to Gemini, which reads them natively (including scanned PDFs).
  If Gemini cannot answer, the PDF's text is extracted on the server (with `unpdf`) and sent to Groq or Cerebras.
  Large phone photos are compressed in the browser before upload.
- **Word and PowerPoint** files are read in the browser and only their text is sent
  (document body, footnotes, and slides in order), so large files full of pictures work at any size.
  Very long documents are trimmed to the first 30,000 characters. Browsers without
  `DecompressionStream` upload the file instead and the server extracts the text.
- Old binary `.doc` / `.ppt` files are not supported; save them as `.docx`, `.pptx` or PDF.
- Photo and PDF uploads are limited to 4 MB (Vercel's request body limit is 4.5 MB); pasted text to 30,000 characters.
- When a PDF or photo is too big, the page shows simple numbered steps and a button to the free
  [iLovePDF compressor](https://www.ilovepdf.com/compress_pdf) (or [iLoveIMG](https://www.iloveimg.com/compress-image)
  for photos), plus a button to upload the smaller file.

The rate limiter in `/api/explain` is in-memory, so on serverless platforms it applies per instance.

## Scripts

- `npm run dev` – development server
- `npm run build` – production build
- `npm run start` – serve the production build
- `npm run lint` – ESLint

## Credits

The visual design pass followed [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), licensed CC BY 4.0.
