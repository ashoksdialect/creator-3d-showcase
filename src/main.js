import './styles.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CREATOR } from './data/creator.js';
import { StageScene } from './three/StageScene.js';

gsap.registerPlugin(ScrollTrigger);

const app = document.getElementById('app');

app.innerHTML = `
  <div class="ambient-backdrop"></div>
  <div class="grain-overlay"></div>
  <div id="stage-canvas"></div>

  <header class="top-nav">
    <div class="brand-lockup">
      <img class="brand-avatar" src="${CREATOR.avatar}" alt="${CREATOR.displayName}" />
      <div>
        <div class="brand-name">${CREATOR.displayName.toUpperCase()}</div>
        <div class="brand-handle">
          <span class="live-dot"></span>
          <span>@${CREATOR.handle} · ${CREATOR.stats.followersDisplay}</span>
        </div>
      </div>
    </div>

    <nav class="act-pills" aria-label="Experience Acts">
      <button class="act-pill active" data-target="#act-1">01 Glance</button>
      <button class="act-pill" data-target="#act-2">02 Tap & Dive</button>
      <button class="act-pill" data-target="#act-3">03 3D Profile</button>
      <button class="act-pill" data-target="#act-4">04 Media Kit</button>
    </nav>

    <div class="nav-actions">
      <button class="btn-ghost" id="btn-inspect" type="button">
        <span>Inspect 3D</span>
      </button>
      <button class="btn-primary" id="btn-book" type="button">
        <span>Book Campaign</span>
      </button>
    </div>
  </header>

  <main class="scroll-narrative">
    <!-- ACT I: Viewing Phone / Home Screen -->
    <section class="act-section" id="act-1" data-act="0">
      <div class="editorial-block">
        <div class="eyebrow">Act I · The First Glance</div>
        <h1 class="hero-title">
          Every cultural moment starts with a <em>single tap.</em>
        </h1>
        <p class="hero-lead">
          Step inside the digital atelier of <strong>${CREATOR.displayName}</strong>
          (<code>@${CREATOR.handle}</code>) — fashion director, visual muse, and
          editorial storyteller reaching ${CREATOR.stats.monthlyReach} eyes every month.
        </p>
        <div class="hero-cta-row">
          <button class="btn-primary" id="btn-tap-ig" type="button">
            Tap Instagram App ↗
          </button>
          <button class="btn-ghost" id="btn-jump-kit" type="button">
            View Media Kit
          </button>
        </div>
        <div class="hero-mini-stats">
          <div>
            <div class="mini-stat-val">${CREATOR.stats.followersDisplay}</div>
            <div class="mini-stat-lbl">Followers</div>
          </div>
          <div>
            <div class="mini-stat-val">${CREATOR.stats.engagementRate}</div>
            <div class="mini-stat-lbl">Eng. Rate</div>
          </div>
          <div>
            <div class="mini-stat-val">${CREATOR.stats.monthlyReach}</div>
            <div class="mini-stat-lbl">30d Reach</div>
          </div>
        </div>
      </div>
    </section>

    <!-- ACT II: Finger/Cursor Taps IG Icon & App Launches -->
    <section class="act-section act-section--compact" id="act-2" data-act="1">
      <div class="tap-callout">
        <div class="eyebrow">Act II · Portal Transition</div>
        <h2>0.3 seconds from lockscreen to living portfolio.</h2>
        <p>
          As the Instagram glyph compresses beneath the glass, the 3D viewport dives
          straight through the OLED plane into <strong>@${CREATOR.handle}</strong>'s
          live feed and verified creator metrics.
        </p>
      </div>
    </section>

    <!-- ACT III: Spatial Profile Breakout (Follower Count & 3D Floating Cards) -->
    <section class="act-section act-section--tall" id="act-3" data-act="2"></section>

    <!-- ACT IV: Brand Collaborations, Audience Demographics & Booking -->
    <section class="mediakit-section" id="act-4" data-act="3">
      <div class="mediakit-panel">
        <div class="kit-card kit-header">
          <div class="eyebrow">Act IV · Creator Media Kit</div>
          <h2>Designed for luxury houses, tech flagships & editorial launches.</h2>
          <p>
            From nocturnal Tokyo street lookbooks to Paris fragrance films, every
            campaign pairs high-retention short-form motion with bespoke art direction.
          </p>
        </div>

        <div class="kpi-grid">
          <div class="kpi-box kpi-box--highlight">
            <div class="kpi-num">${CREATOR.stats.followersDisplay}</div>
            <div class="kpi-label">Verified Instagram</div>
            <div class="kpi-sub">+18.4% organic YoY audience growth</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-num">${CREATOR.stats.engagementRate}</div>
            <div class="kpi-label">Avg. Engagement Rate</div>
            <div class="kpi-sub">3.2× fashion & beauty benchmark</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-num">${CREATOR.stats.monthlyReach}</div>
            <div class="kpi-label">Monthly Impressions</div>
            <div class="kpi-sub">${CREATOR.stats.storyViews} daily story viewers</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-num">${CREATOR.stats.avgReelPlays}</div>
            <div class="kpi-label">Avg. Reel Plays</div>
            <div class="kpi-sub">74% average watch completion</div>
          </div>
        </div>

        <div class="kit-card">
          <div class="eyebrow">Audience & Reach Telemetry</div>
          <div class="demo-list">
            ${CREATOR.demographics
              .map(
                (d) => `
              <div class="demo-item">
                <div class="demo-val">${d.value}</div>
                <div class="demo-lbl">${d.label}</div>
                <div class="demo-detail">${d.detail}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="kit-card">
          <div class="eyebrow">Selected Brand Partners</div>
          <div class="brand-chips">
            ${CREATOR.brands.map((b) => `<span class="brand-chip">${b}</span>`).join('')}
          </div>

          <div class="eyebrow" style="margin-top: 22px;">Campaign Case Studies</div>
          <div class="archive-strip">
            ${CREATOR.posts
              .slice(0, 6)
              .map(
                (post, idx) => `
              <button class="archive-thumb" type="button" data-post-index="${idx}">
                <img src="${post.image}" alt="${post.title}" loading="lazy" />
                <span>${post.brand}</span>
              </button>
            `
              )
              .join('')}
          </div>

          <div class="hero-cta-row" style="margin-top: 22px;">
            <button class="btn-primary" id="btn-book-bottom" type="button">
              Request Q1/Q2 Rate Card
            </button>
            <button class="btn-ghost" id="btn-back-top" type="button">
              Back to Lockscreen ↑
            </button>
          </div>
        </div>
      </div>
    </section>
  </main>

  <div class="progress-rail" aria-hidden="true">
    <div class="progress-fill" id="progress-fill"></div>
  </div>

  <div class="spatial-hud" id="spatial-hud">
    <div class="spatial-note">
      <h3>Exploded 3D Profile</h3>
      <p>Click any floating card to inspect campaign metrics.</p>
      <button class="btn-ghost" id="btn-replay-tap" type="button" style="padding: 6px 12px; font-size: 0.76rem;">
        ↺ Replay Tap
      </button>
    </div>
  </div>

  <div class="hover-toast" id="hover-toast"></div>

  <!-- Campaign Detail Modal -->
  <div class="modal-backdrop" id="post-modal" aria-hidden="true">
    <div class="modal-dialog" role="dialog" aria-modal="true">
      <button class="modal-close" id="post-modal-close" aria-label="Close">×</button>
      <img class="modal-image" id="modal-post-img" src="" alt="" />
      <div class="modal-meta">
        <div class="eyebrow" id="modal-post-cat"></div>
        <h3 id="modal-post-title"></h3>
        <p style="color: var(--accent-gold); font-family: var(--font-mono); font-size: 0.82rem; margin-bottom: 12px;" id="modal-post-brand"></p>
        <p style="color: var(--text-muted); line-height: 1.6;" id="modal-post-caption"></p>
        <div class="modal-metrics">
          <div class="kpi-box">
            <div class="kpi-num" style="font-size: 1.7rem;" id="modal-post-reach"></div>
            <div class="kpi-label">Organic Reach</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-num" style="font-size: 1.7rem;" id="modal-post-likes"></div>
            <div class="kpi-label">Likes</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-num" style="font-size: 1.7rem;" id="modal-post-saves"></div>
            <div class="kpi-label">Saves</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-num" style="font-size: 1.7rem;" id="modal-post-comments"></div>
            <div class="kpi-label">Comments</div>
          </div>
        </div>
        <button class="btn-primary" id="modal-book-similar" type="button">
          Inquire Similar Campaign ↗
        </button>
      </div>
    </div>
  </div>

  <!-- Booking Inquiry Modal -->
  <div class="modal-backdrop" id="book-modal" aria-hidden="true">
    <div class="modal-dialog modal-dialog--narrow" role="dialog" aria-modal="true">
      <button class="modal-close" id="book-modal-close" aria-label="Close">×</button>
      <div>
        <div class="eyebrow">Atelier Management</div>
        <h3 style="font-family: var(--font-serif); font-size: 2.2rem; margin-bottom: 8px;">
          Book @${CREATOR.handle}
        </h3>
        <p style="color: var(--text-muted); font-size: 0.92rem; margin-bottom: 20px;">
          Share your launch window and creative deliverables. Response within 24 hours from Vance Studio.
        </p>
        <form id="booking-form">
          <div class="form-field">
            <label for="bf-brand">Brand / Agency</label>
            <input id="bf-brand" type="text" placeholder="e.g. Maison Lumière Paris" required />
          </div>
          <div class="form-field">
            <label for="bf-email">Work Email</label>
            <input id="bf-email" type="email" placeholder="press@brand.com" required />
          </div>
          <div class="form-field">
            <label for="bf-scope">Deliverable Package</label>
            <select id="bf-scope">
              <option>Flagship 3D / Reel Campaign + Story Set</option>
              <option>Full Creative Direction + Editorial Shoot</option>
              <option>Global Event Appearance & Runway Coverage</option>
            </select>
          </div>
          <div class="form-field">
            <label for="bf-notes">Campaign Brief</label>
            <textarea id="bf-notes" rows="3" placeholder="Launch month, hero product, usage rights..."></textarea>
          </div>
          <button class="btn-primary" type="submit" style="width: 100%; justify-content: center;">
            Send Brief to Studio
          </button>
        </form>
        <div id="booking-confirm" style="display: none; padding: 18px; border-radius: 16px; border: 1px solid var(--border-gold); background: rgba(244, 194, 122, 0.1); margin-top: 12px;">
          <strong style="color: var(--accent-gold);">Brief Received ✓</strong>
          <p style="color: var(--text-muted); font-size: 0.88rem; margin-top: 6px;">
            Thank you — Vance Studio has logged your campaign brief and will share the Q1/Q2 rate card shortly.
          </p>
        </div>
      </div>
    </div>
  </div>
