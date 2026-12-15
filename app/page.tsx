"use client";

import {
  ChangeEvent,
  DragEvent,
  KeyboardEvent,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { SiteHeader } from "./components/SiteHeader";
import { extractPowerPointText, extractWordText, type Inflate } from "./lib/officeText";
import { useUiLanguage, type UiLanguage } from "./components/useUiLanguage";

type Keyword = {
  en: string;
  ar: string;
};

type ResultData = {
  simple: string;
  arabicExplanation: string;
  arabicTranslation: string;
  keywords: Keyword[];
};

type FileKind = "image" | "pdf" | "word" | "powerpoint";

type SelectedFile = {
  file: File;
  kind: FileKind;
  /** Text read in the browser from a Word or PowerPoint file; only this is sent. */
  extractedText?: string;
  truncated?: boolean;
};

type TooLargeInfo = { name: string; size: number; kind: FileKind };

type ErrorCode =
  | "rate_limited"
  | "not_configured"
  | "too_large"
  | "text_too_long"
  | "unsupported_file"
  | "legacy_office"
  | "no_text"
  | "timeout"
  | "ai_busy"
  | "ai_failed"
  | "blocked"
  | "bad_request"
  | "network";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const IMAGE_TARGET_BYTES = 3.5 * 1024 * 1024;
const IMAGE_MAX_DIMENSION = 2400;
const MAX_TEXT_CHARS = 30_000;

const uiText = {
  en: {
    heading: "Understand your lectures in Arabic",
    subHeading:
      "Upload a photo, screenshot, PDF, Word or PowerPoint file — or paste text. You get a simple English explanation, an Arabic explanation, a full Arabic translation and the key terms.",
    inputTitle: "Your lecture material",
    takePhoto: "Take photo",
    uploadFile: "Upload file",
    dropHere: "Drop your file here",
    dropHint: "Photos and PDFs up to 4 MB, Word (.docx) and PowerPoint (.pptx) of any size. You can also drop a file here",
    placeholder: "Paste lecture text here",
    translate: "Translate",
    translating: "Translating…",
    cancel: "Cancel",
    remove: "Remove",
    retry: "Try again",
    shortcut: "Ctrl + Enter",
    counter: (count: string, max: string) => `${count} / ${max} characters`,
    preparingFile: "Reading your file…",
    readingFile: "Reading your file and translating. Long files can take up to two minutes",
    readingText: "Translating your text",
    simpleTitle: "Simple English",
    simpleHint: "The main ideas in easier words",
    simpleEmpty: "Your simplified explanation appears here",
    explanationTitle: "Arabic explanation",
    explanationHint: "The same ideas, explained in Arabic",
    explanationEmpty: "The Arabic explanation appears here",
    translationTitle: "Arabic translation",
    translationHint: "A faithful translation of the whole text",
    translationEmpty: "The full Arabic translation appears here",
    keywordsTitle: "Key terms",
    keywordsHint: "Terms to remember for the exam",
    keywordsEmpty: "Key terms with their Arabic meaning appear here",
    copy: "Copy",
    copied: "Copied",
    copyAll: "Copy all",
    newTranslation: "New translation",
    longFileNote: "Long file: the first part is translated",
    tooLarge: {
      title: "This file is too big",
      intro: "Photos and PDFs can be up to 4 MB. You can make it smaller for free in about a minute:",
      steps: {
        pdf: [
          "Press “Make my PDF smaller”. A free website called iLovePDF opens in a new tab.",
          "Press “Select PDF file” and choose your file, then press “Compress PDF”.",
          "Press “Download compressed PDF”, come back to this tab and press “Upload the smaller file”.",
        ],
        image: [
          "Press “Make my photo smaller”. A free website called iLoveIMG opens in a new tab.",
          "Press “Select images” and choose your photo, then press “Compress IMAGES”.",
          "Download the result, come back to this tab and press “Upload the smaller file”.",
        ],
        office: [
          "Press “Turn it into a PDF”. A free website called iLovePDF opens in a new tab.",
          "Choose your file there and follow the steps to make a PDF.",
          "Download the PDF, come back to this tab and press “Upload the smaller file”.",
        ],
      },
      action: { pdf: "Make my PDF smaller", image: "Make my photo smaller", office: "Turn it into a PDF" },
      uploadAgain: "Upload the smaller file",
      opensInNewTab: "opens in a new tab",
      tip: "Only need a few pages? Use “Take photo” to photograph just those pages instead.",
    },
    fileTypes: {
      image: "Image",
      pdf: "PDF document",
      word: "Word document",
      powerpoint: "PowerPoint presentation",
    } satisfies Record<FileKind, string>,
    errors: {
      rate_limited: "Too many requests. Please wait a minute and try again.",
      not_configured: "The translator is not configured right now. Please try again later.",
      too_large: "This file is too large. The maximum size is 4 MB — try a smaller file or fewer pages.",
      text_too_long: `The text is too long. Please paste at most ${MAX_TEXT_CHARS.toLocaleString("en-US")} characters at a time.`,
      unsupported_file: "This file type is not supported. Use an image, PDF, Word (.docx) or PowerPoint (.pptx).",
      legacy_office: "Old .doc and .ppt files are not supported. Save the file as .docx, .pptx or PDF and upload it again.",
      no_text: "No readable text was found in this file. If it contains scanned pages, upload it as a PDF or photo.",
      timeout: "The translation took too long. Try a shorter text or a smaller file.",
      ai_busy: "The free translation quota is used up for now. Please try again in a few minutes.",
      ai_failed: "Something went wrong while translating. Please try again.",
      blocked: "This content could not be processed.",
      bad_request: "Something went wrong with the request. Please try again.",
      network: "Could not connect. Check your internet connection and try again.",
    } satisfies Record<ErrorCode, string>,
  },
  ar: {
    heading: "افهم محاضراتك باللغة العربية",
    subHeading:
      "ارفع صورة أو لقطة شاشة أو ملف PDF أو Word أو PowerPoint — أو الصق النص. ستحصل على شرح مبسط بالإنجليزية، وشرح بالعربية، وترجمة عربية كاملة، وأهم المصطلحات.",
    inputTitle: "مادة المحاضرة",
    takePhoto: "التقاط صورة",
    uploadFile: "رفع ملف",
    dropHere: "أفلت الملف هنا",
    dropHint: "الصور وملفات PDF حتى 4 ميغابايت، وملفات Word و PowerPoint بأي حجم. يمكنك أيضًا سحب الملف وإفلاته هنا",
    placeholder: "الصق نص المحاضرة هنا",
    translate: "ترجم",
    translating: "جارٍ الترجمة…",
    cancel: "إلغاء",
    remove: "إزالة",
    retry: "حاول مرة أخرى",
    shortcut: "Ctrl + Enter",
    counter: (count: string, max: string) => `${count} من ${max} حرف`,
    preparingFile: "جارٍ قراءة الملف…",
    readingFile: "جارٍ قراءة الملف وترجمته. قد تستغرق الملفات الطويلة حتى دقيقتين",
    readingText: "جارٍ ترجمة النص",
    simpleTitle: "إنجليزية مبسطة",
    simpleHint: "الأفكار الرئيسية بكلمات أسهل",
    simpleEmpty: "يظهر هنا شرح مبسط باللغة الإنجليزية",
    explanationTitle: "الشرح بالعربية",
    explanationHint: "الأفكار نفسها مشروحة بالعربية",
    explanationEmpty: "يظهر الشرح بالعربية هنا",
    translationTitle: "الترجمة العربية",
    translationHint: "ترجمة أمينة للنص كاملًا",
    translationEmpty: "تظهر الترجمة العربية الكاملة هنا",
    keywordsTitle: "المصطلحات الأساسية",
    keywordsHint: "مصطلحات تحتاجها في الامتحان",
    keywordsEmpty: "تظهر هنا المصطلحات الأساسية مع معناها بالعربية",
    copy: "نسخ",
    copied: "تم النسخ",
    copyAll: "نسخ الكل",
    newTranslation: "ترجمة جديدة",
    longFileNote: "ملف طويل: تُترجم أول أجزائه فقط",
    tooLarge: {
      title: "حجم هذا الملف كبير جدًا",
      intro: "الحد الأقصى لحجم الصور وملفات PDF هو 4 ميغابايت. يمكنك تصغيره مجانًا في دقيقة تقريبًا:",
      steps: {
        pdf: [
          "اضغط «تصغير ملف PDF». سيفتح موقع مجاني اسمه iLovePDF في نافذة جديدة.",
          "اختر ملفك هناك، ثم اضغط زر الضغط لتصغيره.",
          "نزّل الملف المصغّر، ثم ارجع إلى هذه الصفحة واضغط «رفع الملف المصغّر».",
        ],
        image: [
          "اضغط «تصغير الصورة». سيفتح موقع مجاني اسمه iLoveIMG في نافذة جديدة.",
          "اختر صورتك هناك، ثم اضغط زر الضغط لتصغيرها.",
          "نزّل الصورة المصغّرة، ثم ارجع إلى هذه الصفحة واضغط «رفع الملف المصغّر».",
        ],
        office: [
          "اضغط «تحويل إلى PDF». سيفتح موقع مجاني اسمه iLovePDF في نافذة جديدة.",
          "اختر ملفك هناك واتبع الخطوات لتحويله إلى PDF.",
          "نزّل ملف PDF، ثم ارجع إلى هذه الصفحة واضغط «رفع الملف المصغّر».",
        ],
      },
      action: { pdf: "تصغير ملف PDF", image: "تصغير الصورة", office: "تحويل إلى PDF" },
      uploadAgain: "رفع الملف المصغّر",
      opensInNewTab: "يفتح في نافذة جديدة",
      tip: "تحتاج صفحات قليلة فقط؟ استخدم «التقاط صورة» لتصوير هذه الصفحات بدلًا من ذلك.",
    },
    fileTypes: {
      image: "صورة",
      pdf: "مستند PDF",
      word: "مستند Word",
      powerpoint: "عرض PowerPoint",
    } satisfies Record<FileKind, string>,
    errors: {
      rate_limited: "طلبات كثيرة جدًا. يرجى الانتظار دقيقة ثم المحاولة مرة أخرى.",
      not_configured: "المترجم غير متاح حاليًا. يرجى المحاولة لاحقًا.",
      too_large: "حجم الملف كبير جدًا. الحد الأقصى 4 ميغابايت — جرّب ملفًا أصغر أو صفحات أقل.",
      text_too_long: `النص طويل جدًا. يرجى لصق ${MAX_TEXT_CHARS.toLocaleString("en-US")} حرف كحد أقصى في كل مرة.`,
      unsupported_file: "نوع الملف غير مدعوم. استخدم صورة أو ملف PDF أو Word أو PowerPoint.",
      legacy_office: "صيغ Word و PowerPoint القديمة (doc و ppt) غير مدعومة. احفظ الملف بصيغة docx أو pptx أو PDF ثم ارفعه مرة أخرى.",
      no_text: "لم يتم العثور على نص قابل للقراءة في هذا الملف. إذا كان يحتوي على صفحات ممسوحة ضوئيًا، فارفعه كملف PDF أو صورة.",
      timeout: "استغرقت الترجمة وقتًا طويلًا. جرّب نصًا أقصر أو ملفًا أصغر.",
      ai_busy: "نفدت حصة الترجمة المجانية مؤقتًا. يرجى المحاولة بعد بضع دقائق.",
      ai_failed: "حدث خطأ أثناء الترجمة. يرجى المحاولة مرة أخرى.",
      blocked: "تعذّرت معالجة هذا المحتوى.",
      bad_request: "حدث خطأ في الطلب. يرجى المحاولة مرة أخرى.",
      network: "تعذّر الاتصال. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.",
    } satisfies Record<ErrorCode, string>,
  },
} as const;

class ClientError extends Error {
  code: ErrorCode;

  constructor(code: ErrorCode, message: string = code) {
    super(message);
    this.code = code;
  }
}

/* ------------------------------ helpers ------------------------------ */

function detectFileKind(file: File): FileKind | "legacy" | null {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  if (type.startsWith("image/") || /\.(png|jpe?g|webp|heic|heif)$/.test(name)) return "image";
  if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (type.includes("wordprocessingml") || name.endsWith(".docx")) return "word";
  if (type.includes("presentationml") || name.endsWith(".pptx")) return "powerpoint";
  if (name.endsWith(".doc") || name.endsWith(".ppt")) return "legacy";
  return null;
}

const inflateInBrowser: Inflate = async (data) => {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
};

/** Reads a Word/PowerPoint file's text in the browser. Returns null if this browser cannot. */
async function readOfficeTextInBrowser(file: File, kind: "word" | "powerpoint") {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return kind === "word"
      ? await extractWordText(bytes, inflateInBrowser)
      : await extractPowerPointText(bytes, inflateInBrowser);
  } catch {
    return null;
  }
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readApiResponse(res: Response): Promise<ResultData> {
  const contentType = res.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const data = (await res.json()) as Partial<ResultData> & { error?: string; code?: ErrorCode };

    if (!res.ok) {
      const code = data.code && data.code in uiText.en.errors ? data.code : "ai_failed";
      throw new ClientError(code, data.error);
    }

    return {
      simple: typeof data.simple === "string" ? data.simple : "",
      arabicExplanation: typeof data.arabicExplanation === "string" ? data.arabicExplanation : "",
      arabicTranslation: typeof data.arabicTranslation === "string" ? data.arabicTranslation : "",
      keywords: Array.isArray(data.keywords) ? data.keywords : [],
    };
  }

  if (res.status === 413) throw new ClientError("too_large");
  if (res.status === 429) throw new ClientError("rate_limited");
  if (res.status === 504) throw new ClientError("timeout");
  throw new ClientError("ai_failed", `Server error (${res.status})`);
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image."));
    };

    image.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/** Shrinks large phone photos so they fit under the upload limit. */
