# Lecture Translator · مترجم المحاضرات

A small Next.js app that helps Arabic-speaking students understand English lecture material.
Upload a photo, screenshot, PDF, Word (`.docx`) or PowerPoint (`.pptx`) file, or paste text, and get:

- a simple English explanation
- an explanation in Arabic
- a full Arabic translation
- the key academic terms with their Arabic meaning

The interface is available in Arabic (default) and English. The choice is remembered between visits.

## Getting started

```bash
npm install
cp .env.example .env.local   # then add your Gemini API key
npm run dev
```

Open <http://localhost:3000>.

## Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) | yes | | Google AI Studio key used for all translations |
| `GEMINI_MODEL` | no | `gemini-2.5-flash` | Gemini model name |
| `API_RATE_LIMIT_MAX_REQUESTS` | no | `10` | Requests allowed per client per window |
| `API_RATE_LIMIT_WINDOW_MS` | no | `60000` | Rate-limit window in milliseconds |

## How files are handled

- **Images and PDFs** are sent directly to Gemini, which reads them natively (including scanned PDFs).
  Large phone photos are compressed in the browser before upload.
- **Word and PowerPoint** files are unzipped on the server and their text is extracted
  (document body, footnotes, and slides in order).
- Old binary `.doc` / `.ppt` files are not supported; save them as `.docx`, `.pptx` or PDF.
- Uploads are limited to 4 MB (Vercel's request body limit is 4.5 MB); pasted text to 30,000 characters.

The rate limiter in `/api/explain` is in-memory, so on serverless platforms it applies per instance.

## Scripts

- `npm run dev` – development server
- `npm run build` – production build
- `npm run start` – serve the production build
- `npm run lint` – ESLint

## Credits

The visual design pass followed [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), licensed CC BY 4.0.
