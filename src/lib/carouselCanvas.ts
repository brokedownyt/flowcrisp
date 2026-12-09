import {
  ASPECT_SPECS,
  CAROUSEL_THEMES,
  type CarouselAspect,
  type CarouselBrandKit,
  type CarouselSlide,
  type CarouselThemeId,
} from "./carousel";

function fontFamilyFor(style: CarouselBrandKit["fontStyle"]): string {
  if (style === "serif") {
    return 'Georgia, "Times New Roman", serif';
  }
  if (style === "display") {
    return '"Arial Black", Impact, system-ui, sans-serif';
  }
  return 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 8
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i).join(" ");
        lines.push(rest.length > 48 ? `${rest.slice(0, 45)}...` : rest);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

export async function renderSlideToBlob(params: {
  slide: CarouselSlide;
  slideIndex: number;
  totalSlides: number;
  themeId: CarouselThemeId;
  aspectRatio: CarouselAspect;
  brandKit: CarouselBrandKit;
}): Promise<Blob> {
  const { slide, slideIndex, totalSlides, themeId, aspectRatio, brandKit } = params;
  const spec = ASPECT_SPECS[aspectRatio];
  const theme = CAROUSEL_THEMES[themeId] || CAROUSEL_THEMES.midnight_indigo;
  const accent = brandKit.accentOverride?.trim() || theme.accent;
  const font = fontFamilyFor(brandKit.fontStyle);

  const canvas = document.createElement("canvas");
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  const W = spec.width;
  const H = spec.height;
  const padX = 88;
  const padY = 82;
  const contentW = W - padX * 2;

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, theme.bgFrom);
  grad.addColorStop(1, theme.bgTo);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle ambient radial glow
  const glow = ctx.createRadialGradient(W * 0.82, H * 0.16, 20, W * 0.82, H * 0.16, W * 0.65);
  glow.addColorStop(0, theme.glowColor);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(W * 0.14, H * 0.88, 20, W * 0.14, H * 0.88, W * 0.55);
  glow2.addColorStop(0, theme.glowColor);
  glow2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // 3. Subtle dot pattern
  ctx.fillStyle = theme.isDark ? "rgba(255,255,255,0.045)" : "rgba(15,23,42,0.045)";
  const step = 48;
  for (let gx = 40; gx < W; gx += step) {
    for (let gy = 40; gy < H; gy += step) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Outer subtle frame accent line
  ctx.strokeStyle = theme.surfaceBorder;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 36);
  ctx.stroke();

  // 5. Top bar: Brand name + Slide counter
  ctx.textBaseline = "middle";
  ctx.font = `700 28px ${font}`;
  ctx.fillStyle = theme.textPrimary;
  ctx.textAlign = "left";
  ctx.fillText(brandKit.brandName || "FlowCrisp", padX, padY + 18);

  if (brandKit.showSlideNumbers) {
    const label = `${String(slideIndex + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;
    ctx.font = `700 24px ${font}`;
    const pillW = ctx.measureText(label).width + 44;
    const pillH = 48;
    const pillX = W - padX - pillW;
    const pillY = padY - 6;

    ctx.fillStyle = theme.pillBg;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 24);
    ctx.fill();

    ctx.strokeStyle = theme.surfaceBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = theme.pillText;
    ctx.textAlign = "center";
    ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2 + 1);
  }

  // 6. Main content area
  const centerY = H * 0.5;
  ctx.textAlign = slide.type === "cta" ? "center" : "left";

  if (slide.type === "cta") {
    // CTA centered card layout
    const cardW = contentW;
    const cardH = Math.min(H * 0.54, 720);
    const cardX = padX;
    const cardY = centerY - cardH / 2;

    ctx.fillStyle = theme.surfaceBg;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
    ctx.fill();
    ctx.strokeStyle = theme.surfaceBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    let curY = cardY + 86;

    if (slide.eyebrow.trim()) {
      ctx.font = `800 24px ${font}`;
      ctx.fillStyle = accent;
      ctx.fillText(slide.eyebrow.toUpperCase(), W / 2, curY);
      curY += 66;
    }

    ctx.font = `800 64px ${font}`;
    ctx.fillStyle = theme.textPrimary;
    const headLines = wrapLines(ctx, slide.headline, cardW - 110, 3);
    for (const line of headLines) {
      ctx.fillText(line, W / 2, curY);
      curY += 76;
    }

    curY += 16;
    ctx.font = `500 32px ${font}`;
    ctx.fillStyle = theme.textSecondary;
    const bodyLines = wrapLines(ctx, slide.body, cardW - 130, 4);
    for (const line of bodyLines) {
      ctx.fillText(line, W / 2, curY);
      curY += 46;
    }

    // CTA button
    const btnText = (slide.ctaLabel || `Follow ${brandKit.brandHandle || "@flowcrisp"}`).trim();
    ctx.font = `800 30px ${font}`;
    const btnW = Math.min(cardW - 120, Math.max(320, ctx.measureText(btnText).width + 96));
    const btnH = 80;
    const btnX = W / 2 - btnW / 2;
    const btnY = cardY + cardH - btnH - 64;

    ctx.fillStyle = accent;
    drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 40);
    ctx.fill();

    ctx.fillStyle = theme.accentText;
    ctx.fillText(btnText, W / 2, btnY + btnH / 2 + 1);
  } else {
    // Cover / Content / Stat left-aligned editorial layout
    let curY = slide.type === "cover" ? H * 0.25 : H * 0.22;

    // Eyebrow pill
    if (slide.eyebrow.trim()) {
      const eyebrowText = slide.eyebrow.trim().toUpperCase();
      ctx.font = `800 23px ${font}`;
      const ew = Math.min(contentW, ctx.measureText(eyebrowText).width + 44);
      const eh = 48;

      ctx.fillStyle = theme.pillBg;
      drawRoundedRect(ctx, padX, curY, ew, eh, 24);
      ctx.fill();

      ctx.fillStyle = theme.pillText;
      ctx.textAlign = "left";
      ctx.fillText(eyebrowText, padX + 22, curY + eh / 2 + 1);
      curY += eh + 42;
    }

    // Stat giant highlight first if stat slide
    if (slide.type === "stat" && slide.highlight.trim()) {
      ctx.font = `900 84px ${font}`;
      ctx.fillStyle = accent;
      const statLines = wrapLines(ctx, slide.highlight, contentW, 2);
      for (const line of statLines) {
        ctx.fillText(line, padX, curY + 34);
        curY += 96;
      }
      curY += 18;
    }

    // Headline
    const headlineSize = slide.type === "cover" ? 78 : 62;
    const headlineLineH = slide.type === "cover" ? 90 : 74;
    ctx.font = `800 ${headlineSize}px ${font}`;
    ctx.fillStyle = theme.textPrimary;
    const headLines = wrapLines(ctx, slide.headline, contentW, 4);
    for (const line of headLines) {
      ctx.fillText(line, padX, curY + headlineSize * 0.4);
      curY += headlineLineH;
    }

    // Accent divider bar
    curY += 20;
    ctx.fillStyle = accent;
    drawRoundedRect(ctx, padX, curY, 108, 8, 4);
    ctx.fill();
    curY += 48;

    // Body text
    if (slide.body.trim()) {
      ctx.font = `500 34px ${font}`;
      ctx.fillStyle = theme.textSecondary;
      const bodyLines = wrapLines(ctx, slide.body, contentW, 6);
      for (const line of bodyLines) {
        ctx.fillText(line, padX, curY + 14);
        curY += 50;
      }
    }

    // Bottom highlight callout box (for cover & content slides)
    if (slide.type !== "stat" && slide.highlight.trim()) {
      const boxY = Math.min(H - 255, Math.max(curY + 36, H * 0.72));
      const boxH = 104;
      ctx.fillStyle = theme.surfaceBg;
      drawRoundedRect(ctx, padX, boxY, contentW, boxH, 24);
      ctx.fill();
      ctx.strokeStyle = theme.surfaceBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Left accent bar inside box
      ctx.fillStyle = accent;
      drawRoundedRect(ctx, padX + 18, boxY + 22, 8, boxH - 44, 4);
      ctx.fill();

      ctx.font = `700 29px ${font}`;
      ctx.fillStyle = theme.textPrimary;
      ctx.textAlign = "left";
      const hLines = wrapLines(ctx, slide.highlight, contentW - 76, 2);
      if (hLines.length === 1) {
        ctx.fillText(hLines[0], padX + 46, boxY + boxH / 2 + 1);
      } else {
        ctx.fillText(hLines[0], padX + 46, boxY + 36);
        ctx.fillText(hLines[1], padX + 46, boxY + 72);
      }
    }
  }

  // 7. Footer bar: Handle + Progress dots + Swipe CTA
  const footerY = H - padY - 10;
  ctx.textAlign = "left";
  ctx.font = `600 26px ${font}`;
  ctx.fillStyle = theme.textSecondary;
  ctx.fillText(brandKit.brandHandle || "@flowcrisp", padX, footerY);

  // Progress dots centered
  const dotSpacing = 22;
  const totalDotsW = (totalSlides - 1) * dotSpacing;
  const startDotX = W / 2 - totalDotsW / 2;
  for (let i = 0; i < totalSlides; i++) {
    const isActive = i === slideIndex;
    ctx.fillStyle = isActive
      ? accent
      : theme.isDark
      ? "rgba(255,255,255,0.22)"
      : "rgba(15,23,42,0.18)";
    ctx.beginPath();
    ctx.arc(startDotX + i * dotSpacing, footerY, isActive ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (brandKit.showSwipeIndicator && slideIndex < totalSlides - 1) {
    ctx.textAlign = "right";
    ctx.font = `800 24px ${font}`;
    ctx.fillStyle = accent;
    ctx.fillText("SWIPE →", W - padX, footerY);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Failed to render slide PNG"));
        else resolve(blob);
      },
      "image/png",
      1
    );
  });
}
