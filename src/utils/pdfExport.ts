import { jsPDF } from 'jspdf';
import { AlbumConfig, AlbumFont, AlbumPhoto, AlbumTheme } from '../types/album';

interface ThemePalette {
  paperBg: string;
  matBg: string;
  border: string;
  divider: string;
  primaryText: string;
  secondaryText: string;
  mutedText: string;
  accentRule: string;
}

const THEME_PALETTES: Record<AlbumTheme, ThemePalette> = {
  white: {
    paperBg: '#FFFFFF',
    matBg: '#F7F7F5',
    border: '#E4E4E1',
    divider: '#ECECE8',
    primaryText: '#18181B',
    secondaryText: '#4A4A46',
    mutedText: '#71716B',
    accentRule: '#18181B',
  },
  beige: {
    paperBg: '#F5EFE4',
    matBg: '#ECE4D5',
    border: '#DFD5C3',
    divider: '#E2D8C7',
    primaryText: '#2B2118',
    secondaryText: '#544638',
    mutedText: '#6E5F4F',
    accentRule: '#2B2118',
  },
  navy: {
    paperBg: '#132033',
    matBg: '#0E1827',
    border: '#243650',
    divider: '#293D5A',
    primaryText: '#F4F6FA',
    secondaryText: '#CBD5E1',
    mutedText: '#94A3B8',
    accentRule: '#E2E8F0',
  },
};

interface FontConfig {
  family: string;
  titleWeight: string;
  bodyWeight: string;
  scale: number;
}

const FONT_CONFIGS: Record<AlbumFont, FontConfig> = {
  gothic: {
    family: '"Plus Jakarta Sans", "Noto Sans KR", sans-serif',
    titleWeight: '700',
    bodyWeight: '400',
    scale: 1,
  },
  serif: {
    family: '"Playfair Display", "Noto Serif KR", serif',
    titleWeight: '700',
    bodyWeight: '400',
    scale: 1,
  },
  handwriting: {
    family: '"Gaegu", "Noto Sans KR", cursive',
    titleWeight: '700',
    bodyWeight: '400',
    scale: 1.18,
  },
};

function getPalette(theme?: AlbumTheme): ThemePalette {
  return THEME_PALETTES[theme ?? 'white'] ?? THEME_PALETTES.white;
}

function getFontConfig(font?: AlbumFont): FontConfig {
  return FONT_CONFIGS[font ?? 'gothic'] ?? FONT_CONFIGS.gothic;
}

function makeFontStr(
  fontCfg: FontConfig,
  weight: string,
  basePx: number
): string {
  const scaledPx = Math.round(basePx * fontCfg.scale);
  return `${weight} ${scaledPx}px ${fontCfg.family}`;
}

async function ensureAlbumFontsLoaded(
  photos: AlbumPhoto[],
  config: AlbumConfig
): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;

  await document.fonts.ready;

  const sampleText = Array.from(
    new Set(
      [
        config.albumTitle,
        config.albumSubtitle,
        config.authorName,
        config.albumDate,
        config.closingTitle,
        config.closingMessage,
        '나의 포토 앨범 사진 제목 설명 마무리 총장',
        ...photos.flatMap((p) => [p.title, p.description]),
      ]
        .join('')
        .replace(/\s+/g, '')
    )
  ).join('');

  const fontCfg = getFontConfig(config.font);
  const targetFamilies =
    config.font === 'handwriting'
      ? ['"Gaegu"', '"Noto Sans KR"']
      : config.font === 'serif'
        ? ['"Playfair Display"', '"Noto Serif KR"']
        : ['"Plus Jakarta Sans"', '"Noto Sans KR"'];

  const loads: Promise<unknown>[] = [];
  for (const fam of targetFamilies) {
    loads.push(
      document.fonts.load(`400 32px ${fam}`, sampleText || '가나다').catch(() => undefined)
    );
    loads.push(
      document.fonts.load(`700 48px ${fam}`, sampleText || '가나다').catch(() => undefined)
    );
  }
  loads.push(
    document.fonts
      .load(`${fontCfg.titleWeight} 48px ${fontCfg.family}`, sampleText || '가나다')
      .catch(() => undefined)
  );
  await Promise.all(loads);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`이미지를 불러오지 못했습니다: ${src}`));
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  if (!text.trim()) return [];
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }

    let currentLine = '';
    const chars = Array.from(para);

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const testLine = currentLine + ch;
      if (ctx.measureText(testLine).width > maxWidth && currentLine.length > 0) {
        const lastSpace = currentLine.lastIndexOf(' ');
        if (lastSpace > currentLine.length * 0.6) {
          lines.push(currentLine.slice(0, lastSpace).trimEnd());
          currentLine = currentLine.slice(lastSpace + 1) + ch;
        } else {
          lines.push(currentLine.trimEnd());
          currentLine = ch === ' ' ? '' : ch;
        }
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine.length > 0) {
      lines.push(currentLine.trimEnd());
    }
  }

  if (lines.length <= maxLines) {
    return lines;
  }

  const trimmed = lines.slice(0, maxLines);
  const last = trimmed[maxLines - 1];
  let clipped = last;
  while (clipped.length > 0 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  trimmed[maxLines - 1] = `${clipped}…`;
  return trimmed;
}

