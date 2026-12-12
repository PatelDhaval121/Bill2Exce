import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const isPdf = (file) =>
  file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

const enhanceForOcr = async (source) => {
  const image = await createImageBitmap(source);
  const maxDimension = Math.max(image.width, image.height);
  const scale = Math.min(
    2.5,
    3000 / maxDimension,
    Math.max(1, 2200 / maxDimension)
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));

  try {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("Unable to create a canvas for image enhancement.");
    }

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    for (let index = 0; index < pixels.length; index += 4) {
      const grayscale =
        pixels[index] * 0.299 +
        pixels[index + 1] * 0.587 +
        pixels[index + 2] * 0.114;
      const contrastAdjusted = Math.max(
        0,
        Math.min(255, (grayscale - 128) * 1.35 + 128)
      );
      pixels[index] = contrastAdjusted;
      pixels[index + 1] = contrastAdjusted;
      pixels[index + 2] = contrastAdjusted;
    }
    context.putImageData(imageData, 0, 0);

    return canvas;
  } catch (error) {
    canvas.width = 0;
    canvas.height = 0;
    throw error;
  } finally {
    image.close();
  }
};

const recognizeWithEnhancement = async (source, worker) => {
  const originalResult = await worker.recognize(source);
  const enhancedCanvas = await enhanceForOcr(source);

  try {
    const enhancedResult = await worker.recognize(enhancedCanvas);
    const originalText = originalResult.data.text.trim();
    const enhancedText = enhancedResult.data.text.trim();
    const getScore = (result, text) =>
      (result.data.confidence || 0) *
      Math.log1p(text.replace(/\s/g, "").length);
    const bestResult =
      !originalText ||
      (enhancedText &&
        getScore(enhancedResult, enhancedText) >
          getScore(originalResult, originalText))
        ? enhancedResult
        : originalResult;

    return {
      text: bestResult.data.text,
      confidence: Math.round(bestResult.data.confidence || 0),
    };
  } finally {
    enhancedCanvas.width = 0;
    enhancedCanvas.height = 0;
  }
};

const readPdfText = async (file, worker, onPage) => {
  const pdf = await pdfjsLib.getDocument({
    data: await file.arrayBuffer(),
  }).promise;
  const pages = [];

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      onPage(pageNumber, pdf.numPages);
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Unable to create a canvas for this PDF.");
      }

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      pages.push(await recognizeWithEnhancement(canvas, worker));
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    await pdf.destroy();
  }

  return {
    text: pages.map((page) => page.text).join("\n"),
    confidence: Math.round(
      pages.reduce((total, page) => total + page.confidence, 0) /
        Math.max(1, pages.length)
    ),
  };
};

const findInvoiceNumber = (text) => {
  const match = text.match(
    /\b(?:invoice|bill|tax\s*invoice)\s*(?:no\.?|number|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]*)/i
  );
  return match?.[1] ?? "";
};

const findInvoiceDate = (text) => {
  const numericMatch = text.match(
    /\b(\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/
  );
  if (numericMatch) return numericMatch[1];

  const monthMatch = text.match(
    /\b((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?[,]?\s+\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[,]?\s+\d{2,4})\b/i
  );
  return monthMatch?.[1] ?? "";
};

const findTotal = (text) => {
  const lines = text.split(/\r?\n/);

  for (const [index, line] of lines.entries()) {
    if (
      !/\b(grand\s+total|total\s+amount|net\s+payable|amount\s+due|invoice\s+total|total)\b/i.test(
        line
      )
    ) {
      continue;
    }

    for (const candidate of [line, lines[index + 1] || ""]) {
      const amounts = candidate.match(/\d[\d,]*(?:\.\d{1,2})?/g);
      if (!amounts?.length) continue;

      const amount = amounts[amounts.length - 1].replace(/,/g, "");
      if (Number.isFinite(Number(amount))) return amount;
    }
  }

  return "";
};

const findSupplier = (text) => {
  const ignoredLines = new Set([
    "invoice",
    "tax invoice",
    "bill",
    "receipt",
    "original",
    "duplicate",
  ]);
  const candidate = text
    .split(/\r?\n/)
    .slice(0, 10)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .find(
      (line) =>
        line.length > 2 &&
        /[a-z]/i.test(line) &&
        !ignoredLines.has(line.toLowerCase()) &&
        !/^(?:invoice|bill)\s*(?:no|number|#)\b/i.test(line)
    );

  return candidate ?? "";
};

export const processBillFile = async (file, worker, onPage = () => {}) => {
  const result = isPdf(file)
    ? await readPdfText(file, worker, onPage)
    : await recognizeWithEnhancement(file, worker);
  const { text } = result;

  return {
    fileName: file.name,
    billNumber: findInvoiceNumber(text),
    supplier: findSupplier(text),
    date: findInvoiceDate(text),
    amount: findTotal(text),
    confidence: result.confidence,
    text,
  };
};
