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
cp .env.example .env.local   # then add your Gemini and Mistral API keys
npm run dev
```

Open <http://localhost:3000>.

## Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) | one of the two keys | | Free Google AI Studio key (the only provider that reads photos and scanned PDFs) |
| `MISTRAL_API_KEY` | one of the two keys | | Free Mistral key, used first for text and as the backup when Gemini is busy |
| `GEMINI_MODELS` | no | `gemini-flash-latest,gemini-flash-lite-latest,gemini-2.5-flash` | Comma-separated Gemini models to try in order |
| `GEMINI_MODEL` | no | | A single preferred Gemini model, tried first |
| `MISTRAL_MODELS` | no | `mistral-medium-latest,mistral-small-latest` | Comma-separated Mistral models to try in order |
| `API_RATE_LIMIT_MAX_REQUESTS` | no | `10` | Requests allowed per client per window |
| `API_RATE_LIMIT_WINDOW_MS` | no | `60000` | Rate-limit window in milliseconds |

## Free AI usage

Translations use two free AI services, so the app costs nothing to run and keeps working when one
of them is busy. At least one key is required; set both for the best experience.

| What the student sends | Tried first | Backup |
| --- | --- | --- |
| Pasted text, Word, PowerPoint | Mistral | Gemini |
| PDF | Gemini (reads the whole page, scanned PDFs too) | Mistral, using the text pulled out of the PDF on the server |
| Photo | Gemini | none (Mistral is used for text only) |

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

### Mistral

1. Sign up at <https://console.mistral.ai> and choose the free **Experiment** plan. It needs no
   credit card, only a phone number for an SMS code.
2. Create a key under **API Keys** and add it to Vercel (or `.env.local`) as `MISTRAL_API_KEY`.
3. Never add a card: without one the account cannot be charged. When a free limit is reached
   Mistral returns HTTP 429 and the server moves on to Gemini.

Answers use Mistral's strict JSON schema output; if a model rejects the schema, the server asks for
plain JSON instead and checks the fields itself.

Note: on the free plans, Google and Mistral may use submitted content to improve their models.
The About page says so.

## How files are handled

- **Images and PDFs** are sent directly to Gemini, which reads them natively (including scanned PDFs).
  If Gemini cannot answer, the PDF's text is extracted on the server (with `unpdf`) and sent to Mistral.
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
