'use client';

import { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFStream } from 'pdf-lib';
import {
  resolveOptimalOutput,
  type CompressionSettings,
} from './guard';
import { loadPdfJs } from './pdfjs-loader';

export interface CompressionResult {
  bytes: Uint8Array;
  originalSize: number;
  finalSize: number;
  savedBytes: number;
  savedPercent: number;
  isAlreadyOptimal: boolean;
  pageCount: number;
  imagesOptimized: number;
  usedVectorPreservation: boolean;
}

function getFilterNames(dict: PDFRawStream['dict']): string[] {
  const filter = dict.get(PDFName.of('Filter'));
  if (!filter) return [];
  const str = filter.toString();
  return str
    .replace(/[\[\]]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function hasUnsafePredictor(dict: PDFRawStream['dict']): boolean {
  const decodeParms = dict.get(PDFName.of('DecodeParms'));
  if (!decodeParms) return false;
  const text = decodeParms.toString();
  const match = text.match(/\/Predictor\s+(\d+)/);
  if (!match) return false;
  const predictor = Number(match[1]);
  // Predictor 1 means no prediction (safe); >= 2 uses TIFF/PNG row filters
  return Number.isFinite(predictor) && predictor > 1;
}

function computeTargetDimensions(
  width: number,
  height: number,
  targetDpi: number
): { width: number; height: number } {
  const dpiScale = Math.min(1, targetDpi / 220);
  const isSmallIcon = width <= 280 && height <= 280;
  let scale = isSmallIcon ? 1 : Math.max(0.22, dpiScale);

  // Guard extreme camera/scan dimensions at lower DPI targets
  const maxLongEdge =
    targetDpi <= 90 ? 1100 : targetDpi <= 160 ? 1850 : 2800;
  const longEdge = Math.max(width, height) * scale;
  if (!isSmallIcon && longEdge > maxLongEdge) {
    scale = maxLongEdge / Math.max(width, height);
  }

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function applyGrayscalePixels(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = lum;
    d[i + 1] = lum;
    d[i + 2] = lum;
  }
  ctx.putImageData(imgData, 0, 0);
}

async function encodeCanvasJpeg(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Uint8Array | null> {
  const safeQuality = Math.min(0.95, Math.max(0.32, quality));
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', safeQuality);
  });
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
}

async function recompressJpegBytes(
  rawBytes: Uint8Array,
  width: number,
  height: number,
  settings: CompressionSettings
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  if (typeof window === 'undefined' || typeof createImageBitmap === 'undefined') {
    return null;
  }

  try {
    const blob = new Blob([new Uint8Array(rawBytes)], { type: 'image/jpeg' });
    const bitmap = await createImageBitmap(blob);

    const target = computeTargetDimensions(
      bitmap.width || width,
      bitmap.height || height,
      settings.targetDpi
    );

    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return null;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, target.width, target.height);
    bitmap.close();

    if (settings.grayscale) {
      applyGrayscalePixels(ctx, target.width, target.height);
    }

    const outBytes = await encodeCanvasJpeg(canvas, settings.imageQuality);
    if (!outBytes || outBytes.byteLength >= rawBytes.byteLength) {
      return null;
    }

    return { bytes: outBytes, width: target.width, height: target.height };
  } catch {
    return null;
  }
}