`;

// Elements
const stageContainer = document.getElementById('stage-canvas');
const progressFill = document.getElementById('progress-fill');
const spatialHud = document.getElementById('spatial-hud');
const hoverToast = document.getElementById('hover-toast');
const actPills = Array.from(document.querySelectorAll('.act-pill'));
const actSections = Array.from(document.querySelectorAll('[data-act]'));

// Modals
const postModal = document.getElementById('post-modal');
const bookModal = document.getElementById('book-modal');

function openPostModal(idx) {
  const post = CREATOR.posts[idx];
  if (!post) return;
  document.getElementById('modal-post-img').src = post.image;
  document.getElementById('modal-post-img').alt = post.title;
  document.getElementById('modal-post-cat').textContent = post.category;
  document.getElementById('modal-post-title').textContent = post.title;
  document.getElementById('modal-post-brand').textContent = post.brand;
  document.getElementById('modal-post-caption').textContent = post.caption;
  document.getElementById('modal-post-reach').textContent = post.reach;
  document.getElementById('modal-post-likes').textContent = post.likes;
  document.getElementById('modal-post-saves').textContent = post.saves;
  document.getElementById('modal-post-comments').textContent = post.comments;
  postModal.classList.add('open');
  postModal.setAttribute('aria-hidden', 'false');
}

function closeModals() {
  postModal.classList.remove('open');
  postModal.setAttribute('aria-hidden', 'true');
  bookModal.classList.remove('open');
  bookModal.setAttribute('aria-hidden', 'true');
}

function scrollToFraction(fraction) {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  window.scrollTo({
    top: Math.max(0, maxScroll * fraction),
    behavior: 'smooth',
  });
}

// Initialize 3D Stage
const stage = new StageScene(stageContainer, {
  onTapIg: () => {
    // Smoothly scroll into Act III so the full tap -> app open -> profile reveal plays!
    scrollToFraction(0.54);
  },
  onSelectPost: (idx) => {
    openPostModal(idx);
  },
  onHoverHint: (msg) => {
    if (msg) {
      hoverToast.textContent = msg;
      hoverToast.classList.add('visible');
    } else {
      hoverToast.classList.remove('visible');
    }
  },
});

// Sync scroll progress with 3D choreography & UI progress rail
function handleScroll() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
  stage.setScrollProgress(p);
  progressFill.style.height = `${(p * 100).toFixed(1)}%`;

  // Highlight active act pill & show spatial HUD cleanly only during Act III
  let activeIdx = 0;
  if (p >= 0.68) activeIdx = 3;
  else if (p >= 0.36) activeIdx = 2;
  else if (p >= 0.16) activeIdx = 1;

  spatialHud.classList.toggle('visible', p >= 0.38 && p <= 0.64);

  actPills.forEach((pill, i) => {
    pill.classList.toggle('active', i === activeIdx);
  });
}

window.addEventListener('scroll', handleScroll, { passive: true });
handleScroll();

// Entrance GSAP polish on Act I editorial typography
gsap.from('.editorial-block > *', {
  y: 26,
  opacity: 0,
  duration: 0.9,
  stagger: 0.1,
  ease: 'power3.out',
});

// Subtle GSAP reveal for Act IV cards
gsap.utils.toArray('.kit-card, .kpi-box').forEach((el) => {
  gsap.from(el, {
    y: 28,
    opacity: 0,
    duration: 0.75,
    ease: 'power2.out',
    scrollTrigger: {
      trigger: el,
      start: 'top 88%',
      once: true,
    },
  });
});

// Navigation & Buttons
const pillFractions = {
  '#act-1': 0.0,
  '#act-2': 0.24,
  '#act-3': 0.55,
  '#act-4': 0.88,
};

actPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    const frac = pillFractions[pill.dataset.target];
    if (typeof frac === 'number') {
      scrollToFraction(frac);
    }
  });
});

document.getElementById('btn-tap-ig').addEventListener('click', () => scrollToFraction(0.55));
document.getElementById('btn-jump-kit').addEventListener('click', () => scrollToFraction(0.88));
document.getElementById('btn-replay-tap').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(() => scrollToFraction(0.55), 520);
});
document.getElementById('btn-back-top').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Inspect 3D orbit toggle
const inspectBtn = document.getElementById('btn-inspect');
let inspectActive = false;
inspectBtn.addEventListener('click', () => {
  inspectActive = !inspectActive;
  stage.setInspectMode(inspectActive);
  inspectBtn.classList.toggle('active', inspectActive);
  inspectBtn.querySelector('span').textContent = inspectActive ? 'Exit 3D Inspect' : 'Inspect 3D';
  hoverToast.textContent = inspectActive
    ? 'Drag anywhere to orbit 360° around the 3D phone'
    : '';
  hoverToast.classList.toggle('visible', inspectActive);
});

// Archive thumbs open modal
document.querySelectorAll('.archive-thumb').forEach((btn) => {
  btn.addEventListener('click', () => {
    openPostModal(Number(btn.dataset.postIndex));
  });
});

// Booking modal triggers
const openBooking = () => {
  closeModals();
  bookModal.classList.add('open');
  bookModal.setAttribute('aria-hidden', 'false');
};

document.getElementById('btn-book').addEventListener('click', openBooking);
document.getElementById('btn-book-bottom').addEventListener('click', openBooking);
document.getElementById('modal-book-similar').addEventListener('click', openBooking);

document.getElementById('post-modal-close').addEventListener('click', closeModals);
document.getElementById('book-modal-close').addEventListener('click', closeModals);
[postModal, bookModal].forEach((m) => {
  m.addEventListener('click', (e) => {
    if (e.target === m) closeModals();
  });
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModals();
});

document.getElementById('booking-form').addEventListener('submit', (e) => {
  e.preventDefault();
  e.target.style.display = 'none';
  document.getElementById('booking-confirm').style.display = 'block';
});
