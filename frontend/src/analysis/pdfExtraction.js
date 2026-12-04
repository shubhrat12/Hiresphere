export const PDF_LIMITS = Object.freeze({
  maxBytes: 5 * 1024 * 1024,
  maxPages: 20,
  maxCharacters: 50000,
  timeoutMs: 20000,
});

const WORKER_PATH = `${process.env.PUBLIC_URL || ""}/pdf.worker.min.mjs`;

function validateFile(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new Error("Choose a PDF file to import.");
  }
  const looksLikePdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  if (!looksLikePdf) throw new Error("Only PDF files can be imported.");
  if (file.size > PDF_LIMITS.maxBytes) throw new Error("PDF files must be 5 MB or smaller.");
  if (file.size === 0) throw new Error("The selected PDF is empty.");
}

function withTimeout(promise, milliseconds) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("PDF extraction took too long and was stopped.")), milliseconds);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function pageTextFromItems(items) {
  let text = "";
  let previousY = null;
  for (const item of items) {
    if (!item || typeof item.str !== "string") continue;
    const y = Array.isArray(item.transform) ? item.transform[5] : null;
    const startsNewLine = previousY !== null && y !== null && Math.abs(y - previousY) > 4;
    if (text && startsNewLine && !text.endsWith("\n")) text += "\n";
    else if (text && !/\s$/.test(text) && item.str && !/^\s/.test(item.str)) text += " ";
    text += item.str;
    if (item.hasEOL && !text.endsWith("\n")) text += "\n";
    if (y !== null) previousY = y;
  }
  return text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function friendlyPdfError(error) {
  const name = error?.name || "";
  if (name === "PasswordException") return "This PDF is password-protected. Remove the password locally before importing it.";
  if (name === "InvalidPDFException" || name === "MissingPDFException") return "This file could not be read as a valid PDF.";
  if (name === "UnexpectedResponseException") return "The PDF could not be read locally.";
  return error?.message || "The PDF could not be extracted.";
}

export async function extractPdfText(
  file,
  { loadPdfJs = () => import("pdfjs-dist/build/pdf.mjs"), timeoutMs = PDF_LIMITS.timeoutMs } = {}
) {
  validateFile(file);
  let loadingTask;
  const deadline = Date.now() + timeoutMs;
  const beforeDeadline = promise => withTimeout(promise, Math.max(1, deadline - Date.now()));
  try {
    const pdfjs = await beforeDeadline(loadPdfJs());
    pdfjs.GlobalWorkerOptions.workerSrc = WORKER_PATH;
    const bytes = new Uint8Array(await beforeDeadline(file.arrayBuffer()));
    loadingTask = pdfjs.getDocument({
      data: bytes,
      enableScripting: false,
      isEvalSupported: false,
      useSystemFonts: true,
    });
    const document = await beforeDeadline(loadingTask.promise);
    if (document.numPages > PDF_LIMITS.maxPages) {
      throw new Error(`PDFs must be ${PDF_LIMITS.maxPages} pages or fewer.`);
    }

    const pageTexts = [];
    const pageCharacterCounts = [];
    let replacementCharacters = 0;
    let extractedCharacters = 0;
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await beforeDeadline(document.getPage(pageNumber));
      const content = await beforeDeadline(page.getTextContent({ disableNormalization: false }));
      const pageText = pageTextFromItems(content.items || []);
      pageTexts.push(pageText);
      pageCharacterCounts.push(pageText.replace(/\s/g, "").length);
      replacementCharacters += (pageText.match(/\uFFFD/g) || []).length;
      extractedCharacters += pageText.length;
      if (extractedCharacters > PDF_LIMITS.maxCharacters) {
        throw new Error("The extracted PDF text exceeds the 50,000 character limit.");
      }
      page.cleanup?.();
    }

    const text = pageTexts.filter(Boolean).join("\n\n").trim();
    const warnings = [];
    const sparsePages = pageCharacterCounts.filter(count => count < 40).length;
    if (!text) {
      warnings.push({ code: "no-text", severity: "warning", message: "No selectable text was found. This may be an image-only or scanned PDF." });
    } else if (sparsePages > 0) {
      warnings.push({ code: "sparse-pages", severity: "warning", message: `${sparsePages} of ${document.numPages} pages contained very little selectable text; review the extracted text for omissions.` });
    }
    if (replacementCharacters > 0) {
      warnings.push({ code: "replacement-characters", severity: "warning", message: `${replacementCharacters} unreadable character${replacementCharacters === 1 ? " was" : "s were"} replaced during extraction.` });
    }
    warnings.push({ code: "local-processing", severity: "info", message: `Extracted ${text.length.toLocaleString()} characters from ${document.numPages} page${document.numPages === 1 ? "" : "s"} in this browser.` });

    return {
      text,
      diagnostics: {
        fileName: file.name || "resume.pdf",
        fileSize: file.size,
        pages: document.numPages,
        characters: text.length,
        warnings,
      },
    };
  } catch (error) {
    throw new Error(friendlyPdfError(error));
  } finally {
    try { await loadingTask?.destroy?.(); } catch (_) { /* Best-effort worker cleanup. */ }
  }
}