async function recompressFlateImage(
  stream: PDFRawStream,
  width: number,
  height: number,
  settings: CompressionSettings
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  try {
    // Skip streams with PNG/TIFF row predictors to prevent garbled pixel data
    if (hasUnsafePredictor(stream.dict)) return null;

    const colorSpace = stream.dict.get(PDFName.of('ColorSpace'))?.toString() || '';
    const bitsPerComponent = stream.dict.get(PDFName.of('BitsPerComponent'));
    const bpc = bitsPerComponent instanceof PDFNumber ? bitsPerComponent.asNumber() : 8;
    if (bpc !== 8) return null;

    const isRgb = colorSpace.includes('DeviceRGB');
    const isGray = colorSpace.includes('DeviceGray');
    if (!isRgb && !isGray) return null;

    if (typeof DecompressionStream === 'undefined') return null;
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    await writer.write(new Uint8Array(stream.contents));
    await writer.close();
    const decompressed = new Uint8Array(await new Response(ds.readable).arrayBuffer());

    const channels = isRgb ? 3 : 1;
    const expectedLen = width * height * channels;
    if (decompressed.byteLength < expectedLen) return null;

    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let p = 0, s = 0; p < width * height; p++, s += channels) {
      let r: number;
      let g: number;
      let b: number;
      if (isRgb) {
        r = decompressed[s];
        g = decompressed[s + 1];
        b = decompressed[s + 2];
        if (settings.grayscale) {
          const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
          r = lum;
          g = lum;
          b = lum;
        }
      } else {
        r = g = b = decompressed[s];
      }
      const o = p * 4;
      rgba[o] = r;
      rgba[o + 1] = g;
      rgba[o + 2] = b;
      rgba[o + 3] = 255;
    }

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = width;
    srcCanvas.height = height;
    const sCtx = srcCanvas.getContext('2d');
    if (!sCtx) return null;
    sCtx.putImageData(new ImageData(rgba, width, height), 0, 0);

    const target = computeTargetDimensions(width, height, settings.targetDpi);
    const dstCanvas = document.createElement('canvas');
    dstCanvas.width = target.width;
    dstCanvas.height = target.height;
    const dCtx = dstCanvas.getContext('2d');
    if (!dCtx) return null;
    dCtx.imageSmoothingEnabled = true;
    dCtx.imageSmoothingQuality = 'high';
    dCtx.drawImage(srcCanvas, 0, 0, target.width, target.height);

    const outBytes = await encodeCanvasJpeg(dstCanvas, settings.imageQuality);
    if (!outBytes || outBytes.byteLength >= stream.contents.byteLength) return null;

    return { bytes: outBytes, width: target.width, height: target.height };
  } catch {
    return null;
  }
}

async function compressPdfRasterFallback(
  originalBytes: Uint8Array,
  settings: CompressionSettings,
  onProgress?: (pct: number) => void
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(originalBytes) });
  const srcDoc = await loadingTask.promise;
  const pageCount = srcDoc.numPages;

  const outDoc = await PDFDocument.create();
  if (settings.stripMetadata) {
    outDoc.setTitle('');
    outDoc.setAuthor('');
    outDoc.setSubject('');
    outDoc.setKeywords([]);
    outDoc.setProducer('');
    outDoc.setCreator('');
  }

  const scale = Math.max(0.75, Math.min(3, settings.targetDpi / 72));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  try {
    for (let i = 1; i <= pageCount; i++) {
      const page = await srcDoc.getPage(i);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale });

      canvas.width = Math.max(1, Math.round(renderViewport.width));
      canvas.height = Math.max(1, Math.round(renderViewport.height));

      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;

        if (settings.grayscale) {
          applyGrayscalePixels(ctx, canvas.width, canvas.height);
        }

        const jpgBytes = await encodeCanvasJpeg(canvas, settings.imageQuality);
        if (jpgBytes) {
          const embedded = await outDoc.embedJpg(jpgBytes);
          const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
          outPage.drawImage(embedded, {
            x: 0,
            y: 0,
            width: baseViewport.width,
            height: baseViewport.height,
          });
        }
      }

      onProgress?.(Math.round((i / pageCount) * 85) + 10);
    }
  } finally {
    await srcDoc.destroy();
  }

  const saved = await outDoc.save({ useObjectStreams: true });
  return { bytes: saved, pageCount };
}

