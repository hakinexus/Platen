'use client';

import { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFStream } from 'pdf-lib';
import {
  resolveOptimalOutput,
  type CompressionSettings,
} from './guard';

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

    // Estimate downscale factor from target DPI relative to typical 240-300 DPI print images
    const dpiScale = Math.min(1, settings.targetDpi / 220);
    // Keep very small icons/logos untouched in dimensions
    const shouldDownscale = width > 320 || height > 320;
    const scale = shouldDownscale ? Math.max(0.22, dpiScale) : 1;

    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return null;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    if (settings.grayscale) {
      ctx.filter = 'grayscale(100%)';
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    // Ensure grayscale works even if browser ignores ctx.filter
    if (settings.grayscale) {
      const imgData = ctx.getImageData(0, 0, targetW, targetH);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        data[i] = lum;
        data[i + 1] = lum;
        data[i + 2] = lum;
      }
      ctx.putImageData(imgData, 0, 0);
    }

    const outBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', Math.min(0.95, Math.max(0.32, settings.imageQuality)));
    });
    if (!outBlob) return null;

    const buffer = await outBlob.arrayBuffer();
    const outBytes = new Uint8Array(buffer);
    if (outBytes.byteLength >= rawBytes.byteLength) {
      return null;
    }

    return { bytes: outBytes, width: targetW, height: targetH };
  } catch {
    return null;
  }
}

async function recompressUncompressedFlateImage(
  pdfDoc: PDFDocument,
  stream: PDFRawStream,
  width: number,
  height: number,
  settings: CompressionSettings
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  try {
    const colorSpace = stream.dict.get(PDFName.of('ColorSpace'))?.toString() || '';
    const bitsPerComponent = stream.dict.get(PDFName.of('BitsPerComponent'));
    const bpc = bitsPerComponent instanceof PDFNumber ? bitsPerComponent.asNumber() : 8;
    if (bpc !== 8) return null;
    if (!colorSpace.includes('RGB')) return null;

    // Decompress FlateDecode using browser DecompressionStream if available
    if (typeof DecompressionStream === 'undefined') return null;
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    await writer.write(new Uint8Array(stream.contents));
    await writer.close();
    const decompressed = new Uint8Array(await new Response(ds.readable).arrayBuffer());

    const expectedLen = width * height * 3;
    if (decompressed.byteLength < expectedLen) return null;

    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let p = 0, s = 0; p < width * height; p++, s += 3) {
      let r = decompressed[s];
      let g = decompressed[s + 1];
      let b = decompressed[s + 2];
      if (settings.grayscale) {
        const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        r = lum;
        g = lum;
        b = lum;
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

    const dpiScale = Math.min(1, settings.targetDpi / 220);
    const scale = width > 320 || height > 320 ? Math.max(0.22, dpiScale) : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const dstCanvas = document.createElement('canvas');
    dstCanvas.width = targetW;
    dstCanvas.height = targetH;
    const dCtx = dstCanvas.getContext('2d');
    if (!dCtx) return null;
    dCtx.imageSmoothingEnabled = true;
    dCtx.imageSmoothingQuality = 'high';
    dCtx.drawImage(srcCanvas, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob | null>((resolve) => {
      dstCanvas.toBlob(resolve, 'image/jpeg', Math.min(0.95, Math.max(0.32, settings.imageQuality)));
    });
    if (!outBlob) return null;
    const outBytes = new Uint8Array(await outBlob.arrayBuffer());
    if (outBytes.byteLength >= stream.contents.byteLength) return null;

    // Ensure ref is safe
    void pdfDoc;
    return { bytes: outBytes, width: targetW, height: targetH };
  } catch {
    return null;
  }
}

async function compressPdfRasterFallback(
  originalBytes: Uint8Array,
  settings: CompressionSettings,
  onProgress?: (pct: number) => void
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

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
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let p = 0; p < d.length; p += 4) {
          const lum = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
          d[p] = lum;
          d[p + 1] = lum;
          d[p + 2] = lum;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      const jpgBlob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', Math.min(0.95, Math.max(0.32, settings.imageQuality)));
      });
      if (jpgBlob) {
        const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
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

  await srcDoc.destroy();
  const saved = await outDoc.save({ useObjectStreams: true });
  return { bytes: saved, pageCount };
}

export async function compressPdfFile(
  originalBytes: Uint8Array,
  settings: CompressionSettings,
  onProgress?: (pct: number) => void
): Promise<CompressionResult> {
  onProgress?.(8);

  // Explicit opt-out of vector preservation (e.g. scanned PDFs): rasterize pages cleanly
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

  // Vector-preserving compression: strip metadata + downsample embedded images in-place + object streams
  const pdfDoc = await PDFDocument.load(originalBytes, {
    ignoreEncryption: true,
    updateMetadata: false,
  });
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
      // Skip soft masks or alpha stencils to keep transparency crisp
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
          replacement = await recompressUncompressedFlateImage(
            pdfDoc,
            stream,
            width,
            height,
            settings
          );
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
