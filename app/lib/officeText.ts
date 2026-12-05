/**
 * Text extraction for .docx and .pptx files, shared by the server and the browser.
 *
 * In the browser this lets us send only the text of a Word or PowerPoint file, so large
 * presentations full of pictures still work without the user having to shrink anything.
 */

/** Decompresses raw DEFLATE data (ZIP compression method 8). */
export type Inflate = (data: Uint8Array) => Promise<Uint8Array>;

export class OfficeFileError extends Error {}

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

const utf8 = new TextDecoder("utf-8");

/** Reads the wanted entries of a ZIP archive using its central directory. */
async function readZipEntries(
  bytes: Uint8Array,
  wanted: (name: string) => boolean,
  inflate: Inflate
): Promise<Map<string, Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = new Map<string, Uint8Array>();

  let eocd = -1;
  const searchStart = Math.max(0, bytes.length - 22 - 0xffff);
  for (let i = bytes.length - 22; i >= searchStart; i--) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) {
      eocd = i;
      break;
    }
  }

  if (eocd < 0) {
    throw new OfficeFileError("Not a valid Office (ZIP) file.");
  }

  const entryCount = view.getUint16(eocd + 10, true);
  let pointer = view.getUint32(eocd + 16, true);

  for (let i = 0; i < entryCount; i++) {
    if (pointer + 46 > bytes.length || view.getUint32(pointer, true) !== CENTRAL_SIGNATURE) break;

    const method = view.getUint16(pointer + 10, true);
    const compressedSize = view.getUint32(pointer + 20, true);
    const nameLength = view.getUint16(pointer + 28, true);
    const extraLength = view.getUint16(pointer + 30, true);
    const commentLength = view.getUint16(pointer + 32, true);
    const localOffset = view.getUint32(pointer + 42, true);
    const name = utf8.decode(bytes.subarray(pointer + 46, pointer + 46 + nameLength));

    pointer += 46 + nameLength + extraLength + commentLength;

    if (!wanted(name)) continue;
    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== LOCAL_SIGNATURE) continue;

    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) continue;

    const raw = bytes.subarray(dataStart, dataEnd);

    try {
      if (method === 0) {
        entries.set(name, raw);
      } else if (method === 8) {
        entries.set(name, await inflate(raw));
      }
    } catch {
      // Skip entries that cannot be decompressed.
    }
  }

  return entries;
}

function decodeXmlEntities(value: string) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase();
    if (lower === "amp") return "&";
    if (lower === "lt") return "<";
    if (lower === "gt") return ">";
    if (lower === "quot") return '"';
    if (lower === "apos") return "'";
    const code = lower.startsWith("#x")
      ? Number.parseInt(lower.slice(2), 16)
      : Number.parseInt(lower.slice(1), 10);
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

/** Extracts visible text from Office XML, keeping paragraph breaks. */
function officeXmlToText(xml: string, textTag: "w:t" | "a:t", paragraphTag: "w:p" | "a:p") {
  const tokenPattern = new RegExp(
    `<${textTag}(?:\\s[^>]*)?>([\\s\\S]*?)</${textTag}>|</${paragraphTag}>|<w:tab\\s*/>|<(?:w|a):br\\s*/?>`,
    "g"
  );

  let output = "";
  for (const match of xml.matchAll(tokenPattern)) {
    if (match[1] !== undefined) {
      output += decodeXmlEntities(match[1]);
    } else if (match[0].startsWith("</")) {
      output += "\n";
    } else if (match[0].includes("tab")) {
      output += "\t";
    } else {
      output += "\n";
    }
  }

  return output;
}

export function cleanExtractedText(text: string) {
  return text
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const WORD_PARTS = ["word/document.xml", "word/footnotes.xml", "word/endnotes.xml"];

export async function extractWordText(bytes: Uint8Array, inflate: Inflate) {
  const entries = await readZipEntries(bytes, (name) => WORD_PARTS.includes(name), inflate);

  const text = WORD_PARTS.map((name) => entries.get(name))
    .filter((entry): entry is Uint8Array => Boolean(entry))
    .map((entry) => officeXmlToText(utf8.decode(entry), "w:t", "w:p"))
    .join("\n");

  return cleanExtractedText(text);
}

export async function extractPowerPointText(bytes: Uint8Array, inflate: Inflate) {
  const isSlide = (name: string) => /^ppt\/slides\/slide\d+\.xml$/i.test(name);
  const entries = await readZipEntries(bytes, isSlide, inflate);
  const slideNumber = (name: string) => Number.parseInt(name.match(/(\d+)\.xml$/)?.[1] || "0", 10);

  const text = [...entries.keys()]
    .sort((a, b) => slideNumber(a) - slideNumber(b))
    .map((name, index) => {
      const slideText = cleanExtractedText(
        officeXmlToText(utf8.decode(entries.get(name) as Uint8Array), "a:t", "a:p")
      );
      return slideText ? `--- Slide ${index + 1} ---\n${slideText}` : "";
    })
    .filter(Boolean)
    .join("\n\n");

  return cleanExtractedText(text);
}