async function prepareImageForUpload(file: File): Promise<File> {
  if (file.size <= IMAGE_TARGET_BYTES) return file;

  const image = await loadImageElement(file);
  const ratio = Math.min(1, IMAGE_MAX_DIMENSION / Math.max(image.width, image.height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * ratio));
  canvas.height = Math.max(1, Math.round(image.height * ratio));

  const context = canvas.getContext("2d");
  if (!context) return file;

  // JPEG has no transparency, so paint a white page behind screenshots with alpha.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  for (const quality of [0.85, 0.75, 0.65, 0.55]) {
    const blob = await canvasToBlob(canvas, quality);
    if (blob && blob.size <= IMAGE_TARGET_BYTES) {
      const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    }
  }

  return file;
}

/* ------------------------------- icons ------------------------------- */
/* Lucide-style line icons, one size and stroke everywhere. */

function Icon({ children, className = "h-[18px] w-[18px]" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

const CameraIcon = () => (
  <Icon>
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" />
    <circle cx="12" cy="13" r="3" />
  </Icon>
);

const UploadIcon = () => (
  <Icon>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m17 8-5-5-5 5" />
    <path d="M12 3v12" />
  </Icon>
);

const FileIcon = () => (
  <Icon className="h-5 w-5">
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <path d="M10 13H8M16 17H8" />
  </Icon>
);

const CopyIcon = () => (
  <Icon className="h-4 w-4">
    <rect width="14" height="14" x="8" y="8" rx="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </Icon>
);

const CheckIcon = () => (
  <Icon className="h-4 w-4">
    <path d="M20 6 9 17l-5-5" />
  </Icon>
);

const AlertIcon = () => (
  <Icon className="mt-0.5 h-4 w-4">
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4M12 16h.01" />
  </Icon>
);

const Spinner = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 animate-spin text-accent-text">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
    <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

/* ---------------------------- sub-components --------------------------- */

const buttonBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45";
const secondaryButton = `${buttonBase} border border-line-strong bg-card text-ink hover:bg-raised`;
const quietButton = `${buttonBase} text-ink-2 hover:bg-raised hover:text-ink`;
const primaryButton = `${buttonBase} bg-accent px-6 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] hover:bg-accent-hover`;

function LoadingLines() {
  return (
    <div className="space-y-3 pt-1" aria-hidden>
      {["w-full", "w-11/12", "w-10/12", "w-7/12"].map((width) => (
        <div key={width} className={`h-3 ${width} animate-pulse rounded-full bg-raised`} />
      ))}
    </div>
  );
}

function CopyButton({
  text,
  label,
  copiedLabel,
}: {
  text: string;
  label: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    []
  );

  if (!text) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      helper.remove();
    }
    setCopied(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-ink-2 transition-colors duration-150 hover:bg-raised hover:text-ink"
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}

function ResultCard({
  title,
  hint,
  isLoading,
  copyText,
  copyLabels,
  className = "",
  children,
}: {
  title: string;
  hint: string;
  isLoading: boolean;
  copyText: string;
  copyLabels: { copy: string; copied: string };
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`flex flex-col rounded-2xl border border-line bg-card p-5 md:p-6 ${className}`}
      aria-busy={isLoading}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-6 text-ink">{title}</h2>
          <p className="mt-0.5 text-[13px] leading-5 text-ink-3">{hint}</p>
        </div>
        {!isLoading && <CopyButton text={copyText} label={copyLabels.copy} copiedLabel={copyLabels.copied} />}
      </div>
      <div className="min-h-20 flex-1">{isLoading ? <LoadingLines /> : children}</div>
    </section>
  );
}

function ResultText({
  text,
  empty,
  lang,
  reading = false,
}: {
  text: string;
  empty: string;
  lang: UiLanguage;
  reading?: boolean;
}) {
  const dir = lang === "ar" ? "rtl" : "ltr";

  if (!text) {
    return (
      <p dir={dir} lang={lang} className="text-sm leading-6 text-ink-3">
        {empty}
      </p>
    );
  }

  const arabicClass = reading
    ? "font-[family-name:var(--font-reading)] text-[19px] leading-[2.05] md:text-xl"
    : "text-[16px] leading-[1.9] md:text-[17px]";

  return (
    <p
      dir={dir}
      lang={lang}
      className={`whitespace-pre-wrap break-words text-ink ${lang === "ar" ? arabicClass : "text-[15px] leading-7"}`}
    >
      {text}
    </p>
  );
}

function tooLargeLink(kind: FileKind, language: UiLanguage) {
  const pdfBase = language === "ar" ? "https://www.ilovepdf.com/ar" : "https://www.ilovepdf.com";
  if (kind === "pdf") return `${pdfBase}/compress_pdf`;
  if (kind === "image") return "https://www.iloveimg.com/compress-image";
  return `${pdfBase}/${kind === "powerpoint" ? "powerpoint_to_pdf" : "word_to_pdf"}`;
}

const ExternalIcon = () => (
  <Icon className="h-4 w-4 rtl:-scale-x-100">
    <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </Icon>
);

/** Friendly, step-by-step help when a PDF or photo is over the upload limit. */
function TooLargeHelp({
  info,
  language,
  onUploadAgain,
}: {
  info: TooLargeInfo;
  language: UiLanguage;
  onUploadAgain: () => void;
}) {
  const t = uiText[language].tooLarge;
  const group = info.kind === "pdf" ? "pdf" : info.kind === "image" ? "image" : "office";

  return (
    <div role="alert" className="mt-3 rounded-[10px] border border-line-strong bg-paper p-4 sm:p-5">
      <p className="text-base font-semibold text-ink">
        {t.title} <span className="font-normal text-ink-2">(<bdi dir="ltr">{formatBytes(info.size)}</bdi>)</span>
      </p>
      <p className="mt-1 text-sm leading-6 text-ink-2">{t.intro}</p>

      <ol className="mt-4 space-y-3">
        {t.steps[group].map((step, index) => (
          <li key={step} className="flex gap-3 text-[15px] leading-7 text-ink">
            <span
              aria-hidden
              className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent-text"
            >
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <a
          href={tooLargeLink(info.kind, language)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${primaryButton} h-12 text-[15px]`}
        >
          {t.action[group]}
          <ExternalIcon />
          <span className="sr-only">({t.opensInNewTab})</span>
        </a>
        <button type="button" onClick={onUploadAgain} className={`${secondaryButton} h-12 text-[15px]`}>
          <UploadIcon />
          {t.uploadAgain}
        </button>
      </div>

      {group === "pdf" && <p className="mt-4 text-[13px] leading-5 text-ink-3">{t.tip}</p>}
    </div>
  );
}

/* -------------------------------- page -------------------------------- */

const emptyResult: ResultData = {
  simple: "",
  arabicExplanation: "",
  arabicTranslation: "",
  keywords: [],
};

type Status = "idle" | "preparing" | "processing";

export default function TranslatorPage() {
  const { language, toggleLanguage } = useUiLanguage();
  const t = uiText[language];

  const [input, setInput] = useState("");
  const [file, setFile] = useState<SelectedFile | null>(null);
  const [tooLarge, setTooLarge] = useState<TooLargeInfo | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null);
  const [result, setResult] = useState<ResultData>(emptyResult);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const dragDepthRef = useRef(0);

  const isBusy = status !== "idle";
  const trimmedInput = input.trim();
  const tooLong = input.length > MAX_TEXT_CHARS;
  const canSubmit = !isBusy && (file !== null || (trimmedInput.length > 0 && !tooLong));

  const hasResult = Boolean(
    result.simple || result.arabicExplanation || result.arabicTranslation || result.keywords.length
  );

  useEffect(() => () => abortRef.current?.abort(), []);

  const runRequest = useCallback(async (formData: FormData) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus("processing");
    setErrorCode(null);
    setResult(emptyResult);

    try {
      let res: Response;
      try {
        res = await fetch("/api/explain", { method: "POST", body: formData, signal: controller.signal });
      } catch (err) {
        if (controller.signal.aborted) return;
        throw new ClientError("network", err instanceof Error ? err.message : undefined);
      }

      const data = await readApiResponse(res);
      if (controller.signal.aborted) return;

      setResult(data);

      if (window.matchMedia("(max-width: 767px)").matches) {
        requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setErrorCode(err instanceof ClientError ? err.code : "ai_failed");
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStatus("idle");
      }
    }
  }, []);

  const submitFile = useCallback(
    (selected: SelectedFile) => {
      const formData = new FormData();
      if (selected.extractedText) {
        formData.append("extractedText", selected.extractedText);
        formData.append("sourceKind", selected.kind);
      } else {
        formData.append("file", selected.file);
      }
      void runRequest(formData);
    },
    [runRequest]
  );

  const submit = () => {
    if (!canSubmit) return;

    if (file) {
      submitFile(file);
      return;
    }

    const formData = new FormData();
    formData.append("text", trimmedInput);
    void runRequest(formData);
  };

  const cancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus("idle");
  };

  const acceptFile = async (incoming: File | undefined) => {
    if (!incoming || isBusy) return;

    const kind = detectFileKind(incoming);
    setResult(emptyResult);
    setTooLarge(null);

    if (kind === "legacy") {
      setErrorCode("legacy_office");
      return;
    }
    if (!kind) {
      setErrorCode("unsupported_file");
      return;
    }

    setErrorCode(null);
    let selected: SelectedFile = { file: incoming, kind };

    if (kind === "image") {
      setStatus("preparing");
      try {
        selected = { file: await prepareImageForUpload(incoming), kind };
      } catch {
        // Keep the original image.
      }
      setStatus("idle");
    }

    if (kind === "word" || kind === "powerpoint") {
      // Only the text is needed, so big files full of pictures still work.
      setStatus("preparing");
      const text = await readOfficeTextInBrowser(incoming, kind);
      setStatus("idle");

      if (text !== null) {
        if (!text) {
          setFile(null);
          setErrorCode("no_text");
          return;
        }
        const truncated = text.length > MAX_TEXT_CHARS;
        selected = {
          file: incoming,
          kind,
          extractedText: truncated ? text.slice(0, MAX_TEXT_CHARS) : text,
          truncated,
        };
      }
    }

    if (!selected.extractedText && selected.file.size > MAX_UPLOAD_BYTES) {
      setFile(null);
      setTooLarge({ name: incoming.name, size: incoming.size, kind });
      setErrorCode("too_large");
      return;
    }

    setFile(selected);
    submitFile(selected);
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    void acceptFile(picked);
  };

  const clearAll = () => {
    cancel();
    setFile(null);
    setTooLarge(null);
    setInput("");
    setErrorCode(null);
    setResult(emptyResult);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  };

  const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes("Files");

  const dropHandlers = {
    onDragEnter: (event: DragEvent<HTMLDivElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current += 1;
      setIsDragging(true);
    },
    onDragOver: (event: DragEvent<HTMLDivElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: () => {
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setIsDragging(false);
    },
    onDrop: (event: DragEvent<HTMLDivElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);
      void acceptFile(event.dataTransfer.files?.[0]);
    },
  };

  const copyLabels = { copy: t.copy, copied: t.copied };
  const isLoadingResults = status === "processing";
  const canRetry =
    (file !== null || trimmedInput.length > 0) &&
    !tooLong &&
    errorCode !== null &&
    !["legacy_office", "unsupported_file", "too_large", "text_too_long"].includes(errorCode);

  const allText = [
    result.simple && `${uiText.en.simpleTitle}\n${result.simple}`,
    result.arabicExplanation && `${uiText.ar.explanationTitle}\n${result.arabicExplanation}`,
    result.arabicTranslation && `${uiText.ar.translationTitle}\n${result.arabicTranslation}`,
    result.keywords.length > 0 &&
      `${uiText.en.keywordsTitle}\n${result.keywords.map((k) => `${k.en} — ${k.ar}`).join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    <div className="min-h-dvh">
      <SiteHeader language={language} onToggleLanguage={toggleLanguage} />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-8 md:pt-16">
        <div className="mb-8 max-w-2xl">
          <h1 className="text-balance text-[32px] font-medium leading-[1.3] text-ink md:text-[44px]">
            {t.heading}
          </h1>
          <p className="mt-3 text-pretty text-base leading-7 text-ink-2 md:text-[17px] md:leading-8">
            {t.subHeading}
          </p>
        </div>

        {/* ------------------------------ input ------------------------------ */}
        <section aria-label={t.inputTitle} className="rounded-2xl border border-line bg-card p-3 sm:p-4">
          <div
            {...dropHandlers}
            className={`relative rounded-[10px] border transition-colors duration-150 ${
              isDragging ? "border-accent-text bg-accent-soft" : "border-line bg-paper/60"
            }`}
          >
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-[10px] bg-card/90">
                <div className="flex items-center gap-2 text-sm font-medium text-accent-text">
                  <UploadIcon />
                  {t.dropHere}
                </div>
              </div>
            )}

            {file ? (
              <div className="flex min-h-[176px] items-center gap-3 p-4 md:min-h-[208px]">
                <div className="flex w-full items-center gap-3 rounded-[10px] border border-line bg-card p-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-text">
                    <FileIcon />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      <bdi>{file.file.name}</bdi>
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-3">
                      {t.fileTypes[file.kind]} · <bdi dir="ltr" className="tabular-nums">{formatBytes(file.file.size)}</bdi>
                      {file.truncated && <> · {t.longFileNote}</>}
                    </p>
                  </div>
                  <button type="button" onClick={clearAll} className={`${quietButton} h-9 px-3`}>
                    {t.remove}
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative">
                <label htmlFor="lecture-text" className="sr-only">
                  {t.placeholder}
                </label>
                <textarea
                  id="lecture-text"
                  ref={textareaRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t.placeholder}
                  dir="auto"
                  disabled={isBusy}
                  className="block h-44 w-full resize-y rounded-[10px] bg-transparent px-4 pb-8 pt-4 text-[15px] leading-7 text-ink outline-none placeholder:text-ink-3 focus-visible:outline-none disabled:opacity-60 md:h-52"
                />
                {input.length > 0 && (
                  <span
                    className={`pointer-events-none absolute bottom-3 end-4 text-xs tabular-nums ${
                      tooLong ? "text-danger" : "text-ink-3"
                    }`}
                  >
                    {t.counter(input.length.toLocaleString("en-US"), MAX_TEXT_CHARS.toLocaleString("en-US"))}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isBusy}
                className={secondaryButton}
              >
                <CameraIcon />
                {t.takePhoto}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                className={secondaryButton}
              >
                <UploadIcon />
                {t.uploadFile}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {isBusy ? (
                <>
                  <div className="flex h-11 flex-1 items-center gap-2 px-2 text-sm text-ink-2 sm:flex-none" role="status">
                    <Spinner />
                    <span>{status === "preparing" ? t.preparingFile : t.translating}</span>
                  </div>
                  {status === "processing" && (
                    <button type="button" onClick={cancel} className={secondaryButton}>
                      {t.cancel}
                    </button>
                  )}
                </>
              ) : (
                <>
                  {!file && (
                    <kbd
                      dir="ltr"
                      className="hidden h-6 items-center rounded-[5px] border border-line-strong bg-paper px-1.5 font-sans text-xs text-ink-3 shadow-[inset_0_-1px_0_var(--line)] lg:inline-flex"
                    >
                      {t.shortcut}
                    </kbd>
                  )}
                  {(hasResult || file || input) && (
                    <button type="button" onClick={clearAll} className={quietButton}>
                      {t.newTranslation}
                    </button>
                  )}
                  {!(file && hasResult && !errorCode) && (
                    <button
                      type="button"
                      onClick={submit}
                      disabled={!canSubmit}
                      className={`${primaryButton} flex-1 sm:flex-none`}
                    >
                      {file && errorCode ? t.retry : t.translate}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <p className="mt-3 px-1 text-[13px] leading-5 text-ink-3">{t.dropHint}</p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.pptx,image/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            onChange={handleFileInput}
            className="hidden"
            tabIndex={-1}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileInput}
            className="hidden"
            tabIndex={-1}
          />

          {errorCode === "too_large" && tooLarge && (
            <TooLargeHelp
              info={tooLarge}
              language={language}
              onUploadAgain={() => fileInputRef.current?.click()}
            />
          )}

          {errorCode && !(errorCode === "too_large" && tooLarge) && (
            <div
              role="alert"
              className="mt-3 flex flex-col gap-3 rounded-[10px] border border-danger/20 bg-danger-soft px-4 py-3 text-sm leading-6 text-danger sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="flex items-start gap-2">
                <AlertIcon />
                {t.errors[errorCode]}
              </span>
              {canRetry && (
                <button
                  type="button"
                  onClick={submit}
                  className="inline-flex h-8 shrink-0 items-center self-start rounded-lg border border-danger/25 bg-card px-3 text-[13px] font-medium text-danger transition-colors duration-150 hover:bg-danger-soft sm:self-auto"
                >
                  {t.retry}
                </button>
              )}
            </div>
          )}
        </section>

        {/* ----------------------------- results ----------------------------- */}
        <div ref={resultsRef} className="scroll-mt-20 pt-8 md:pt-10">
          <div aria-live="polite">
            {(isLoadingResults || hasResult) && (
              <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
                <p className="text-sm text-ink-2">
                  {isLoadingResults ? (file ? t.readingFile : t.readingText) : ""}
                </p>
                {hasResult && !isLoadingResults && (
                  <CopyButton text={allText} label={t.copyAll} copiedLabel={t.copied} />
                )}
              </div>
            )}
          </div>

          <div key={hasResult ? "filled" : "empty"} className="grid gap-4 md:grid-cols-2 md:gap-5">
            <ResultCard
              title={t.simpleTitle}
              hint={t.simpleHint}
              isLoading={isLoadingResults}
              copyText={result.simple}
              copyLabels={copyLabels}
              className={hasResult ? "rise-in" : ""}
            >
              <ResultText text={result.simple} empty={t.simpleEmpty} lang="en" />
            </ResultCard>

            <ResultCard
              title={t.explanationTitle}
              hint={t.explanationHint}
              isLoading={isLoadingResults}
              copyText={result.arabicExplanation}
              copyLabels={copyLabels}
              className={hasResult ? "rise-in [animation-delay:50ms]" : ""}
            >
              <ResultText text={result.arabicExplanation} empty={t.explanationEmpty} lang="ar" />
            </ResultCard>

            <ResultCard
              title={t.translationTitle}
              hint={t.translationHint}
              isLoading={isLoadingResults}
              copyText={result.arabicTranslation}
              copyLabels={copyLabels}
              className={`md:col-span-2 ${hasResult ? "rise-in [animation-delay:100ms]" : ""}`}
            >
              <ResultText text={result.arabicTranslation} empty={t.translationEmpty} lang="ar" reading />
            </ResultCard>

            <ResultCard
              title={t.keywordsTitle}
              hint={t.keywordsHint}
              isLoading={isLoadingResults}
              copyText={result.keywords.map((k) => `${k.en} — ${k.ar}`).join("\n")}
              copyLabels={copyLabels}
              className={`md:col-span-2 ${hasResult ? "rise-in [animation-delay:150ms]" : ""}`}
            >
              {result.keywords.length > 0 ? (
                <dl className="grid gap-x-8 sm:grid-cols-2">
                  {result.keywords.map((keyword, index) => (
                    <div
                      key={`${keyword.en}-${index}`}
                      className="flex min-h-12 items-center justify-between gap-4 border-b border-line py-2"
                    >
                      <dt dir="ltr" lang="en" className="min-w-0 text-[15px] text-ink">
                        {keyword.en}
                      </dt>
                      <dd dir="rtl" lang="ar" className="min-w-0 text-end text-[16px] text-ink">
                        <span className="marker">{keyword.ar}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm leading-6 text-ink-3">{t.keywordsEmpty}</p>
              )}
            </ResultCard>
          </div>
        </div>
      </main>
    </div>
  );
}
