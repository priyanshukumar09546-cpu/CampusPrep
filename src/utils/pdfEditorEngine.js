// ============================================================================
// PROFESSORVIRUS — CLIENT-SIDE PDF EDITOR ENGINE
// Powered by PDF.js (Rendering/Text/Forms) + @cantoo/pdf-lib (Vector Export & Crypto)
// + Tesseract.js (On-demand OCR) + docx (Word Export) + JSZip (Batch Export)
// 100% Browser-Side Processing: Documents never leave the user's device.
// ============================================================================

import * as pdfjsLib from 'pdfjs-dist';
import {
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
  PDFName,
  PDFString,
  pushGraphicsState,
  popGraphicsState,
  concatTransformationMatrix,
} from '@cantoo/pdf-lib';
import JSZip from 'jszip';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';

// Max client-side PDF file size limit (100 MB)
export const MAX_PDF_FILE_BYTES = 100 * 1024 * 1024;

let workerInitialized = false;
export function initPdfJsWorker() {
  if (workerInitialized) return;
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    workerInitialized = true;
  } catch (err) {
    console.warn('[PdfEditorEngine] Worker init warning:', err);
  }
}

export function formatFileSize(bytes = 0) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function hexToPdfRgb(hex = '#000000') {
  const clean = String(hex || '#000000').replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return rgb(isNaN(r) ? 0 : r, isNaN(g) ? 0 : g, isNaN(b) ? 0 : b);
}

/**
 * Validate raw magic bytes for PDF (%PDF-) or supported images
 */
export function detectBufferType(uint8) {
  if (!uint8 || uint8.length < 4) return 'unknown';
  const header = String.fromCharCode(...uint8.slice(0, Math.min(1024, uint8.length)));
  if (header.includes('%PDF-')) return 'pdf';
  if (uint8[0] === 0x89 && uint8[1] === 0x50 && uint8[2] === 0x4e && uint8[3] === 0x47) return 'png';
  if (uint8[0] === 0xff && uint8[1] === 0xd8 && uint8[2] === 0xff) return 'jpeg';
  if (
    uint8.length >= 12 &&
    String.fromCharCode(...uint8.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...uint8.slice(8, 12)) === 'WEBP'
  ) {
    return 'webp';
  }
  return 'unknown';
}

/**
 * Create a brand-new blank 1-page A4 PDF in memory
 */
export async function createBlankPdfBytes(width = 595.28, height = 841.89) {
  const doc = await PDFDocument.create();
  doc.addPage([width, height]);
  return await doc.save();
}

/**
 * Load a PDF buffer with PDF.js + @cantoo/pdf-lib, handling password protection & errors cleanly
 */
