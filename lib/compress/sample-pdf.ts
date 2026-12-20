'use client';

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * Synthesizes a realistic 2-page architectural report PDF directly in browser memory
 * containing crisp vector typography plus high-resolution photographic raster plates
 * so users can immediately test vector-preserving compression and the Before/After Loupe.
 */
export async function generateSamplePdf(): Promise<File> {
  const doc = await PDFDocument.create();
  doc.setTitle('Swiss Print Specimen — Annual Press Report 2026');
  doc.setAuthor('Platen Studio Pressroom');
  doc.setSubject('High-resolution raster plates combined with vector typography');
  doc.setKeywords(['typography', 'compression', 'vector', 'specimen', 'archival']);
  doc.setCreator('Platen Sample Generator');

  const helvetica = await doc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const courier = await doc.embedFont(StandardFonts.Courier);

  // Render a rich high-res architectural artwork plate onto canvas (high JPEG byte weight)
  const renderPlate = (variant: 0 | 1): Promise<Uint8Array> =>
    new Promise((resolve, reject) => {
      const w = 1600;
      const h = 1000;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        canvas.width = 0;
        canvas.height = 0;
        reject(new Error('Could not initialize 2D canvas context.'));
        return;
      }

      // Base studio lighting gradient
      const bg = ctx.createLinearGradient(0, 0, w, h);
      if (variant === 0) {
        bg.addColorStop(0, '#141416');
        bg.addColorStop(0.55, '#2A2724');
        bg.addColorStop(1, '#5A534A');
      } else {
        bg.addColorStop(0, '#EAE6DF');
        bg.addColorStop(0.6, '#D0C9BE');
        bg.addColorStop(1, '#9E968A');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle photographic film grain (creates authentic raster compression delta)
      const img = ctx.getImageData(0, 0, w, h);
      const data = img.data;
      let seed = variant === 0 ? 42 : 137;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < data.length; i += 4) {
        const grain = (rand() - 0.5) * 26;
        data[i] = Math.min(255, Math.max(0, data[i] + grain));
        data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain));
        data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain));
      }
      ctx.putImageData(img, 0, 0);

      // Swiss geometric architectural composition
      ctx.save();
      if (variant === 0) {
        ctx.fillStyle = '#F4F4F0';
        ctx.fillRect(140, 140, 620, 720);
        ctx.fillStyle = '#FF4A1C';
        ctx.beginPath();
        ctx.arc(980, 500, 290, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(244,244,240,0.4)';
        ctx.lineWidth = 3;
        for (let x = 840; x <= 1460; x += 62) {
          ctx.beginPath();
          ctx.moveTo(x, 140);
          ctx.lineTo(x, 860);
          ctx.stroke();
        }
        ctx.fillStyle = '#141413';
        ctx.font = 'bold 54px Helvetica, Arial, sans-serif';
        ctx.fillText('PLATEN', 190, 250);
        ctx.font = '24px monospace';
        ctx.fillStyle = '#63615B';
        ctx.fillText('PLATE I  /  1600 x 1000 PX', 190, 810);
      } else {
        ctx.fillStyle = '#141413';
        ctx.fillRect(140, 150, 1320, 8);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i === 2 ? '#E53E12' : `rgba(20,20,19,${0.18 + i * 0.14})`;
          ctx.fillRect(140 + i * 222, 240, 198, 560);
        }
        ctx.fillStyle = '#FAF9F6';
        ctx.font = '28px monospace';
        ctx.fillText('DENSITY STUDY  01—06', 180, 750);
      }
      ctx.restore();

      canvas.toBlob(
        async (blob) => {
          canvas.width = 0;
          canvas.height = 0;
          if (!blob) {
            reject(new Error('Could not encode sample plate image.'));
            return;
          }
          try {
            const buf = await blob.arrayBuffer();
            resolve(new Uint8Array(buf));
          } catch (err) {
            reject(err);
          }
        },
        'image/jpeg',
        0.96
      );
    });

  const [plate1Bytes, plate2Bytes] = await Promise.all([renderPlate(0), renderPlate(1)]);
  const plate1 = await doc.embedJpg(plate1Bytes);
  const plate2 = await doc.embedJpg(plate2Bytes);

  // Page 1 (A4: 595 x 842 pt)
  const p1 = doc.addPage([595, 842]);
  p1.drawText('ANNUAL PRESS SPECIMEN', {
    x: 48,
    y: 774,
    size: 9,
    font: courier,
    color: rgb(0.42, 0.41, 0.39),
  });
  p1.drawText('Typography & Raster Compression', {
    x: 48,
    y: 734,
    size: 26,
    font: helveticaBold,
    color: rgb(0.08, 0.08, 0.08),
  });
  p1.drawLine({
    start: { x: 48, y: 718 },
    end: { x: 547, y: 718 },
    thickness: 1,
    color: rgb(0.1, 0.1, 0.1),
  });

  p1.drawImage(plate1, {
    x: 48,
    y: 392,
    width: 499,
    height: 312,
  });

  p1.drawText('PLATE 1 — High-resolution photographic grain paired with solid geometric fills.', {
    x: 48,
    y: 374,
    size: 8.5,
    font: courier,
    color: rgb(0.42, 0.41, 0.39),
  });

  const bodyLines = [
    'This specimen combines a 1600x1000 photographic raster plate with crisp vector text.',
    'When compressed with Preserve vector text enabled, only the embedded image stream',
    'is downsampled and re-encoded. Every character below remains 100% selectable, sharp,',
    'and searchable at any zoom factor.',
    '',
    'Try dragging the vermilion split loupe across the headline or the grain field above',
    'to verify typography fidelity against image size savings.',
  ];
  let cursorY = 330;
  for (const line of bodyLines) {
    p1.drawText(line, {
      x: 48,
      y: cursorY,
      size: 11,
      font: helvetica,
      color: rgb(0.15, 0.15, 0.14),
    });
    cursorY -= 19;
  }

  p1.drawText('platen-specimen.pdf  ·  1 / 2', {
    x: 48,
    y: 44,
    size: 8.5,
    font: courier,
    color: rgb(0.45, 0.44, 0.42),
  });

  // Page 2
  const p2 = doc.addPage([595, 842]);
  p2.drawText('SECTION 02', {
    x: 48,
    y: 774,
    size: 9,
    font: courier,
    color: rgb(0.42, 0.41, 0.39),
  });
  p2.drawText('Tonal Density & Monochrome Check', {
    x: 48,
    y: 734,
    size: 22,
    font: helveticaBold,
    color: rgb(0.08, 0.08, 0.08),
  });
  p2.drawImage(plate2, {
    x: 48,
    y: 400,
    width: 499,
    height: 312,
  });
  p2.drawText('PLATE 2 — Six-step tonal density scale with vermilion registration band.', {
    x: 48,
    y: 382,
    size: 8.5,
    font: courier,
    color: rgb(0.42, 0.41, 0.39),
  });
  p2.drawText(
    'Switching compression profiles re-runs optimization locally in browser memory.',
    {
      x: 48,
      y: 338,
      size: 11,
      font: helvetica,
      color: rgb(0.15, 0.15, 0.14),
    }
  );
  p2.drawText('platen-specimen.pdf  ·  2 / 2', {
    x: 48,
    y: 44,
    size: 8.5,
    font: courier,
    color: rgb(0.45, 0.44, 0.42),
  });

  const bytes = await doc.save();
  return new File([new Uint8Array(bytes)], 'platen-specimen.pdf', {
    type: 'application/pdf',
  });
}