function formatPageNumber(index: number, total: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(index + 1)} / ${pad(total)}`;
}

function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
): void {
  const imgRatio = (img.naturalWidth || img.width) / (img.naturalHeight || img.height);
  const boxRatio = boxW / boxH;

  let drawW = boxW;
  let drawH = boxH;
  if (imgRatio > boxRatio) {
    drawH = boxW / imgRatio;
  } else {
    drawW = boxH * imgRatio;
  }

  const drawX = boxX + (boxW - drawW) / 2;
  const drawY = boxY + (boxH - drawH) / 2;

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

async function renderCoverPageCanvas(
  firstPhoto: AlbumPhoto,
  totalPhotos: number,
  config: AlbumConfig,
  width: number,
  height: number,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg'
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const palette = getPalette(config.theme);
  const fontCfg = getFontConfig(config.font);

  ctx.fillStyle = palette.paperBg;
  ctx.fillRect(0, 0, width, height);

  const frameInset = Math.round(Math.min(width, height) * 0.045);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(frameInset, frameInset, width - frameInset * 2, height - frameInset * 2);

  const isLandscape = config.orientation === 'landscape';
  const paddingX = Math.round(width * 0.085);
  const paddingY = Math.round(height * 0.1);

  const img = await loadImage(firstPhoto.src).catch(() => null);
  const coverTitle = config.albumTitle.trim() || '나의 포토 앨범';
  const coverSubtitle = config.albumSubtitle.trim();
  const authorName = config.authorName.trim();
  const albumDate = config.albumDate.trim();

  if (isLandscape) {
    const leftWidth = Math.round(width * 0.46);
    const rightX = paddingX + leftWidth + Math.round(width * 0.05);
    const rightW = width - rightX - paddingX;
    const rightH = height - paddingY * 2;

    ctx.fillStyle = palette.mutedText;
    ctx.font = '500 26px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
    ctx.fillText(`PHOTO ALBUM · 총 ${totalPhotos}장`, paddingX, paddingY + 28);

    ctx.fillStyle = palette.primaryText;
    ctx.font = makeFontStr(fontCfg, fontCfg.titleWeight, 96);
    const titleLines = wrapTextLines(ctx, coverTitle, leftWidth, 3);
    let cursorY = Math.round(height * 0.34);
    for (const line of titleLines) {
      ctx.fillText(line, paddingX, cursorY);
      cursorY += 118;
    }

    if (coverSubtitle) {
      ctx.fillStyle = palette.secondaryText;
      ctx.font = makeFontStr(fontCfg, fontCfg.bodyWeight, 40);
      const subLines = wrapTextLines(ctx, coverSubtitle, leftWidth, 3);
      cursorY += 14;
      for (const line of subLines) {
        ctx.fillText(line, paddingX, cursorY);
        cursorY += 56;
      }
    }

    const metaY = height - paddingY - 12;
    ctx.strokeStyle = palette.accentRule;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(paddingX, metaY - 98);
    ctx.lineTo(paddingX + 96, metaY - 98);
    ctx.stroke();

    if (authorName) {
      ctx.fillStyle = palette.primaryText;
      ctx.font = makeFontStr(fontCfg, fontCfg.titleWeight, 40);
      ctx.fillText(authorName, paddingX, metaY - 38);
    }

    if (albumDate) {
      ctx.fillStyle = palette.secondaryText;
      ctx.font = makeFontStr(fontCfg, fontCfg.bodyWeight, 32);
      ctx.fillText(albumDate, paddingX, authorName ? metaY + 14 : metaY - 20);
    }

    ctx.fillStyle = palette.matBg;
    ctx.fillRect(rightX, paddingY, rightW, rightH);
    if (img) {
      drawContainedImage(ctx, img, rightX, paddingY, rightW, rightH);
    }
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(rightX, paddingY, rightW, rightH);
  } else {
    const contentW = width - paddingX * 2;
    const imageH = Math.round(height * 0.44);

    ctx.fillStyle = palette.mutedText;
    ctx.font = '500 24px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
    ctx.fillText(`PHOTO ALBUM · 총 ${totalPhotos}장`, paddingX, paddingY + 12);

    const imgY = paddingY + 52;
    ctx.fillStyle = palette.matBg;
    ctx.fillRect(paddingX, imgY, contentW, imageH);
    if (img) {
      drawContainedImage(ctx, img, paddingX, imgY, contentW, imageH);
    }
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(paddingX, imgY, contentW, imageH);

    let cursorY = imgY + imageH + 120;
    ctx.fillStyle = palette.primaryText;
    ctx.font = makeFontStr(fontCfg, fontCfg.titleWeight, 88);
    const titleLines = wrapTextLines(ctx, coverTitle, contentW, 3);
    for (const line of titleLines) {
      ctx.fillText(line, paddingX, cursorY);
      cursorY += 108;
    }

    if (coverSubtitle) {
      ctx.fillStyle = palette.secondaryText;
      ctx.font = makeFontStr(fontCfg, fontCfg.bodyWeight, 38);
      const subLines = wrapTextLines(ctx, coverSubtitle, contentW, 2);
      cursorY += 10;
      for (const line of subLines) {
        ctx.fillText(line, paddingX, cursorY);
        cursorY += 54;
      }
    }

    const metaY = height - paddingY - 10;
    ctx.strokeStyle = palette.accentRule;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(paddingX, metaY - 82);
    ctx.lineTo(paddingX + 96, metaY - 82);
    ctx.stroke();

    if (authorName) {
      ctx.fillStyle = palette.primaryText;
      ctx.font = makeFontStr(fontCfg, fontCfg.titleWeight, 38);
      ctx.fillText(authorName, paddingX, metaY - 28);
    }
    if (albumDate) {
      ctx.fillStyle = palette.secondaryText;
      ctx.font = makeFontStr(fontCfg, fontCfg.bodyWeight, 32);
      const dateWidth = ctx.measureText(albumDate).width;
      ctx.fillText(
        albumDate,
        authorName ? width - paddingX - dateWidth : paddingX,
        metaY - 28
      );
    }
  }

  return mimeType === 'image/png'
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', 0.93);
}

async function renderPhotoPageCanvas(
  photo: AlbumPhoto,
  index: number,
  total: number,
  config: AlbumConfig,
  width: number,
  height: number,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg'
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const palette = getPalette(config.theme);
  const fontCfg = getFontConfig(config.font);

  ctx.fillStyle = palette.paperBg;
  ctx.fillRect(0, 0, width, height);

  const isLandscape = config.orientation === 'landscape';
  const marginX = Math.round(width * 0.075);
  const marginTop = Math.round(height * 0.075);
  const marginBottom = Math.round(height * 0.07);
  const contentW = width - marginX * 2;

  const hasTitle = photo.title.trim().length > 0;
  const hasDesc = photo.description.trim().length > 0;
  const hasCaption = hasTitle || hasDesc;

  const captionSpace = hasCaption
    ? isLandscape
      ? Math.round(height * 0.22)
      : Math.round(height * 0.21)
    : Math.round(height * 0.06);

  const photoBoxX = marginX;
  const photoBoxY = marginTop;
  const photoBoxW = contentW;
  const photoBoxH = height - marginTop - marginBottom - captionSpace;

  ctx.fillStyle = palette.matBg;
  ctx.fillRect(photoBoxX, photoBoxY, photoBoxW, photoBoxH);

  const img = await loadImage(photo.src).catch(() => null);
  if (img) {
    drawContainedImage(ctx, img, photoBoxX, photoBoxY, photoBoxW, photoBoxH);
  }

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(photoBoxX, photoBoxY, photoBoxW, photoBoxH);

  const captionTop = photoBoxY + photoBoxH + Math.round(height * 0.036);

  if (hasCaption) {
    if (isLandscape) {
      const leftW = Math.round(contentW * 0.36);
      const rightX = marginX + leftW + Math.round(contentW * 0.05);
      const rightW = contentW - rightX + marginX;

      if (hasTitle) {
        ctx.fillStyle = palette.primaryText;
        ctx.font = makeFontStr(fontCfg, fontCfg.titleWeight, 44);
        const titleLines = wrapTextLines(ctx, photo.title.trim(), leftW, 3);
        let y = captionTop + 42;
        for (const line of titleLines) {
          ctx.fillText(line, marginX, y);
          y += 58;
        }
      }

      if (hasDesc) {
        ctx.fillStyle = palette.secondaryText;
        ctx.font = makeFontStr(fontCfg, fontCfg.bodyWeight, 28);
        const descX = hasTitle ? rightX : marginX;
        const descW = hasTitle ? rightW : contentW;
        const descLines = wrapTextLines(ctx, photo.description.trim(), descW, 5);
        let y = captionTop + 38;
        for (const line of descLines) {
          ctx.fillText(line, descX, y);
          y += 44;
        }
      }
    } else {
      let y = captionTop + 42;
      if (hasTitle) {
        ctx.fillStyle = palette.primaryText;
        ctx.font = makeFontStr(fontCfg, fontCfg.titleWeight, 46);
        const titleLines = wrapTextLines(ctx, photo.title.trim(), contentW, 2);
        for (const line of titleLines) {
          ctx.fillText(line, marginX, y);
          y += 60;
        }
        y += 12;
      }

      if (hasDesc) {
        ctx.fillStyle = palette.secondaryText;
        ctx.font = makeFontStr(fontCfg, fontCfg.bodyWeight, 28);
        const descLines = wrapTextLines(ctx, photo.description.trim(), contentW, 6);
        for (const line of descLines) {
          ctx.fillText(line, marginX, y);
          y += 44;
        }
      }
    }
  }

  const footerY = height - Math.round(marginBottom * 0.45);
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(marginX, footerY - 30);
  ctx.lineTo(width - marginX, footerY - 30);
  ctx.stroke();

  ctx.fillStyle = palette.mutedText;
  ctx.font = makeFontStr(fontCfg, '500', 22);
  if (config.albumTitle.trim()) {
    ctx.fillText(config.albumTitle.trim(), marginX, footerY);
  }

  const pageStr = formatPageNumber(index, total);
  const pageMetrics = ctx.measureText(pageStr);
  ctx.fillText(pageStr, width - marginX - pageMetrics.width, footerY);

  return mimeType === 'image/png'
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', 0.93);
}

async function renderClosingPageCanvas(
  config: AlbumConfig,
  width: number,
  height: number,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg'
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const palette = getPalette(config.theme);
  const fontCfg = getFontConfig(config.font);

  ctx.fillStyle = palette.paperBg;
  ctx.fillRect(0, 0, width, height);

  const frameInset = Math.round(Math.min(width, height) * 0.045);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(frameInset, frameInset, width - frameInset * 2, height - frameInset * 2);

  const centerX = Math.round(width / 2);
  const maxTextW = Math.round(width * 0.68);
  const closingTitle = config.closingTitle.trim();
  const closingMessage = config.closingMessage.trim();

  ctx.textAlign = 'center';

  ctx.fillStyle = palette.mutedText;
  ctx.font = '500 26px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText('마무리', centerX, Math.round(height * 0.28));

  let cursorY = Math.round(height * 0.38);

  if (closingTitle) {
    ctx.fillStyle = palette.primaryText;
    ctx.font = makeFontStr(fontCfg, fontCfg.titleWeight, 64);
    const titleLines = wrapTextLines(ctx, closingTitle, maxTextW, 2);
    for (const line of titleLines) {
      ctx.fillText(line, centerX, cursorY);
      cursorY += 86;
    }
    cursorY += 28;
  }

  if (closingMessage) {
    ctx.fillStyle = palette.secondaryText;
    ctx.font = makeFontStr(fontCfg, fontCfg.bodyWeight, 36);
    const msgLines = wrapTextLines(ctx, closingMessage, maxTextW, 8);
    for (const line of msgLines) {
      ctx.fillText(line, centerX, cursorY);
      cursorY += 58;
    }
  }

  const colophonParts = [
    config.albumTitle.trim(),
    config.authorName.trim(),
    config.albumDate.trim(),
  ].filter(Boolean);

  if (colophonParts.length > 0) {
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 60, height - Math.round(height * 0.16));
    ctx.lineTo(centerX + 60, height - Math.round(height * 0.16));
    ctx.stroke();

    ctx.fillStyle = palette.mutedText;
    ctx.font = makeFontStr(fontCfg, '500', 26);
    ctx.fillText(colophonParts.join(' · '), centerX, height - Math.round(height * 0.11));
  }

  ctx.textAlign = 'left';
  return mimeType === 'image/png'
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', 0.93);
}

function sanitizeBaseName(albumTitle: string): string {
  return (
    (albumTitle || '포토앨범')
      .trim()
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, '_') || '포토앨범'
  );
}

export async function exportAlbumToPdf(
  photos: AlbumPhoto[],
  config: AlbumConfig,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  if (photos.length === 0) return;

  await ensureAlbumFontsLoaded(photos, config);

  const isLandscape = config.orientation === 'landscape';
  const pageWidthPx = isLandscape ? 2480 : 1754;
  const pageHeightPx = isLandscape ? 1754 : 2480;

  const pdfWidthMm = isLandscape ? 297 : 210;
  const pdfHeightMm = isLandscape ? 210 : 297;

  const doc = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const hasClosing =
    config.closingTitle.trim().length > 0 || config.closingMessage.trim().length > 0;

  const totalSteps = photos.length + 1 + (hasClosing ? 1 : 0);
  let completedSteps = 0;

  const coverDataUrl = await renderCoverPageCanvas(
    photos[0],
    photos.length,
    config,
    pageWidthPx,
    pageHeightPx,
    'image/jpeg'
  );
  doc.addImage(coverDataUrl, 'JPEG', 0, 0, pdfWidthMm, pdfHeightMm, undefined, 'FAST');
  completedSteps += 1;
  onProgress?.(completedSteps, totalSteps);

  for (let i = 0; i < photos.length; i++) {
    doc.addPage('a4', isLandscape ? 'landscape' : 'portrait');
    const pageDataUrl = await renderPhotoPageCanvas(
      photos[i],
      i,
      photos.length,
      config,
      pageWidthPx,
      pageHeightPx,
      'image/jpeg'
    );
    doc.addImage(pageDataUrl, 'JPEG', 0, 0, pdfWidthMm, pdfHeightMm, undefined, 'FAST');
    completedSteps += 1;
    onProgress?.(completedSteps, totalSteps);
  }

  if (hasClosing) {
    doc.addPage('a4', isLandscape ? 'landscape' : 'portrait');
    const closingDataUrl = await renderClosingPageCanvas(
      config,
      pageWidthPx,
      pageHeightPx,
      'image/jpeg'
    );
    doc.addImage(closingDataUrl, 'JPEG', 0, 0, pdfWidthMm, pdfHeightMm, undefined, 'FAST');
    completedSteps += 1;
    onProgress?.(completedSteps, totalSteps);
  }

  doc.save(`${sanitizeBaseName(config.albumTitle)}.pdf`);
}

export async function exportSlideToPng(
  photos: AlbumPhoto[],
  slideIndex: number,
  config: AlbumConfig
): Promise<void> {
  if (photos.length === 0) return;

  await ensureAlbumFontsLoaded(photos, config);

  const isLandscape = config.orientation === 'landscape';
  const pageWidthPx = isLandscape ? 2480 : 1754;
  const pageHeightPx = isLandscape ? 1754 : 2480;

  const totalSlides = photos.length + 2;
  const safeIdx = Math.min(Math.max(0, slideIndex), totalSlides - 1);

  let dataUrl: string;
  let pageSuffix: string;

  if (safeIdx === 0) {
    dataUrl = await renderCoverPageCanvas(
      photos[0],
      photos.length,
      config,
      pageWidthPx,
      pageHeightPx,
      'image/png'
    );
    pageSuffix = '표지';
  } else if (safeIdx === totalSlides - 1) {
    dataUrl = await renderClosingPageCanvas(
      config,
      pageWidthPx,
      pageHeightPx,
      'image/png'
    );
    pageSuffix = '마무리';
  } else {
    const photoIdx = safeIdx - 1;
    dataUrl = await renderPhotoPageCanvas(
      photos[photoIdx],
      photoIdx,
      photos.length,
      config,
      pageWidthPx,
      pageHeightPx,
      'image/png'
    );
    pageSuffix = `${String(photoIdx + 1).padStart(2, '0')}쪽`;
  }

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${sanitizeBaseName(config.albumTitle)}_${pageSuffix}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
