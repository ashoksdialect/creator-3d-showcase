import { CREATOR } from '../data/creator.js';

const W = 1024;
const H = 2218;

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * High-DPI dynamic OLED screen texture renderer for the 3D phone.
 * Supports smooth transitions across Home Screen -> IG Tap Ripple -> App Launch -> Live Profile.
 */
export class PhoneScreenRenderer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');

    this.images = {};
    this.igIconRect = { x: 742, y: 1278, size: 176 }; // Normalized hit target for raycasting
    this.onTextureReady = null;

    this._loadImages();
  }

  _loadImages() {
    const urls = new Set([
      CREATOR.avatar,
      ...CREATOR.highlights.map((h) => h.image),
      ...CREATOR.posts.map((p) => p.image),
    ]);

    urls.forEach((url) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.images[url] = img;
        if (this.onTextureReady) this.onTextureReady();
      };
      img.src = url;
    });
  }

  /**
   * Returns normalized UV coordinates (0..1) for the Instagram icon center on the screen.
   */
  getIgIconUV() {
    const cx = this.igIconRect.x + this.igIconRect.size / 2;
    const cy = this.igIconRect.y + this.igIconRect.size / 2;
    return {
      u: cx / W,
      v: 1 - cy / H, // Three.js UV y=1 is top
    };
  }

  /**
   * Checks if a Three.js UV hit falls near the Instagram app icon.
   */
  isHitOnIgIcon(u, v) {
    const x = u * W;
    const y = (1 - v) * H;
    const pad = 42;
    const r = this.igIconRect;
    return x >= r.x - pad && x <= r.x + r.size + pad && y >= r.y - pad && y <= r.y + r.size + pad;
  }

  _drawCoverImage(img, x, y, w, h, radius = 0) {
    const ctx = this.ctx;
    ctx.save();
    if (radius > 0) {
      roundRectPath(ctx, x, y, w, h, radius);
      ctx.clip();
    }
    if (img && img.complete && img.naturalWidth > 0) {
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const boxRatio = w / h;
      let dw = w;
      let dh = h;
      let dx = x;
      let dy = y;
      if (imgRatio > boxRatio) {
        dw = h * imgRatio;
        dx = x - (dw - w) / 2;
      } else {
        dh = w / imgRatio;
        dy = y - (dh - h) / 2;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#231f26');
      g.addColorStop(1, '#121016');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  _drawStatusBar(timeStr = '9:41', darkText = false) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = darkText ? '#111111' : '#f7f5f2';
    ctx.font = '600 36px "Instrument Sans", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(timeStr, 78, 78);

    // Dynamic Island pill
    ctx.fillStyle = '#050507';
    roundRectPath(ctx, W / 2 - 148, 42, 296, 74, 37);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Camera lens dot inside Dynamic Island
    ctx.fillStyle = '#181d2b';
    ctx.beginPath();
    ctx.arc(W / 2 + 88, 79, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(110, 165, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(W / 2 + 84, 75, 5, 0, Math.PI * 2);
    ctx.fill();

    // Signal + 5G + Battery
    const rx = W - 210;
    ctx.fillStyle = darkText ? '#111111' : '#f7f5f2';
    for (let i = 0; i < 4; i++) {
      const bh = 10 + i * 5;
      roundRectPath(ctx, rx + i * 11, 88 - bh, 7, bh, 2);
      ctx.fill();
    }
    ctx.font = '600 28px "Instrument Sans", sans-serif';
    ctx.fillText('5G', rx + 52, 79);

    // Battery outline
    ctx.strokeStyle = darkText ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    roundRectPath(ctx, rx + 104, 64, 54, 28, 7);
    ctx.stroke();
    ctx.fillStyle = darkText ? '#111' : '#f7f5f2';
    roundRectPath(ctx, rx + 109, 69, 41, 18, 4);
    ctx.fill();
    ctx.restore();
  }

  _drawInstagramGlyph(x, y, size) {
    const ctx = this.ctx;
    ctx.save();
    const grad = ctx.createLinearGradient(x, y + size, x + size, y);
    grad.addColorStop(0, '#feda75');
    grad.addColorStop(0.28, '#fa7e1e');
    grad.addColorStop(0.56, '#d62976');
    grad.addColorStop(0.82, '#962fbf');
    grad.addColorStop(1, '#4f5bd5');

    roundRectPath(ctx, x, y, size, size, size * 0.24);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner camera mark
    const pad = size * 0.2;
    const iw = size - pad * 2;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = size * 0.068;
    roundRectPath(ctx, x + pad, y + pad, iw, iw, size * 0.17);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.165, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + size * 0.69, y + size * 0.31, size * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawHomeScreen(time, tapProgress) {
    const ctx = this.ctx;

    // Luxury dark ambient wallpaper
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#09090d');
    bg.addColorStop(0.45, '#19111e');
    bg.addColorStop(1, '#0b0a0e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Warm editorial light blooms on wallpaper
    const orb1 = ctx.createRadialGradient(280, 560, 20, 280, 560, 520);
    orb1.addColorStop(0, 'rgba(244, 148, 92, 0.36)');
    orb1.addColorStop(0.5, 'rgba(214, 41, 118, 0.16)');
    orb1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, W, H);

    const orb2 = ctx.createRadialGradient(780, 1420, 20, 780, 1420, 460);
    orb2.addColorStop(0, 'rgba(214, 41, 118, 0.28)');
    orb2.addColorStop(0.55, 'rgba(79, 91, 213, 0.14)');
    orb2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, W, H);

    // Subtle preview portrait silhouette watermark in wallpaper
    ctx.save();
    ctx.globalAlpha = 0.22;
    this._drawCoverImage(this.images[CREATOR.avatar], 90, 210, W - 180, 1020, 56);
    ctx.restore();

    // Wallpaper vignette
    const vig = ctx.createLinearGradient(0, 180, 0, 1300);
    vig.addColorStop(0, 'rgba(9,9,13,0.15)');
    vig.addColorStop(0.75, 'rgba(9,9,13,0.72)');
    vig.addColorStop(1, 'rgba(9,9,13,0.95)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 180, W, 1150);

    this._drawStatusBar('21:41');

    // Time & Editorial Date Widget
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '500 34px "Instrument Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MONDAY · DECEMBER 14', W / 2, 240);

    ctx.fillStyle = '#faf6f0';
    ctx.font = '600 176px "Cormorant Garamond", serif';
    ctx.fillText('21:41', W / 2, 390);
    ctx.textAlign = 'left';

    // Glassmorphic live activity / notifications
    const notifications = [
      {
        app: 'INSTAGRAM',
        time: 'now',
        title: '@aria.vance · Trending Reel',
        body: '+24,890 new likes & 1.4K saves in the last hour',
        y: 590,
      },
      {
        app: 'PRADA BEAUTY',
        time: '4m ago',
        title: 'Campaign Brief Confirmed',
        body: 'Paris Studio Shoot · Call sheet & creative deck attached',
        y: 800,
      },
    ];

    notifications.forEach((n) => {
      ctx.save();
      roundRectPath(ctx, 64, n.y, W - 128, 178, 42);
      ctx.fillStyle = 'rgba(28, 25, 34, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Tiny accent dot
      ctx.fillStyle = n.app === 'INSTAGRAM' ? '#e85d9e' : '#f4c27a';
      ctx.beginPath();
      ctx.arc(112, n.y + 48, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.58)';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      ctx.fillText(n.app, 138, n.y + 56);

      ctx.textAlign = 'right';
      ctx.fillText(n.time, W - 104, n.y + 56);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 33px "Instrument Sans", sans-serif';
      ctx.fillText(n.title, 104, n.y + 104);

      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '400 28px "Instrument Sans", sans-serif';
      ctx.fillText(n.body, 104, n.y + 146);
      ctx.restore();
    });

    // App Icon Grid Row (4 dark studio icons, with Instagram glowing on column 4)
    const icons = [
      { name: 'Lightroom', x: 106, y: 1278, bg: '#0c1c30', label: 'Lr', fg: '#38a8ff' },
      { name: 'Leica FOTOS', x: 318, y: 1278, bg: '#1c181a', label: 'L', fg: '#e53935' },
      { name: 'Calendar', x: 530, y: 1278, bg: '#1e1c24', label: '14', fg: '#f4c27a' },
      { name: 'Instagram', x: this.igIconRect.x, y: this.igIconRect.y, isIg: true },
    ];

    const iconSize = 176;
    icons.forEach((ic) => {
      if (ic.isIg) {
        const squish = tapProgress > 0 ? 1 - 0.14 * Math.sin(clamp01(tapProgress) * Math.PI) : 1;
        const cx = ic.x + iconSize / 2;
        const cy = ic.y + iconSize / 2;

        // Pulsing halo behind IG icon to draw viewer's eye
        const pulse = 0.5 + 0.5 * Math.sin(time * 3.4);
        ctx.save();
        const glow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 165 + pulse * 26);
        glow.addColorStop(0, `rgba(232, 93, 158, ${0.42 + pulse * 0.2})`);
        glow.addColorStop(1, 'rgba(232, 93, 158, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, 195, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(squish, squish);
        ctx.translate(-cx, -cy);
        this._drawInstagramGlyph(ic.x, ic.y, iconSize);

        // Notification badge
        roundRectPath(ctx, ic.x + iconSize - 56, ic.y - 16, 74, 46, 23);
        ctx.fillStyle = '#ff3366';
        ctx.fill();
        ctx.strokeStyle = '#0c0b10';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 25px "Instrument Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('99+', ic.x + iconSize - 19, ic.y + 15);
        ctx.restore();
      } else {
        ctx.save();
        roundRectPath(ctx, ic.x, ic.y, iconSize, iconSize, 42);
        ctx.fillStyle = ic.bg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = ic.fg;
        ctx.font = '700 66px "Instrument Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ic.label, ic.x + iconSize / 2, ic.y + iconSize / 2 + 4);
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '500 26px "Instrument Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ic.name, ic.x + iconSize / 2, ic.y + iconSize + 38);
    });
    ctx.textAlign = 'left';

    // Subtle tap prompt label on screen
    const promptAlpha = 0.5 + 0.35 * Math.sin(time * 2.6);
    ctx.save();
    ctx.fillStyle = `rgba(244, 194, 122, ${promptAlpha})`;
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TAP INSTAGRAM OR SCROLL TO ENTER ↗', W / 2, 1625);
    ctx.restore();

    // Bottom glass dock
    roundRectPath(ctx, 64, 1920, W - 128, 206, 58);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const dockLabels = ['Phone', 'Messages', 'Safari', 'Studio'];
    dockLabels.forEach((lbl, idx) => {
      const dx = 122 + idx * 204;
      roundRectPath(ctx, dx, 1954, 138, 138, 34);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl.slice(0, 2).toUpperCase(), dx + 69, 2032);
    });
    ctx.textAlign = 'left';

    // Tap shockwave ripple right over the IG icon
    if (tapProgress > 0.05) {
      const cx = this.igIconRect.x + iconSize / 2;
      const cy = this.igIconRect.y + iconSize / 2;
      const r = easeOutCubic(tapProgress) * 320;
      const alpha = (1 - clamp01(tapProgress)) * 0.85;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 166, 208, ${alpha})`;
      ctx.lineWidth = 10 * (1 - clamp01(tapProgress)) + 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.25})`;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawInstagramProfile(time, profileReveal, explodeFactor) {
    const ctx = this.ctx;
    const rev = easeOutCubic(profileReveal);

    // Rich OLED true-black background
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, W, H);

    // Subtle ambient top glow
    const topGlow = ctx.createRadialGradient(220, 320, 10, 220, 320, 560);
    topGlow.addColorStop(0, 'rgba(232, 93, 158, 0.14)');
    topGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, 900);

    this._drawStatusBar('21:41');

    // IG Top Nav Bar
    ctx.save();
    ctx.globalAlpha = rev;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px "Instrument Sans", sans-serif';
    ctx.fillText(CREATOR.handle, 118, 198);

    // Back chevron
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(78, 180);
    ctx.lineTo(58, 198);
    ctx.lineTo(78, 216);
    ctx.stroke();

    // Verified blue check badge
    const handleWidth = ctx.measureText(CREATOR.handle).width;
    const bx = 132 + handleWidth + 18;
    const by = 194;
    ctx.fillStyle = '#3897f0';
    ctx.beginPath();
    ctx.arc(bx, by, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx - 7, by);
    ctx.lineTo(bx - 2, by + 6);
    ctx.lineTo(bx + 8, by - 6);
    ctx.stroke();

    // Top right icons (Bell + Menu dots)
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(W - 76 - i * 16, 194, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Avatar + Animated Gradient Story Ring
    const avX = 165;
    const avY = 385;
    const avR = 104;

    ctx.save();
    ctx.translate(avX, avY);
    ctx.rotate(time * 0.45);
    const ringGrad = ctx.createLinearGradient(-avR, -avR, avR, avR);
    ringGrad.addColorStop(0, '#feda75');
    ringGrad.addColorStop(0.35, '#fa7e1e');
    ringGrad.addColorStop(0.7, '#d62976');
    ringGrad.addColorStop(1, '#962fbf');
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, avR + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Dark gap ring + Avatar image
    ctx.fillStyle = '#070709';
    ctx.beginPath();
    ctx.arc(avX, avY, avR + 5, 0, Math.PI * 2);
    ctx.fill();
    this._drawCoverImage(this.images[CREATOR.avatar], avX - avR, avY - avR, avR * 2, avR * 2, avR);

    // Animated KPI Stats Row (Posts | Followers | Following)
    const countVal = 1.34 + 0.08 * rev;
    const followersStr = rev > 0.96 ? CREATOR.stats.followersDisplay : `${countVal.toFixed(2)}M`;

    const metrics = [
      { val: String(Math.round(640 + 44 * rev)), label: 'Posts', x: 425, highlight: false },
      { val: followersStr, label: 'Followers', x: 645, highlight: true },
      { val: String(CREATOR.stats.following), label: 'Following', x: 865, highlight: false },
    ];

    metrics.forEach((m) => {
      ctx.textAlign = 'center';
      if (m.highlight) {
        // Subtle glow highlight behind follower count
        roundRectPath(ctx, m.x - 102, 315, 204, 134, 28);
        ctx.fillStyle = 'rgba(232, 93, 158, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(244, 194, 122, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = m.highlight ? '#f4c27a' : '#ffffff';
      ctx.font = m.highlight ? '700 50px "Instrument Sans", sans-serif' : '700 44px "Instrument Sans", sans-serif';
      ctx.fillText(m.val, m.x, 378);

      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = '500 27px "Instrument Sans", sans-serif';
      ctx.fillText(m.label, m.x, 422);
    });
    ctx.textAlign = 'left';

    // Creator Name & Bio
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px "Instrument Sans", sans-serif';
    ctx.fillText(CREATOR.displayName, 58, 558);

    ctx.fillStyle = '#f4c27a';
    ctx.font = '500 26px "JetBrains Mono", monospace';
    ctx.fillText(CREATOR.tagline, 58, 600);

    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.font = '400 28px "Instrument Sans", sans-serif';
    CREATOR.bioLines.forEach((line, i) => {
      ctx.fillText(line, 58, 646 + i * 38);
    });

    // Website Link Pill
    ctx.fillStyle = '#8ec5ff';
    ctx.font = '600 27px "Instrument Sans", sans-serif';
    ctx.fillText(`🔗 ${CREATOR.website}`, 58, 768);

    // Action Buttons (Follow / Message / Media Kit)
    const btnY = 804;
    const btnW = 286;
    const btnH = 74;
    // Follow primary gradient button
    const btnGrad = ctx.createLinearGradient(58, btnY, 58 + btnW, btnY);
    btnGrad.addColorStop(0, '#f4c27a');
    btnGrad.addColorStop(1, '#e85d9e');
    roundRectPath(ctx, 58, btnY, btnW, btnH, 18);
    ctx.fillStyle = btnGrad;
    ctx.fill();
    ctx.fillStyle = '#09090d';
    ctx.font = '700 29px "Instrument Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Following ✓', 58 + btnW / 2, btnY + 46);

    // Message button
    roundRectPath(ctx, 362, btnY, btnW, btnH, 18);
    ctx.fillStyle = '#1b1b22';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Message', 362 + btnW / 2, btnY + 46);

    // Collab / Kit button
    roundRectPath(ctx, 666, btnY, btnW, btnH, 18);
    ctx.fillStyle = '#1b1b22';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4c27a';
    ctx.fillText('Media Kit', 666 + btnW / 2, btnY + 46);
    ctx.textAlign = 'left';

    // Story Highlights Row
    const hlY = 970;
    CREATOR.highlights.forEach((hl, idx) => {
      const hx = 128 + idx * 192;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(hx, hlY, 64, 0, Math.PI * 2);
      ctx.stroke();
      this._drawCoverImage(this.images[hl.image], hx - 56, hlY - 56, 112, 112, 56);

      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '500 24px "Instrument Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hl.label, hx, hlY + 98);
    });
    ctx.textAlign = 'left';

    // Tabs Bar
    const tabY = 1120;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, tabY);
    ctx.lineTo(W, tabY);
    ctx.stroke();

    // Active Grid underline
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, tabY + 74, W / 3, 4);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GRID', W / 6, tabY + 48);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('REELS', W / 2, tabY + 48);
    ctx.fillText('PRESS', (W * 5) / 6, tabY + 48);
    ctx.textAlign = 'left';

    // 3x2 Editorial Feed Grid
    const gridStartY = 1206;
    const gap = 8;
    const cellW = (W - gap * 2) / 3;
    const cellH = 420;

    // When 3D cards explode out of the phone, dim the flat grid cells subtly to emphasize depth separation
    const gridDim = 1 - explodeFactor * 0.45;
    ctx.save();
    ctx.globalAlpha = rev * gridDim;

    CREATOR.posts.slice(0, 6).forEach((post, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const px = col * (cellW + gap);
      const py = gridStartY + row * (cellH + gap);

      this._drawCoverImage(this.images[post.image], px, py, cellW, cellH, 6);

      // Subtle Reel/Carousel badge + view count overlay
      const grad = ctx.createLinearGradient(px, py + cellH - 110, px, py + cellH);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(px, py + cellH - 110, cellW, 110);

      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      ctx.fillText(`▶ ${post.reach}`, px + 18, py + cellH - 22);
    });
    ctx.restore();

    // Bottom IG Navigation Bar
    ctx.fillStyle = 'rgba(7, 7, 9, 0.94)';
    ctx.fillRect(0, 2080, W, 138);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.moveTo(0, 2080);
    ctx.lineTo(W, 2080);
    ctx.stroke();

    // Home indicator bar
    roundRectPath(ctx, W / 2 - 160, 2174, 320, 12, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders the full composite OLED screen frame based on normalized timeline progress.
   * @param {number} time Elapsed seconds
   * @param {number} scrollProgress Normalized 0..1 page progress
   */
  render(time, scrollProgress) {
    const ctx = this.ctx;

    // Timeline mapping:
    // 0.00 - 0.18: Home screen
    // 0.18 - 0.28: Finger tap + ripple
    // 0.25 - 0.38: App launch zoom from IG icon into Instagram Profile
    // 0.38 - 1.00: Live Profile + Spatial Explode
    const tapProgress = clamp01((scrollProgress - 0.18) / 0.12);
    const launchProgress = easeInOutCubic((scrollProgress - 0.25) / 0.13);
    const profileReveal = clamp01((scrollProgress - 0.29) / 0.16);
    const explodeFactor = clamp01((scrollProgress - 0.45) / 0.18);

    if (launchProgress <= 0.001) {
      this._drawHomeScreen(time, tapProgress);
      return;
    }

    if (launchProgress >= 0.999) {
      this._drawInstagramProfile(time, profileReveal, explodeFactor);
      return;
    }

    // Blended app-launch portal transition:
    // Draw home screen behind, then expand a clipped rounded IG portal from the icon bounds to full screen!
    this._drawHomeScreen(time, tapProgress);

    const sx = this.igIconRect.x;
    const sy = this.igIconRect.y;
    const sw = this.igIconRect.size;

    const x = sx * (1 - launchProgress);
    const y = sy * (1 - launchProgress);
    const w = sw + (W - sw) * launchProgress;
    const h = sw + (H - sw) * launchProgress;
    const r = 42 * (1 - launchProgress) + 90 * launchProgress;

    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();

    // Flash IG gradient splash briefly mid-launch, fading into crisp profile
    this._drawInstagramProfile(time, Math.max(0.25, profileReveal), 0);
    if (launchProgress < 0.65) {
      const splashAlpha = (1 - launchProgress / 0.65) * 0.72;
      const splash = ctx.createLinearGradient(x, y + h, x + w, y);
      splash.addColorStop(0, '#feda75');
      splash.addColorStop(0.45, '#d62976');
      splash.addColorStop(1, '#4f5bd5');
      ctx.globalAlpha = splashAlpha;
      ctx.fillStyle = splash;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }
}