export async function compressPdfFile(
  originalBytes: Uint8Array,
  settings: CompressionSettings,
  onProgress?: (pct: number) => void
): Promise<CompressionResult> {
  onProgress?.(8);

  if (!settings.preserveVectorText && settings.profile !== 'lossless') {
    const { bytes, pageCount } = await compressPdfRasterFallback(
      originalBytes,
      settings,
      onProgress
    );
    const guard = resolveOptimalOutput(originalBytes, bytes);
    onProgress?.(100);
    return {
      bytes: guard.bytes,
      originalSize: originalBytes.byteLength,
      finalSize: guard.finalSize,
      savedBytes: guard.savedBytes,
      savedPercent: guard.savedPercent,
      isAlreadyOptimal: guard.isAlreadyOptimal,
      pageCount,
      imagesOptimized: pageCount,
      usedVectorPreservation: false,
    };
  }

  let pdfDoc: PDFDocument;
  try {
    pdfDoc = await PDFDocument.load(originalBytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
  } catch {
    throw new Error('This file is password-protected or not a valid PDF.');
  }

  const pageCount = pdfDoc.getPageCount();
  onProgress?.(22);

  if (settings.stripMetadata) {
    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setProducer('');
    pdfDoc.setCreator('');
    pdfDoc.catalog.delete(PDFName.of('Metadata'));
  }

  let imagesOptimized = 0;

  if (settings.profile !== 'lossless') {
    const objects = pdfDoc.context.enumerateIndirectObjects();
    const imageStreams: Array<{ ref: (typeof objects)[number][0]; stream: PDFRawStream }> = [];

    for (const [ref, obj] of objects) {
      if (!(obj instanceof PDFRawStream)) continue;
      const subtype = obj.dict.get(PDFName.of('Subtype'));
      if (subtype?.toString() !== '/Image') continue;
      const isMask = obj.dict.get(PDFName.of('ImageMask'));
      if (isMask?.toString() === 'true') continue;
      const hasSmask = obj.dict.get(PDFName.of('SMask'));
      if (hasSmask) continue;
      imageStreams.push({ ref, stream: obj });
    }

    for (let i = 0; i < imageStreams.length; i++) {
      const { ref, stream } = imageStreams[i];
      const filters = getFilterNames(stream.dict);
      const wObj = stream.dict.get(PDFName.of('Width'));
      const hObj = stream.dict.get(PDFName.of('Height'));
      const width = wObj instanceof PDFNumber ? wObj.asNumber() : 0;
      const height = hObj instanceof PDFNumber ? hObj.asNumber() : 0;

      if (width > 24 && height > 24) {
        let replacement: { bytes: Uint8Array; width: number; height: number } | null = null;

        if (filters.length === 1 && filters[0] === '/DCTDecode') {
          replacement = await recompressJpegBytes(stream.contents, width, height, settings);
        } else if (filters.length === 1 && filters[0] === '/FlateDecode') {
          replacement = await recompressFlateImage(stream, width, height, settings);
        }

        if (replacement) {
          const newDict = stream.dict.clone(pdfDoc.context);
          newDict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
          newDict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
          newDict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
          newDict.set(PDFName.of('Width'), PDFNumber.of(replacement.width));
          newDict.set(PDFName.of('Height'), PDFNumber.of(replacement.height));
          newDict.set(PDFName.of('Length'), PDFNumber.of(replacement.bytes.byteLength));
          newDict.delete(PDFName.of('DecodeParms'));

          const newStream = PDFRawStream.of(newDict, replacement.bytes);
          pdfDoc.context.assign(ref, newStream as PDFStream);
          imagesOptimized += 1;
        }
      }

      onProgress?.(25 + Math.round(((i + 1) / Math.max(1, imageStreams.length)) * 60));
    }
  } else {
    onProgress?.(70);
  }

  const candidateBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress?.(94);

  const guard = resolveOptimalOutput(originalBytes, candidateBytes);
  onProgress?.(100);

  return {
    bytes: guard.bytes,
    originalSize: originalBytes.byteLength,
    finalSize: guard.finalSize,
    savedBytes: guard.savedBytes,
    savedPercent: guard.savedPercent,
    isAlreadyOptimal: guard.isAlreadyOptimal,
    pageCount,
    imagesOptimized,
    usedVectorPreservation: true,
  };
}