export async function loadPdfDocumentSource(rawBytes, fileName = 'document.pdf', password = '') {
  initPdfJsWorker();
  const uint8 = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);

  if (uint8.byteLength > MAX_PDF_FILE_BYTES) {
    const err = new Error(`File exceeds the ${formatFileSize(MAX_PDF_FILE_BYTES)} browser processing limit.`);
    err.code = 'FILE_TOO_LARGE';
    throw err;
  }

  const detected = detectBufferType(uint8);
  if (detected !== 'pdf') {
    const err = new Error('The selected file is not a valid PDF document (%PDF- header missing).');
    err.code = 'INVALID_PDF';
    throw err;
  }

  let pdfjsDoc;
  try {
    // PDF.js detaches/transfers buffers passed directly, so always clone a copy for PDF.js
    const task = pdfjsLib.getDocument({
      data: uint8.slice(),
      password: password || undefined,
      cMapUrl: undefined,
      standardFontDataUrl: undefined,
    });
    pdfjsDoc = await task.promise;
  } catch (err) {
    if (err?.name === 'PasswordException') {
      const pErr = new Error(
        err.code === 2
          ? 'Incorrect password. Please enter the valid document password.'
          : 'This PDF is password-protected. Enter the password to open it.'
      );
      pErr.code = err.code === 2 ? 'INCORRECT_PASSWORD' : 'NEED_PASSWORD';
      throw pErr;
    }
    const cErr = new Error(err?.message || 'Unable to parse this PDF. It may be corrupted or unsupported.');
    cErr.code = 'CORRUPTED_PDF';
    throw cErr;
  }

  let pdfLibDoc;
  try {
    pdfLibDoc = await PDFDocument.load(uint8.slice(), {
      password: password || undefined,
      ignoreEncryption: !password,
    });
  } catch (err) {
    const pErr = new Error('This PDF uses unsupported encryption or structure for modification.');
    pErr.code = 'ENCRYPTED_LOAD_ERROR';
    throw pErr;
  }

  // Extract AcroForm fields from pdf-lib
  const formFields = [];
  try {
    const form = pdfLibDoc.getForm();
    const fields = form.getFields();
    for (const f of fields) {
      const name = f.getName();
      const ctorName = f.constructor?.name || '';
      let type = 'text';
      let value = '';
      let options = [];
      if (ctorName.includes('CheckBox')) {
        type = 'checkbox';
        try { value = f.isChecked(); } catch { value = false; }
      } else if (ctorName.includes('RadioGroup')) {
        type = 'radio';
        try {
          value = f.getSelected() || '';
          options = f.getOptions() || [];
        } catch {}
      } else if (ctorName.includes('Dropdown') || ctorName.includes('OptionList')) {
        type = 'select';
        try {
          const sel = f.getSelected();
          value = Array.isArray(sel) ? (sel[0] || '') : (sel || '');
          options = f.getOptions() || [];
        } catch {}
      } else if (ctorName.includes('TextField')) {
        type = 'text';
        try { value = f.getText() || ''; } catch { value = ''; }
      } else {
        continue;
      }
      formFields.push({ name, type, value, options });
    }
  } catch {
    // Document has no AcroForm or partial AcroForm
  }

  // Build page descriptor objects
  const numPages = pdfjsDoc.numPages;
  const pages = [];
  for (let i = 1; i <= numPages; i++) {
    const p = await pdfjsDoc.getPage(i);
    const vp = p.getViewport({ scale: 1 });
    pages.push({
      id: `pg-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      sourceDocId: 'primary',
      sourcePageIndex: i - 1, // 0-based index in sourceDoc
      originalRotation: ((p.rotate || 0) % 360 + 360) % 360,
      extraRotation: 0,
      widthPt: vp.width,
      heightPt: vp.height,
      isBlank: false,
      label: `Page ${i}`,
    });
  }

  return {
    bytes: uint8,
    fileName,
    passwordUsed: password || '',
    pdfjsDoc,
    pdfLibDoc,
    formFields,
    pages,
  };
}

/**
 * Extract interactive editable text runs on a page using PDF.js getTextContent()
 */
export async function extractPageTextRuns(pdfjsPage, totalRotation = 0) {
  const viewport = pdfjsPage.getViewport({ scale: 1, rotation: totalRotation });
  const textContent = await pdfjsPage.getTextContent();
  const styles = textContent.styles || {};
  const runs = [];

  for (let idx = 0; idx < (textContent.items || []).length; idx++) {
    const item = textContent.items[idx];
    if (!item.str || !item.str.trim()) continue;

    // Combine PDF.js viewport transform with text item transform
    const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
    const fontHeight = Math.hypot(tx[2], tx[3]) || Math.abs(item.height) || 12;
    const widthVp = item.width * (viewport.scale || 1);
    // In viewport coordinates, tx[4] is left x, tx[5] is baseline y
    const left = tx[4];
    const top = tx[5] - fontHeight * 0.85;
    const heightVp = fontHeight * 1.18;

    if (widthVp < 2 || heightVp < 2) continue;

    const styleInfo = styles[item.fontName] || {};
    const fontFamilyRaw = String(styleInfo.fontFamily || item.fontName || '').toLowerCase();
    const isBold = fontFamilyRaw.includes('bold') || fontFamilyRaw.includes('black') || fontFamilyRaw.includes('700');
    const isItalic = fontFamilyRaw.includes('italic') || fontFamilyRaw.includes('oblique');
    let fontFamily = 'Helvetica';
    if (fontFamilyRaw.includes('times') || fontFamilyRaw.includes('serif') || fontFamilyRaw.includes('georgia')) {
      fontFamily = 'TimesRoman';
    } else if (fontFamilyRaw.includes('courier') || fontFamilyRaw.includes('mono') || fontFamilyRaw.includes('consola')) {
      fontFamily = 'Courier';
    }

    runs.push({
      id: `txt-${idx}`,
      text: item.str,
      xPct: (left / viewport.width) * 100,
      yPct: (top / viewport.height) * 100,
      wPct: Math.min(100, (widthVp / viewport.width) * 100),
      hPct: Math.min(100, (heightVp / viewport.height) * 100),
      fontSizePt: Math.max(6, Math.min(72, Math.round(fontHeight * 10) / 10)),
      fontFamily,
      isBold,
      isItalic,
    });
  }
  return runs;
}

/**
 * Extract interactive AcroForm widget rectangles for a page
 */
export async function extractPageFormWidgets(pdfjsPage, totalRotation = 0) {
  const viewport = pdfjsPage.getViewport({ scale: 1, rotation: totalRotation });
  let annots = [];
  try {
    annots = await pdfjsPage.getAnnotations();
  } catch {
    return [];
  }
  const widgets = [];
  for (const a of annots) {
    if (a.subtype !== 'Widget' || !a.rect) continue;
    const rect = viewport.convertToViewportRectangle(a.rect);
    const left = Math.min(rect[0], rect[2]);
    const right = Math.max(rect[0], rect[2]);
    const top = Math.min(rect[1], rect[3]);
    const bottom = Math.max(rect[1], rect[3]);
    const w = right - left;
    const h = bottom - top;
    if (w < 4 || h < 4) continue;

    widgets.push({
      id: a.id || `w-${widgets.length}`,
      fieldName: a.fieldName || '',
      fieldType: a.fieldType || 'Tx', // Tx (text), Btn (checkbox/radio), Ch (select)
      checkBox: Boolean(a.checkBox),
      radioButton: Boolean(a.radioButton),
      exportValue: a.buttonValue || 'Yes',
      multiLine: Boolean(a.multiLine),
      options: Array.isArray(a.options) ? a.options.map((o) => o.displayValue || o.exportValue || String(o)) : [],
      xPct: (left / viewport.width) * 100,
      yPct: (top / viewport.height) * 100,
      wPct: (w / viewport.width) * 100,
      hPct: (h / viewport.height) * 100,
    });
  }
  return widgets;
}

/**
 * Resolve StandardFont key from family, bold, italic flags
 */
function pickStandardFont(family = 'Helvetica', bold = false, italic = false) {
  if (family === 'TimesRoman') {
    if (bold && italic) return StandardFonts.TimesRomanBoldItalic;
    if (bold) return StandardFonts.TimesRomanBold;
    if (italic) return StandardFonts.TimesRomanItalic;
    return StandardFonts.TimesRoman;
  }
  if (family === 'Courier') {
    if (bold && italic) return StandardFonts.CourierBoldOblique;
    if (bold) return StandardFonts.CourierBold;
    if (italic) return StandardFonts.CourierOblique;
    return StandardFonts.Courier;
  }
  if (bold && italic) return StandardFonts.HelveticaBoldOblique;
  if (bold) return StandardFonts.HelveticaBold;
  if (italic) return StandardFonts.HelveticaOblique;
  return StandardFonts.Helvetica;
}

/**
 * Convert an arbitrary image dataURL (e.g. WebP/SVG) to crisp PNG Uint8Array via Canvas
 */
async function dataUrlToEmbeddableImage(pdfDoc, dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const isJpg = dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg');
  const isPng = dataUrl.startsWith('data:image/png');

  if (isJpg || isPng) {
    const base64 = dataUrl.split(',')[1];
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return isJpg ? await pdfDoc.embedJpg(bytes) : await pdfDoc.embedPng(bytes);
  }

  // Fallback for WebP / SVG / BMP -> rasterize to PNG via Canvas
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width || 400;
  canvas.height = img.naturalHeight || img.height || 200;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const pngDataUrl = canvas.toDataURL('image/png');
  const base64 = pngDataUrl.split(',')[1];
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return await pdfDoc.embedPng(bytes);
}

/**
 * Compute CTM matrix and visual width/height to draw in a 0°-like visual bottom-left coordinate frame
 */
function getVisualTransformForPage(page) {
  const box = page.getCropBox() || page.getMediaBox();
  const bx = box.x || 0;
  const by = box.y || 0;
  const bw = box.width;
  const bh = box.height;
  const rot = (((page.getRotation()?.angle || 0) % 360) + 360) % 360;

  if (rot === 90) {
    return { vWidth: bh, vHeight: bw, matrix: [0, 1, -1, 0, bx + bw, by] };
  }
  if (rot === 180) {
    return { vWidth: bw, vHeight: bh, matrix: [-1, 0, 0, -1, bx + bw, by + bh] };
  }
  if (rot === 270) {
    return { vWidth: bh, vHeight: bw, matrix: [0, -1, 1, 0, bx, by + bh] };
  }
  return { vWidth: bw, vHeight: bh, matrix: [1, 0, 0, 1, bx, by] };
}

/**
 * Export the full edited PDF without rasterizing original pages!
 * Embeds edited text patches, vector text, shapes, freehand ink, highlights, images,
 * signatures, stamps, comments (/Text /Annot), page numbers, watermarks, form values, and encryption.
 */
export async function exportEditedPdf({
  sourceDocsMap, // Map<sourceDocId, { pdfLibDoc }>
  pages,
  annotationsByPage, // Record<pageId, Array<Annotation>>
  textPatchesByPage, // Record<pageId, Array<TextPatch>>
  formValues, // Record<fieldName, string|boolean>
  pageNumbersConfig, // { enabled, position, format, startNumber, fontSize, color }
  watermarkConfig, // { enabled, text, fontSize, opacity, angle, color }
  encryptionConfig, // { enabled, userPassword, ownerPassword, allowPrinting, allowCopying, allowModifying }
}) {
  if (!pages || pages.length === 0) {
    throw new Error('Cannot export an empty document. Keep at least 1 page.');
  }

  const outDoc = await PDFDocument.create();
  const fontCache = new Map();
  const getFont = async (family, bold, italic) => {
    const std = pickStandardFont(family, bold, italic);
    if (!fontCache.has(std)) {
      fontCache.set(std, await outDoc.embedFont(std));
    }
    return fontCache.get(std);
  };

  // Check if output is strictly reordered/modified from primary doc only (to preserve AcroForm cleanly if single primary doc)
  const canTryApplyFormsOnSource =
    formValues &&
    Object.keys(formValues).length > 0 &&
    sourceDocsMap?.primary?.pdfLibDoc;

  // Prepare temporary cloned primary doc with updated form field values if applicable
  let primaryWithForms = null;
  if (canTryApplyFormsOnSource) {
    try {
      const origBytes = await sourceDocsMap.primary.pdfLibDoc.save();
      primaryWithForms = await PDFDocument.load(origBytes);
      const form = primaryWithForms.getForm();
      for (const [name, val] of Object.entries(formValues)) {
        try {
          const field = form.getField(name);
          const ctor = field.constructor?.name || '';
          if (ctor.includes('CheckBox')) {
            if (val) field.check();
            else field.uncheck();
          } else if (ctor.includes('RadioGroup')) {
            if (val) field.select(String(val));
          } else if (ctor.includes('Dropdown') || ctor.includes('OptionList')) {
            if (val) field.select(String(val));
          } else if (ctor.includes('TextField')) {
            field.setText(String(val ?? ''));
          }
        } catch {
          // Ignore incompatible field write
        }
      }
      try {
        // Update appearances so viewers show filled text/checkmarks immediately
        const defaultFont = await primaryWithForms.embedFont(StandardFonts.Helvetica);
        form.updateFieldAppearances(defaultFont);
      } catch {}
    } catch {
      primaryWithForms = null;
    }
  }

  const totalOutPages = pages.length;

  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    const pgMeta = pages[pIdx];
    let outPage;

    if (pgMeta.isBlank) {
      outPage = outDoc.addPage([pgMeta.widthPt || 595.28, pgMeta.heightPt || 841.89]);
      if (pgMeta.extraRotation) {
        outPage.setRotation(degrees(pgMeta.extraRotation % 360));
      }
    } else {
      const srcDocEntry = pgMeta.sourceDocId === 'primary' && primaryWithForms
        ? { pdfLibDoc: primaryWithForms }
        : sourceDocsMap[pgMeta.sourceDocId];

      if (!srcDocEntry?.pdfLibDoc) {
        throw new Error(`Missing PDF source for page ${pIdx + 1}`);
      }
      const [copiedPage] = await outDoc.copyPages(srcDocEntry.pdfLibDoc, [pgMeta.sourcePageIndex]);
      outPage = outDoc.addPage(copiedPage);
      const baseRot = outPage.getRotation()?.angle || 0;
      const finalRot = ((baseRot + (pgMeta.extraRotation || 0)) % 360 + 360) % 360;
      outPage.setRotation(degrees(finalRot));
    }

    const { vWidth, vHeight, matrix } = getVisualTransformForPage(outPage);
    const patches = textPatchesByPage?.[pgMeta.id] || [];
    const annots = annotationsByPage?.[pgMeta.id] || [];
    const hasOverlayItems =
      patches.length > 0 ||
      annots.length > 0 ||
      pageNumbersConfig?.enabled ||
      watermarkConfig?.enabled;

    if (!hasOverlayItems) continue;

    // Enter visual coordinate space (0,0 = bottom-left of rotated view, +X right, +Y up)
    outPage.pushOperators(pushGraphicsState(), concatTransformationMatrix(...matrix));

    // 1. Apply Edited Existing Text Patches (cover original glyph + render new text)
    for (const patch of patches) {
      if (!patch.edited && !patch.deleted) continue;
      const px = (patch.xPct / 100) * vWidth;
      const pw = Math.max(8, (patch.wPct / 100) * vWidth);
      const ph = Math.max(8, (patch.hPct / 100) * vHeight);
      const pyBottom = vHeight - ((patch.yPct / 100) * vHeight) - ph;

      // White/background cover patch
      outPage.drawRectangle({
        x: px - 1.5,
        y: pyBottom - 1.5,
        width: pw + 4,
        height: ph + 3,
        color: hexToPdfRgb(patch.bgColor || '#FFFFFF'),
      });

      if (!patch.deleted && patch.newText) {
        const font = await getFont(patch.fontFamily, patch.isBold, patch.isItalic);
        const fSize = patch.fontSizePt || 12;
        outPage.drawText(String(patch.newText), {
          x: px,
          y: pyBottom + Math.max(1, ph * 0.2),
          size: fSize,
          font,
          color: hexToPdfRgb(patch.color || '#111827'),
        });
      }
    }

    // 2. Render User Annotations in Layer Order
    for (const ann of annots) {
      const ax = (ann.xPct / 100) * vWidth;
      const aw = ((ann.wPct || 15) / 100) * vWidth;
      const ah = ((ann.hPct || 5) / 100) * vHeight;
      const ayTop = (ann.yPct / 100) * vHeight;
      const ayBottom = vHeight - ayTop - ah;
      const opacity = ann.opacity ?? 1;

      if (ann.type === 'whiteout') {
        outPage.drawRectangle({
          x: ax,
          y: ayBottom,
          width: aw,
          height: ah,
          color: hexToPdfRgb(ann.fillColor || '#FFFFFF'),
          opacity,
        });
      } else if (ann.type === 'highlight') {
        outPage.drawRectangle({
          x: ax,
          y: ayBottom,
          width: aw,
          height: ah,
          color: hexToPdfRgb(ann.color || '#FDE047'),
          opacity: ann.opacity ?? 0.36,
        });
      } else if (ann.type === 'underline') {
        outPage.drawLine({
          start: { x: ax, y: ayBottom + 1.5 },
          end: { x: ax + aw, y: ayBottom + 1.5 },
          thickness: Math.max(1.5, ann.strokeWidth || 2),
          color: hexToPdfRgb(ann.color || '#DC2626'),
          opacity,
        });
      } else if (ann.type === 'strikethrough') {
        outPage.drawLine({
          start: { x: ax, y: ayBottom + ah / 2 },
          end: { x: ax + aw, y: ayBottom + ah / 2 },
          thickness: Math.max(1.5, ann.strokeWidth || 2),
          color: hexToPdfRgb(ann.color || '#DC2626'),
          opacity,
        });
      } else if (ann.type === 'rect') {
        outPage.drawRectangle({
          x: ax,
          y: ayBottom,
          width: aw,
          height: ah,
          borderColor: hexToPdfRgb(ann.strokeColor || '#861820'),
          borderWidth: ann.strokeWidth ?? 2,
          color: ann.fillColor && ann.fillColor !== 'transparent' ? hexToPdfRgb(ann.fillColor) : undefined,
          opacity: ann.fillColor && ann.fillColor !== 'transparent' ? (ann.fillOpacity ?? 0.2) : 1,
          borderOpacity: opacity,
        });
      } else if (ann.type === 'circle') {
        outPage.drawEllipse({
          x: ax + aw / 2,
          y: ayBottom + ah / 2,
          xScale: aw / 2,
          yScale: ah / 2,
          borderColor: hexToPdfRgb(ann.strokeColor || '#861820'),
          borderWidth: ann.strokeWidth ?? 2,
          color: ann.fillColor && ann.fillColor !== 'transparent' ? hexToPdfRgb(ann.fillColor) : undefined,
          opacity: ann.fillColor && ann.fillColor !== 'transparent' ? (ann.fillOpacity ?? 0.2) : 1,
          borderOpacity: opacity,
        });
      } else if (ann.type === 'line' || ann.type === 'arrow') {
        const sx = ((ann.x1Pct ?? ann.xPct) / 100) * vWidth;
        const sy = vHeight - ((ann.y1Pct ?? ann.yPct) / 100) * vHeight;
        const ex = ((ann.x2Pct ?? (ann.xPct + (ann.wPct || 15))) / 100) * vWidth;
        const ey = vHeight - ((ann.y2Pct ?? (ann.yPct + (ann.hPct || 0))) / 100) * vHeight;
        const strokeColor = hexToPdfRgb(ann.strokeColor || '#861820');
        const sw = ann.strokeWidth ?? 2.5;
        outPage.drawLine({
          start: { x: sx, y: sy },
          end: { x: ex, y: ey },
          thickness: sw,
          color: strokeColor,
          opacity,
        });
        if (ann.type === 'arrow') {
          const angle = Math.atan2(ey - sy, ex - sx);
          const headLen = Math.max(8, sw * 3.5);
          const a1 = angle + Math.PI * 0.82;
          const a2 = angle - Math.PI * 0.82;
          outPage.drawLine({
            start: { x: ex, y: ey },
            end: { x: ex + headLen * Math.cos(a1), y: ey + headLen * Math.sin(a1) },
            thickness: sw,
            color: strokeColor,
            opacity,
          });
          outPage.drawLine({
            start: { x: ex, y: ey },
            end: { x: ex + headLen * Math.cos(a2), y: ey + headLen * Math.sin(a2) },
            thickness: sw,
            color: strokeColor,
            opacity,
          });
        }
      } else if (ann.type === 'draw' && Array.isArray(ann.points) && ann.points.length >= 2) {
        const strokeColor = hexToPdfRgb(ann.strokeColor || '#861820');
        const sw = ann.strokeWidth ?? 2.5;
        for (let k = 1; k < ann.points.length; k++) {
          const p0 = ann.points[k - 1];
          const p1 = ann.points[k];
          outPage.drawLine({
            start: { x: (p0.xPct / 100) * vWidth, y: vHeight - (p0.yPct / 100) * vHeight },
            end: { x: (p1.xPct / 100) * vWidth, y: vHeight - (p1.yPct / 100) * vHeight },
            thickness: sw,
            color: strokeColor,
            opacity: ann.opacity ?? 1,
          });
        }
      } else if (ann.type === 'text' || ann.type === 'date') {
        if (!String(ann.text || '').trim()) continue;
        const font = await getFont(ann.fontFamily || 'Helvetica', Boolean(ann.bold), Boolean(ann.italic));
        const fSize = ann.fontSize || 14;
        const textColor = hexToPdfRgb(ann.color || '#111827');

        if (ann.bgColor && ann.bgColor !== 'transparent') {
          outPage.drawRectangle({
            x: ax,
            y: ayBottom,
            width: aw,
            height: ah,
            color: hexToPdfRgb(ann.bgColor),
            opacity: 0.92,
          });
        }

        const rawLines = String(ann.text || '').split('\n');
        const lineHeight = fSize * 1.28;
        let currentY = vHeight - ayTop - fSize - 2;

        for (const rawLine of rawLines) {
          // Word wrap inside box width
          const words = rawLine.split(' ');
          let lineAcc = '';
          const wrappedLines = [];
          for (const word of words) {
            const candidate = lineAcc ? `${lineAcc} ${word}` : word;
            let candWidth = 0;
            try { candWidth = font.widthOfTextAtSize(candidate, fSize); } catch { candWidth = candidate.length * fSize * 0.55; }
            if (candWidth > aw - 6 && lineAcc) {
              wrappedLines.push(lineAcc);
              lineAcc = word;
            } else {
              lineAcc = candidate;
            }
          }
          if (lineAcc || rawLine === '') wrappedLines.push(lineAcc);

          for (const line of wrappedLines) {
            let drawX = ax + 3;
            try {
              const lw = font.widthOfTextAtSize(line, fSize);
              if (ann.align === 'center') drawX = ax + Math.max(0, (aw - lw) / 2);
              else if (ann.align === 'right') drawX = ax + Math.max(0, aw - lw - 3);
            } catch {}
            outPage.drawText(line, {
              x: drawX,
              y: currentY,
              size: fSize,
              font,
              color: textColor,
              opacity,
            });
            currentY -= lineHeight;
          }
        }
      } else if (ann.type === 'stamp') {
        const strokeColor = hexToPdfRgb(ann.color || '#16A34A');
        if (ann.stampKind === 'check') {
          outPage.drawLine({
            start: { x: ax + aw * 0.15, y: ayBottom + ah * 0.48 },
            end: { x: ax + aw * 0.42, y: ayBottom + ah * 0.2 },
            thickness: Math.max(2, aw * 0.12),
            color: strokeColor,
          });
          outPage.drawLine({
            start: { x: ax + aw * 0.42, y: ayBottom + ah * 0.2 },
            end: { x: ax + aw * 0.85, y: ayBottom + ah * 0.8 },
            thickness: Math.max(2, aw * 0.12),
            color: strokeColor,
          });
        } else if (ann.stampKind === 'cross') {
          outPage.drawLine({
            start: { x: ax + aw * 0.2, y: ayBottom + ah * 0.2 },
            end: { x: ax + aw * 0.8, y: ayBottom + ah * 0.8 },
            thickness: Math.max(2, aw * 0.12),
            color: strokeColor,
          });
          outPage.drawLine({
            start: { x: ax + aw * 0.8, y: ayBottom + ah * 0.2 },
            end: { x: ax + aw * 0.2, y: ayBottom + ah * 0.8 },
            thickness: Math.max(2, aw * 0.12),
            color: strokeColor,
          });
        } else {
          outPage.drawEllipse({
            x: ax + aw / 2,
            y: ayBottom + ah / 2,
            xScale: aw * 0.35,
            yScale: ah * 0.35,
            color: strokeColor,
          });
        }
      } else if ((ann.type === 'image' || ann.type === 'signature') && ann.dataUrl) {
        try {
          const embedded = await dataUrlToEmbeddableImage(outDoc, ann.dataUrl);
          if (embedded) {
            outPage.drawImage(embedded, {
              x: ax,
              y: ayBottom,
              width: aw,
              height: ah,
              opacity,
            });
          }
        } catch (imgErr) {
          console.warn('[PdfEditorEngine] Image embed skipped:', imgErr);
        }
      } else if (ann.type === 'comment') {
        // Draw crisp sticky note marker & register PDF /Text annotation
        const markerSize = 18;
        const cx = ax;
        const cy = vHeight - ayTop - markerSize;
        outPage.drawRectangle({
          x: cx,
          y: cy,
          width: markerSize,
          height: markerSize,
          color: hexToPdfRgb(ann.color || '#FACC15'),
          borderColor: hexToPdfRgb('#854D0E'),
          borderWidth: 1,
          opacity: 0.95,
        });

        try {
          const annotDict = outDoc.context.obj({
            Type: PDFName.of('Annot'),
            Subtype: PDFName.of('Text'),
            Rect: [cx, cy, cx + markerSize, cy + markerSize],
            Contents: PDFString.of(String(ann.text || 'Comment')),
            T: PDFString.of(String(ann.author || 'ProfessorVirus User')),
            C: [0.98, 0.8, 0.08],
            Name: PDFName.of('Comment'),
            Open: false,
          });
          const annotRef = outDoc.context.register(annotDict);
          outPage.node.addAnnot(annotRef);
        } catch {
          // Safe fallback if annotation registry unavailable
        }
      }
    }

    // 3. Apply Page Numbers if configured
    if (pageNumbersConfig?.enabled) {
      const font = await getFont('Helvetica', false, false);
      const startNum = Number(pageNumbersConfig.startNumber) || 1;
      const numVal = startNum + pIdx;
      const fmt = pageNumbersConfig.format || 'Page {n} of {total}';
      const label = fmt
        .replace(/\{n\}/g, String(numVal))
        .replace(/\{total\}/g, String(totalOutPages));
      const fSize = Number(pageNumbersConfig.fontSize) || 10;
      const textWidth = font.widthOfTextAtSize(label, fSize);
      const pos = pageNumbersConfig.position || 'bottom-center';

      let nx = (vWidth - textWidth) / 2;
      let ny = 20;
      if (pos.includes('left')) nx = 28;
      if (pos.includes('right')) nx = Math.max(28, vWidth - textWidth - 28);
      if (pos.includes('top')) ny = Math.max(20, vHeight - 28);

      outPage.drawText(label, {
        x: nx,
        y: ny,
        size: fSize,
        font,
        color: hexToPdfRgb(pageNumbersConfig.color || '#475569'),
      });
    }

    // 4. Apply Watermark if configured
    if (watermarkConfig?.enabled && watermarkConfig?.text?.trim()) {
      const font = await getFont('Helvetica', true, false);
      const wText = watermarkConfig.text.trim();
      const fSize = Number(watermarkConfig.fontSize) || 44;
      const textWidth = font.widthOfTextAtSize(wText, fSize);
      const angle = Number(watermarkConfig.angle) ?? 45;
      outPage.drawText(wText, {
        x: Math.max(20, (vWidth - textWidth * Math.cos((angle * Math.PI) / 180)) / 2),
        y: Math.max(40, (vHeight - textWidth * Math.sin((angle * Math.PI) / 180)) / 2),
        size: fSize,
        font,
        color: hexToPdfRgb(watermarkConfig.color || '#861820'),
        opacity: Number(watermarkConfig.opacity) || 0.2,
        rotate: degrees(angle),
      });
    }

    outPage.pushOperators(popGraphicsState());
  }

  // 5. Optional AES-256 Encryption
  if (encryptionConfig?.enabled && encryptionConfig?.userPassword) {
    await outDoc.encrypt({
      userPassword: encryptionConfig.userPassword,
      ownerPassword: encryptionConfig.ownerPassword || encryptionConfig.userPassword,
      permissions: {
        printing: encryptionConfig.allowPrinting ? 'highResolution' : false,
        copying: Boolean(encryptionConfig.allowCopying),
        modifying: Boolean(encryptionConfig.allowModifying),
        annotating: Boolean(encryptionConfig.allowModifying),
        fillingForms: Boolean(encryptionConfig.allowModifying),
      },
    });
  }

  const savedBytes = await outDoc.save({ useObjectStreams: true });
  return {
    bytes: savedBytes,
    pageCount: totalOutPages,
  };
}

// ============================================================================
// PAGE MANAGEMENT & PDF UTILITIES (100% BROWSER-SIDE)
// ============================================================================

/**
 * Merge multiple PDF files or images into a single PDF
 */
export async function mergeMultipleFiles(fileItems) {
  if (!fileItems || fileItems.length === 0) {
    throw new Error('Select at least 1 PDF or image file to merge.');
  }
  const merged = await PDFDocument.create();

  for (const item of fileItems) {
    const u8 = item.bytes instanceof Uint8Array ? item.bytes : new Uint8Array(await item.arrayBuffer());
    const type = detectBufferType(u8);

    if (type === 'pdf') {
      const src = await PDFDocument.load(u8, { ignoreEncryption: true });
      const copied = await merged.copyPages(src, src.getPageIndices());
      copied.forEach((p) => merged.addPage(p));
    } else if (type === 'png' || type === 'jpeg' || type === 'webp') {
      const dataUrl = await new Promise((resolve) => {
        const blob = new Blob([u8], { type: `image/${type === 'jpeg' ? 'jpeg' : type}` });
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      const img = await dataUrlToEmbeddableImage(merged, dataUrl);
      if (img) {
        const page = merged.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
    } else {
      throw new Error(`Unsupported file "${item.name}". Only PDF, JPG, PNG, and WEBP are supported.`);
    }
  }

  const outBytes = await merged.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: merged.getPageCount() };
}

/**
 * Parse page range string like "1-3, 5, 7-9" into 0-based page index arrays
 */
export function parsePageRanges(rangeStr, totalPages) {
  const parts = String(rangeStr || '').split(',').map((s) => s.trim()).filter(Boolean);
  const groups = [];
  for (const part of parts) {
    if (part.includes('-')) {
      const [aRaw, bRaw] = part.split('-').map((n) => parseInt(n.trim(), 10));
      if (!isNaN(aRaw) && !isNaN(bRaw)) {
        const start = Math.max(1, Math.min(aRaw, bRaw));
        const end = Math.min(totalPages, Math.max(aRaw, bRaw));
        const arr = [];
        for (let p = start; p <= end; p++) arr.push(p - 1);
        if (arr.length > 0) groups.push({ label: `${start}-${end}`, indices: arr });
      }
    } else {
      const n = parseInt(part, 10);
      if (!isNaN(n) && n >= 1 && n <= totalPages) {
        groups.push({ label: `${n}`, indices: [n - 1] });
      }
    }
  }
  return groups;
}

/**
 * Split PDF by ranges, fixed chunks, or single pages
 */
export async function splitPdfDocument(bytes, { mode = 'range', rangeStr = '1-2', pagesPerSplit = 1 }) {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  let groups = [];

  if (mode === 'range') {
    groups = parsePageRanges(rangeStr, total);
    if (groups.length === 0) throw new Error('Enter a valid page range (e.g. 1-3, 5).');
  } else if (mode === 'fixed') {
    const step = Math.max(1, parseInt(pagesPerSplit, 10) || 1);
    for (let i = 0; i < total; i += step) {
      const arr = [];
      for (let j = i; j < Math.min(total, i + step); j++) arr.push(j);
      groups.push({ label: `${i + 1}-${arr[arr.length - 1] + 1}`, indices: arr });
    }
  } else {
    for (let i = 0; i < total; i++) {
      groups.push({ label: `${i + 1}`, indices: [i] });
    }
  }

  // If single merged output range selected, return pure PDF bytes directly
  if (mode === 'range' && groups.length === 1) {
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, groups[0].indices);
    copied.forEach((p) => out.addPage(p));
    return {
      isZip: false,
      bytes: await out.save({ useObjectStreams: true }),
      fileName: `split_pages_${groups[0].label}.pdf`,
    };
  }

  // Multiple outputs -> package cleanly in ZIP
  const zip = new JSZip();
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, g.indices);
    copied.forEach((p) => out.addPage(p));
    const b = await out.save({ useObjectStreams: true });
    zip.file(`part_${i + 1}_pages_${g.label}.pdf`, b);
  }
  const zipBlob = await zip.generateAsync({ type: 'uint8array' });
  return {
    isZip: true,
    bytes: zipBlob,
    fileName: 'professorvirus_split_pdfs.zip',
  };
}

/**
 * Compress PDF with selectable quality ('low' | 'medium' | 'high')
 * - 'low': Lossless stream optimization via pdf-lib
 * - 'medium'/'high': Re-compresses pages at controlled DPI & JPEG quality if it actually shrinks file size
 */
export async function compressPdfBytes(rawBytes, quality = 'medium', onProgress) {
  const origBytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  const originalSize = origBytes.byteLength;

  // Step 1: Try lossless structural optimization
  if (onProgress) onProgress(15, 'Optimizing PDF object streams...');
  const srcDoc = await PDFDocument.load(origBytes, { ignoreEncryption: true });
  srcDoc.setTitle('');
  srcDoc.setProducer('ProfessorVirus PDF Studio');
  const losslessBytes = await srcDoc.save({ useObjectStreams: true, addDefaultPage: false });

  if (quality === 'low') {
    const best = losslessBytes.byteLength < originalSize ? losslessBytes : origBytes;
    const savedPct = Math.max(0, ((originalSize - best.byteLength) / originalSize) * 100);
    return {
      bytes: best,
      originalSize,
      compressedSize: best.byteLength,
      savingsPercent: savedPct.toFixed(1),
      alreadyOptimal: best.byteLength >= originalSize,
    };
  }

  // Step 2: Controlled image-stream compression for medium/high settings
  initPdfJsWorker();
  const pdfjsDoc = await pdfjsLib.getDocument({ data: origBytes.slice() }).promise;
  const scale = quality === 'high' ? 1.15 : 1.5;
  const jpegQuality = quality === 'high' ? 0.56 : 0.76;

  const recompressedDoc = await PDFDocument.create();
  const numPages = pdfjsDoc.numPages;

  for (let i = 1; i <= numPages; i++) {
    if (onProgress) {
      onProgress(20 + Math.round((i / numPages) * 70), `Compressing page ${i} of ${numPages}...`);
    }
    const p = await pdfjsDoc.getPage(i);
    const origVp = p.getViewport({ scale: 1 });
    const renderVp = p.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderVp.width));
    canvas.height = Math.max(1, Math.floor(renderVp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await p.render({ canvasContext: ctx, viewport: renderVp }).promise;

    const jpgDataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
    const jpgEmbed = await dataUrlToEmbeddableImage(recompressedDoc, jpgDataUrl);
    const outPage = recompressedDoc.addPage([origVp.width, origVp.height]);
    outPage.drawImage(jpgEmbed, { x: 0, y: 0, width: origVp.width, height: origVp.height });
  }

  if (onProgress) onProgress(95, 'Finalizing compressed PDF...');
  const recompressedBytes = await recompressedDoc.save({ useObjectStreams: true });

  // Always pick the smallest valid output — never inflate user's PDF!
  let best = losslessBytes;
  if (recompressedBytes.byteLength < best.byteLength) best = recompressedBytes;
  if (origBytes.byteLength < best.byteLength) best = origBytes;

  const savedPct = Math.max(0, ((originalSize - best.byteLength) / originalSize) * 100);
  return {
    bytes: best,
    originalSize,
    compressedSize: best.byteLength,
    savingsPercent: savedPct.toFixed(1),
    alreadyOptimal: best.byteLength >= originalSize,
  };
}

/**
 * Convert PDF pages to JPG or PNG (single image or ZIP archive)
 */
export async function convertPdfToImages(rawBytes, { format = 'png', scale = 2, onProgress } = {}) {
  initPdfJsWorker();
  const u8 = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  const pdfjsDoc = await pdfjsLib.getDocument({ data: u8.slice() }).promise;
  const total = pdfjsDoc.numPages;
  const mime = format === 'jpg' || format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const ext = format === 'jpg' || format === 'jpeg' ? 'jpg' : 'png';

  const renderedImages = [];
  for (let i = 1; i <= total; i++) {
    if (onProgress) onProgress(Math.round((i / total) * 90), `Rendering page ${i} of ${total}...`);
    const p = await pdfjsDoc.getPage(i);
    const vp = p.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(vp.width));
    canvas.height = Math.max(1, Math.floor(vp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await p.render({ canvasContext: ctx, viewport: vp }).promise;

    const dataUrl = canvas.toDataURL(mime, 0.92);
    const base64 = dataUrl.split(',')[1];
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    renderedImages.push({ pageNum: i, bytes, dataUrl, fileName: `page_${i}.${ext}` });
  }

  if (renderedImages.length === 1) {
    return {
      isZip: false,
      bytes: renderedImages[0].bytes,
      mime,
      fileName: renderedImages[0].fileName,
      previews: renderedImages,
    };
  }

  const zip = new JSZip();
  renderedImages.forEach((img) => zip.file(img.fileName, img.bytes));
  const zipBytes = await zip.generateAsync({ type: 'uint8array' });
  return {
    isZip: true,
    bytes: zipBytes,
    mime: 'application/zip',
    fileName: `professorvirus_pdf_images_${ext}.zip`,
    previews: renderedImages,
  };
}

/**
 * Convert multiple JPG/PNG/WebP images into a clean PDF
 */
export async function convertImagesToPdf(files, { pageSize = 'a4', margin = 24 } = {}) {
  if (!files || files.length === 0) throw new Error('Select at least one JPG/PNG image.');
  const doc = await PDFDocument.create();

  for (const file of files) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const embedded = await dataUrlToEmbeddableImage(doc, dataUrl);
    if (!embedded) continue;

    if (pageSize === 'fit') {
      const page = doc.addPage([embedded.width, embedded.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
    } else {
      const [pw, ph] = pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
      const isLandscape = embedded.width > embedded.height;
      const pageW = isLandscape ? ph : pw;
      const pageH = isLandscape ? pw : ph;
      const page = doc.addPage([pageW, pageH]);

      const availW = Math.max(50, pageW - margin * 2);
      const availH = Math.max(50, pageH - margin * 2);
      const ratio = Math.min(availW / embedded.width, availH / embedded.height);
      const drawW = embedded.width * ratio;
      const drawH = embedded.height * ratio;
      page.drawImage(embedded, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
  }

  return await doc.save({ useObjectStreams: true });
}

/**
 * Extract structured text from PDF with automatic OCR fallback (Tesseract.js) for scanned pages
 */
export async function extractPdfTextWithOcr(rawBytes, { runOcrWhenEmpty = true, onProgress } = {}) {
  initPdfJsWorker();
  const u8 = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  const pdfjsDoc = await pdfjsLib.getDocument({ data: u8.slice() }).promise;
  const total = pdfjsDoc.numPages;

  let ocrWorker = null;
  const pagesText = [];
  let ocrUsedCount = 0;

  try {
    for (let i = 1; i <= total; i++) {
      if (onProgress) onProgress(Math.round((i / total) * 85), `Extracting page ${i} of ${total}...`);
      const p = await pdfjsDoc.getPage(i);
      const vp = p.getViewport({ scale: 1 });
      const tc = await p.getTextContent();

      // Group items by Y baseline for clean line reconstruction
      const linesMap = new Map();
      for (const item of tc.items || []) {
        if (!item.str) continue;
        const yBucket = Math.round((vp.height - item.transform[5]) / 4) * 4;
        if (!linesMap.has(yBucket)) linesMap.set(yBucket, []);
        linesMap.get(yBucket).push({
          x: item.transform[4],
          str: item.str,
          height: Math.abs(item.transform[3]) || item.height || 11,
          fontName: item.fontName || '',
        });
      }

      const sortedY = [...linesMap.keys()].sort((a, b) => a - b);
      const structuredLines = [];
      for (const y of sortedY) {
        const lineItems = linesMap.get(y).sort((a, b) => a.x - b.x);
        const text = lineItems.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
        if (text) {
          const avgH = lineItems.reduce((acc, it) => acc + it.height, 0) / lineItems.length;
          const hasBold = lineItems.some((it) => String(it.fontName).toLowerCase().includes('bold'));
          structuredLines.push({ text, fontSize: avgH, isBold: hasBold, y });
        }
      }

      let pagePlain = structuredLines.map((l) => l.text).join('\n');

      // Run Tesseract OCR if page appears scanned (no selectable text)
      if (!pagePlain.trim() && runOcrWhenEmpty) {
        if (onProgress) onProgress(Math.round((i / total) * 85), `Running OCR on scanned page ${i}...`);
        if (!ocrWorker) {
          const { createWorker } = await import('tesseract.js');
          ocrWorker = await createWorker('eng');
        }
        const renderVp = p.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(renderVp.width);
        canvas.height = Math.floor(renderVp.height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await p.render({ canvasContext: ctx, viewport: renderVp }).promise;
        const { data } = await ocrWorker.recognize(canvas);
        pagePlain = (data?.text || '').trim();
        ocrUsedCount++;
        pagePlain.split(/\r?\n/).forEach((line) => {
          if (line.trim()) structuredLines.push({ text: line.trim(), fontSize: 11, isBold: false, y: 0 });
        });
      }

      pagesText.push({
        pageNumber: i,
        text: pagePlain,
        lines: structuredLines,
      });
    }
  } finally {
    if (ocrWorker) {
      try { await ocrWorker.terminate(); } catch {}
    }
  }

  return {
    fullText: pagesText.map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`).join('\n\n'),
    pagesText,
    ocrUsedCount,
  };
}

/**
 * Convert PDF to Word (.docx) with heading, bullet, and paragraph formatting preservation
 */
export async function convertPdfToWordDocx(rawBytes, { title = 'Converted Document', useOcr = true, onProgress } = {}) {
  const { pagesText, ocrUsedCount } = await extractPdfTextWithOcr(rawBytes, {
    runOcrWhenEmpty: useOcr,
    onProgress,
  });

  // Compute median font size across document to detect headings accurately
  const allFontSizes = [];
  pagesText.forEach((p) => p.lines.forEach((l) => allFontSizes.push(l.fontSize)));
  allFontSizes.sort((a, b) => a - b);
  const medianSize = allFontSizes.length > 0 ? allFontSizes[Math.floor(allFontSizes.length / 2)] : 11;

  const children = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({ text: '' }),
  ];

  pagesText.forEach((pg, pageIdx) => {
    if (pageIdx > 0) {
      children.push(new Paragraph({ text: '', pageBreakBefore: true }));
    }
    for (const line of pg.lines) {
      const txt = line.text.trim();
      if (!txt) continue;

      const isHeading = line.fontSize >= medianSize * 1.25 || (line.isBold && txt.length < 75);
      const isBullet = /^[•\-\*▪◦]\s+/.test(txt);

      if (isHeading) {
        children.push(
          new Paragraph({
            text: txt,
            heading: line.fontSize >= medianSize * 1.5 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
            spacing: { before: 180, after: 80 },
          })
        );
      } else if (isBullet) {
        children.push(
          new Paragraph({
            text: txt.replace(/^[•\-\*▪◦]\s+/, ''),
            bullet: { level: 0 },
            spacing: { after: 60 },
          })
        );
      } else {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: txt,
                bold: line.isBold,
                size: Math.max(18, Math.min(36, Math.round(line.fontSize * 2))),
              }),
            ],
            spacing: { after: 90 },
          })
        );
      }
    }
  });

  if (onProgress) onProgress(95, 'Packaging Word (.docx) document...');
  const doc = new Document({ sections: [{ properties: {}, children }] });
  const blob = await Packer.toBlob(doc);
  const arrayBuf = await blob.arrayBuffer();
  return {
    bytes: new Uint8Array(arrayBuf),
    ocrUsedCount,
  };
}

/**
 * Password-protect PDF using AES-256 encryption in browser
 */
export async function protectPdfWithPassword(rawBytes, { userPassword, ownerPassword, allowPrinting = true, allowCopying = false, allowModifying = false }) {
  if (!userPassword || !userPassword.trim()) {
    throw new Error('Please enter a password to protect the PDF.');
  }
  const u8 = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  const doc = await PDFDocument.load(u8, { ignoreEncryption: true });
  await doc.encrypt({
    userPassword: userPassword.trim(),
    ownerPassword: (ownerPassword || userPassword).trim(),
    permissions: {
      printing: allowPrinting ? 'highResolution' : false,
      copying: Boolean(allowCopying),
      modifying: Boolean(allowModifying),
      annotating: Boolean(allowModifying),
      fillingForms: Boolean(allowModifying),
    },
  });
  return await doc.save({ useObjectStreams: true });
}

/**
 * Unlock an encrypted PDF ONLY when the user confirms authorization and provides the valid password
 */
export async function unlockPdfWithPassword(rawBytes, password, authorizedConfirmed) {
  if (!authorizedConfirmed) {
    throw new Error('You must confirm you are authorized to unlock this document.');
  }
  if (!password) {
    throw new Error('Please enter the document password.');
  }
  const u8 = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  try {
    const doc = await PDFDocument.load(u8, { password });
    return await doc.save({ useObjectStreams: true });
  } catch (err) {
    throw new Error('Incorrect password or unsupported encryption algorithm. Unable to unlock.');
  }
}

/**
 * Trigger clean browser file download
 */
export function triggerFileDownload(bytes, filename, mimeType = 'application/pdf') {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
