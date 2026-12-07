/**
 * Illustrated Step-by-Step Swipe Carousels (inline SVG/CSS only)
 * Topics: passport, platform, receipt, refund, airport
 */

import { t } from './i18n.js';

export const CAROUSEL_TOPICS = ['passport', 'platform', 'receipt', 'refund', 'airport'];

function getSlideSvg(topic, index) {
  const key = `${topic}:${index}`;
  const svgs = {
    // 1. Passport entry (4 slides)
    'passport:0': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#EEF2F7"/>
        <rect x="52" y="22" width="176" height="132" rx="12" fill="#FFFFFF" stroke="#1B365D" stroke-width="2.5"/>
        <rect x="68" y="38" width="44" height="54" rx="6" fill="#D9E2EC"/>
        <circle cx="90" cy="58" r="10" fill="#7B8FA6"/>
        <path d="M74 86c3-10 29-10 32 0" fill="#7B8FA6"/>
        <rect x="124" y="42" width="84" height="9" rx="4" fill="#1B365D"/>
        <rect x="124" y="58" width="62" height="7" rx="3.5" fill="#9AAEC3"/>
        <rect x="124" y="72" width="74" height="7" rx="3.5" fill="#C4CFD9"/>
        <rect x="64" y="108" width="152" height="32" rx="6" fill="#FFF4F2" stroke="#C83E2B" stroke-width="2" stroke-dasharray="5 3"/>
        <text x="72" y="122" font-family="monospace" font-size="8.5" fill="#C83E2B" font-weight="700">P&lt;TWNCHEN&lt;&lt;XIAO&lt;MING&lt;&lt;&lt;&lt;</text>
        <text x="72" y="134" font-family="monospace" font-size="8.5" fill="#1B365D" font-weight="700">3012345678TWN9001015M32&lt;</text>
      </svg>`,
    'passport:1': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#ECFDF5"/>
        <rect x="34" y="34" width="212" height="108" rx="14" fill="#FFFFFF" stroke="#15803D" stroke-width="2"/>
        <text x="52" y="64" font-family="sans-serif" font-size="11" font-weight="700" fill="#1B365D">ICAO 9303 CHECK DIGITS</text>
        <g transform="translate(52,80)">
          <rect width="32" height="28" rx="6" fill="#DCFCE7"/><text x="16" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="#15803D">✓</text>
          <rect x="38" width="32" height="28" rx="6" fill="#DCFCE7"/><text x="54" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="#15803D">✓</text>
          <rect x="76" width="32" height="28" rx="6" fill="#DCFCE7"/><text x="92" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="#15803D">✓</text>
          <rect x="114" width="32" height="28" rx="6" fill="#DCFCE7"/><text x="130" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="#15803D">✓</text>
          <rect x="152" width="32" height="28" rx="6" fill="#FEF3C7" stroke="#D97706" stroke-width="1.5"/><text x="168" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="#B45309">!</text>
        </g>
        <text x="52" y="128" font-family="monospace" font-size="10" fill="#475569">0 / O · 1 / I · 5 / S · 8 / B</text>
      </svg>`,
    'passport:2': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#FDF6EC"/>
        <rect x="28" y="24" width="224" height="44" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
        <text x="42" y="50" font-family="sans-serif" font-size="11.5" fill="#1E293B" font-weight="600">110臺北市大安區信義路五段7號3樓</text>
        <path d="M140 72v20m-7-7l7 7 7-7" fill="none" stroke="#C83E2B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="28" y="98" width="224" height="54" rx="10" fill="#1B365D"/>
        <text x="40" y="120" font-family="sans-serif" font-size="9.5" fill="#E2E8F0" font-weight="600">Fl. 3, No. 7, Sec. 5, Xinyi Rd.,</text>
        <text x="40" y="138" font-family="sans-serif" font-size="9.5" fill="#FDE68A" font-weight="600">Da'an Dist., Taipei City 110, Taiwan</text>
      </svg>`,
    'passport:3': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#EEF2F7"/>
        <rect x="96" y="18" width="88" height="140" rx="16" fill="#1B365D"/>
        <rect x="104" y="30" width="72" height="114" rx="8" fill="#FFFFFF"/>
        <circle cx="140" cy="76" r="22" fill="#DCFCE7"/>
        <rect x="129" y="72" width="22" height="17" rx="4" fill="#15803D"/>
        <path d="M133 72v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#15803D" stroke-width="3"/>
        <text x="140" y="116" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="700" fill="#1B365D">AES-GCM 256</text>
        <text x="140" y="130" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#15803D">IndexedDB OK ✓</text>
      </svg>`,

    // 2. Platform registration (4 slides)
    'platform:0': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#EEF2F7"/>
        <rect x="26" y="26" width="106" height="54" rx="10" fill="#1B365D"/>
        <text x="79" y="57" text-anchor="middle" font-size="11" font-weight="700" fill="#FFF">J-TaxRefund</text>
        <rect x="148" y="26" width="106" height="54" rx="10" fill="#0F766E"/>
        <text x="201" y="57" text-anchor="middle" font-size="11" font-weight="700" fill="#FFF">JPrefund</text>
        <rect x="26" y="96" width="106" height="54" rx="10" fill="#1D4ED8"/>
        <text x="79" y="127" text-anchor="middle" font-size="11" font-weight="700" fill="#FFF">Global Blue</text>
        <rect x="148" y="96" width="106" height="54" rx="10" fill="#7E22CE"/>
        <text x="201" y="127" text-anchor="middle" font-size="11" font-weight="700" fill="#FFF">PIE VAT</text>
      </svg>`,
    'platform:1': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#FFF4F2"/>
        <rect x="36" y="24" width="208" height="128" rx="14" fill="#FFFFFF" stroke="#C83E2B" stroke-width="2"/>
        <rect x="54" y="42" width="172" height="32" rx="8" fill="#DCFCE7" stroke="#15803D"/>
        <text x="66" y="62" font-family="sans-serif" font-size="11" font-weight="700" fill="#15803D">✓ Login ID: JT-849201</text>
        <rect x="54" y="84" width="172" height="24" rx="6" fill="#FEE2E2"/>
        <text x="66" y="100" font-family="sans-serif" font-size="10" fill="#B91C1C" text-decoration="line-through">✗ Email Login</text>
        <text x="54" y="132" font-family="sans-serif" font-size="9.5" font-weight="600" fill="#1B365D">✉ + Email OTP Code (每回登入)</text>
      </svg>`,
    'platform:2': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#F0FDFA"/>
        <rect x="30" y="34" width="102" height="108" rx="12" fill="#FFFFFF" stroke="#1B365D" stroke-width="2"/>
        <path d="M44 58l37 24 37-24" fill="none" stroke="#C83E2B" stroke-width="2.5"/>
        <rect x="44" y="54" width="74" height="44" rx="6" fill="none" stroke="#1B365D" stroke-width="2"/>
        <text x="81" y="122" text-anchor="middle" font-size="10" font-weight="700" fill="#1B365D">專屬 ID 信件</text>
        <rect x="148" y="34" width="102" height="108" rx="12" fill="#FFFFFF" stroke="#0F766E" stroke-width="2"/>
        <circle cx="199" cy="76" r="22" fill="#CCFBF1" stroke="#0F766E" stroke-width="2"/>
        <text x="199" y="80" text-anchor="middle" font-size="11" font-weight="700" fill="#0F766E">eKYC</text>
        <text x="199" y="122" text-anchor="middle" font-size="10" font-weight="700" fill="#0F766E">護照拍攝驗證</text>
      </svg>`,
    'platform:3': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#ECFDF5"/>
        <rect x="64" y="42" width="152" height="92" rx="12" fill="#CBD5E1"/>
        <rect x="64" y="60" width="152" height="18" fill="#64748B"/>
        <circle cx="140" cy="88" r="46" fill="none" stroke="#C83E2B" stroke-width="8"/>
        <line x1="108" y1="56" x2="172" y2="120" stroke="#C83E2B" stroke-width="8" stroke-linecap="round"/>
        <text x="140" y="156" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1B365D">ZERO CARD / BANK DATA</text>
      </svg>`,

    // 3. Receipt scanning (4 slides)
    'receipt:0': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#EEF2F7"/>
        <path d="M94 22h92v132l-11-8-12 8-12-8-11 8-12-8-12 8-11-8-11 8z" fill="#FFFFFF" stroke="#1B365D" stroke-width="2"/>
        <rect x="110" y="38" width="60" height="8" rx="4" fill="#1B365D"/>
        <rect x="110" y="56" width="44" height="6" rx="3" fill="#94A3B8"/>
        <rect x="110" y="70" width="60" height="6" rx="3" fill="#CBD5E1"/>
        <rect x="110" y="88" width="60" height="14" rx="4" fill="#FEF3C7"/>
        <text x="140" y="99" text-anchor="middle" font-size="9.5" font-weight="700" fill="#B45309">¥6,800</text>
        <path d="M74 44V26h18M206 44V26h-18M74 132v18h18M206 132v18h-18" fill="none" stroke="#C83E2B" stroke-width="3.5" stroke-linecap="round"/>
      </svg>`,
    'receipt:1': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#FDF6EC"/>
        <rect x="30" y="36" width="220" height="104" rx="14" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
        <text x="48" y="64" font-size="11" font-weight="700" fill="#1B365D">Same Store · Same Day</text>
        <rect x="48" y="78" width="184" height="18" rx="9" fill="#E2E8F0"/>
        <rect x="48" y="78" width="152" height="18" rx="9" fill="#15803D"/>
        <text x="48" y="120" font-size="13" font-weight="800" fill="#15803D">¥5,000+ Tax-Excl. ✓</text>
      </svg>`,
    'receipt:2': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#EEF2F7"/>
        <circle cx="140" cy="78" r="42" fill="#DCFCE7" stroke="#15803D" stroke-width="3"/>
        <rect x="122" y="74" width="36" height="28" rx="6" fill="#15803D"/>
        <path d="M128 74v-9a12 12 0 0 1 22-6" fill="none" stroke="#15803D" stroke-width="4" stroke-linecap="round"/>
        <text x="140" y="146" text-anchor="middle" font-size="11" font-weight="700" fill="#1B365D">1st Receipt = Platform Unlock</text>
      </svg>`,
    'receipt:3': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#FFF4F2"/>
        <rect x="64" y="30" width="152" height="108" rx="12" fill="#FFFFFF" stroke="#C83E2B" stroke-width="2.5"/>
        <rect x="86" y="54" width="44" height="52" rx="6" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
        <rect x="146" y="64" width="48" height="42" rx="6" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
        <line x1="64" y1="48" x2="216" y2="48" stroke="#C83E2B" stroke-width="3" stroke-dasharray="6 4"/>
        <text x="140" y="158" text-anchor="middle" font-size="10.5" font-weight="700" fill="#C83E2B">SEALED · DO NOT OPEN IN JAPAN</text>
      </svg>`,

    // 4. Refund methods (4 slides)
    'refund:0': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#EEF2F7"/>
        <rect x="26" y="34" width="70" height="108" rx="12" fill="#1B365D"/>
        <text x="61" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#FFF">CARD</text>
        <rect x="105" y="34" width="70" height="108" rx="12" fill="#15803D"/>
        <text x="140" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#FFF">CASH</text>
        <rect x="184" y="34" width="70" height="108" rx="12" fill="#0F766E"/>
        <text x="219" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#FFF">E-PAY</text>
      </svg>`,
    'refund:1': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#F8FAFC"/>
        <rect x="44" y="24" width="192" height="128" rx="12" fill="#FFFFFF" stroke="#1B365D" stroke-width="2"/>
        <rect x="44" y="24" width="192" height="24" rx="10" fill="#1B365D"/>
        <circle cx="60" cy="36" r="4" fill="#F87171"/>
        <circle cx="72" cy="36" r="4" fill="#FBBF24"/>
        <circle cx="84" cy="36" r="4" fill="#34D399"/>
        <text x="140" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="#1B365D">https:// Official Site</text>
        <rect x="92" y="104" width="96" height="26" rx="13" fill="#C83E2B"/>
        <text x="140" y="121" text-anchor="middle" font-size="10.5" font-weight="700" fill="#FFF">OPEN ↗</text>
      </svg>`,
    'refund:2': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#EEF2F7"/>
        <rect x="34" y="22" width="212" height="36" rx="8" fill="#FFFFFF" stroke="#CBD5E1"/>
        <text x="48" y="44" font-size="10.5" font-weight="700" fill="#1B365D">PASSPORT: 301234567</text>
        <rect x="192" y="30" width="44" height="20" rx="10" fill="#15803D"/>
        <text x="214" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#FFF">COPY</text>
        <rect x="34" y="68" width="212" height="36" rx="8" fill="#FFF4F2" stroke="#C83E2B" stroke-width="2"/>
        <text x="48" y="90" font-size="10.5" font-weight="700" fill="#C83E2B">EMAIL: user@example.com</text>
        <rect x="34" y="114" width="212" height="36" rx="8" fill="#FFFFFF" stroke="#CBD5E1"/>
        <text x="48" y="136" font-size="10.5" font-weight="700" fill="#475569">LOGIN ID: JT-849201</text>
      </svg>`,
    'refund:3': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#FDF6EC"/>
        <rect x="96" y="18" width="88" height="140" rx="16" fill="#1B365D"/>
        <rect x="104" y="30" width="72" height="114" rx="8" fill="#FFFFFF"/>
        <rect x="112" y="48" width="56" height="36" rx="6" fill="#FEF3C7" stroke="#D97706"/>
        <text x="140" y="64" text-anchor="middle" font-size="9" font-weight="700" fill="#B45309">3D-SECURE</text>
        <text x="140" y="77" text-anchor="middle" font-size="10" font-weight="800" fill="#1B365D">SMS / APP</text>
        <text x="140" y="116" text-anchor="middle" font-size="9" fill="#15803D" font-weight="700">ROAMING ON</text>
      </svg>`,

    // 5. Airport kiosk/customs (4 slides)
    'airport:0': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#FEE2E2"/>
        <rect x="102" y="42" width="76" height="92" rx="10" fill="#1B365D"/>
        <rect x="124" y="24" width="32" height="18" rx="4" fill="none" stroke="#1B365D" stroke-width="4"/>
        <circle cx="140" cy="88" r="46" fill="none" stroke="#C83E2B" stroke-width="8"/>
        <line x1="108" y1="56" x2="172" y2="120" stroke="#C83E2B" stroke-width="8" stroke-linecap="round"/>
        <text x="140" y="158" text-anchor="middle" font-size="10.5" font-weight="800" fill="#B91C1C">CUSTOMS BEFORE CHECK-IN!</text>
      </svg>`,
    'airport:1': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#EEF2F7"/>
        <path d="M90 84a68 68 0 0 1 100 0" fill="none" stroke="#1B365D" stroke-width="6" stroke-linecap="round"/>
        <path d="M108 102a44 44 0 0 1 64 0" fill="none" stroke="#1B365D" stroke-width="6" stroke-linecap="round"/>
        <circle cx="140" cy="118" r="7" fill="#C83E2B"/>
        <rect x="34" y="134" width="212" height="26" rx="13" fill="#1B365D"/>
        <text x="140" y="151" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="700" fill="#FFF">Customs_WiFi_For_TaxRefund</text>
      </svg>`,
    'airport:2': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#F0FDFA"/>
        <rect x="92" y="20" width="96" height="136" rx="10" fill="#1B365D"/>
        <rect x="104" y="34" width="72" height="52" rx="6" fill="#E0F2FE"/>
        <text x="140" y="64" text-anchor="middle" font-size="11" font-weight="800" fill="#0369A1">KIOSK 6s</text>
        <rect x="108" y="100" width="64" height="32" rx="4" fill="#F8FAFC" stroke="#0F766E" stroke-width="2" stroke-dasharray="4 2"/>
        <text x="140" y="120" text-anchor="middle" font-size="9" font-weight="700" fill="#0F766E">PASSPORT</text>
      </svg>`,
    'airport:3': `
      <svg viewBox="0 0 280 176" class="carousel-svg" aria-hidden="true">
        <rect x="0" y="0" width="280" height="176" rx="16" fill="#F8FAFC"/>
        <rect x="26" y="30" width="106" height="116" rx="14" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
        <circle cx="79" cy="74" r="22" fill="#15803D"/>
        <path d="M69 74l7 7 14-14" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="79" y="122" text-anchor="middle" font-size="11" font-weight="800" fill="#15803D">Completed</text>
        <rect x="148" y="30" width="106" height="116" rx="14" fill="#FEE2E2" stroke="#C83E2B" stroke-width="2.5"/>
        <circle cx="201" cy="74" r="22" fill="#C83E2B"/>
        <text x="201" y="81" text-anchor="middle" font-size="22" font-weight="800" fill="#FFF">!</text>
        <text x="201" y="122" text-anchor="middle" font-size="10" font-weight="800" fill="#B91C1C">Not Completed</text>
      </svg>`
  };
  return svgs[key] || svgs['passport:0'];
}

export class GuideCarouselController {
  constructor(modalEl) {
    this.modalEl = modalEl;
    this.topic = 'passport';
    this.slideIndex = 0;
    this.touchStartX = null;
    this.touchDeltaX = 0;
    this.bindEvents();
  }

  bindEvents() {
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl || e.target.closest('[data-carousel-close]')) {
        this.close();
        return;
      }
      const topicBtn = e.target.closest('[data-carousel-topic]');
      if (topicBtn) {
        this.open(topicBtn.dataset.carouselTopic, 0);
        return;
      }
      const dotBtn = e.target.closest('[data-carousel-dot]');
      if (dotBtn) {
        this.goTo(Number(dotBtn.dataset.carouselDot));
        return;
      }
      if (e.target.closest('[data-carousel-prev]')) {
        this.goTo(this.slideIndex - 1);
        return;
      }
      if (e.target.closest('[data-carousel-next]')) {
        const slides = this.getSlides();
        if (this.slideIndex >= slides.length - 1) {
          this.close();
        } else {
          this.goTo(this.slideIndex + 1);
        }
      }
    });

    // Touch / pointer swipe support on track
    this.modalEl.addEventListener('touchstart', (e) => {
      if (!e.target.closest('.carousel-viewport')) return;
      this.touchStartX = e.touches[0].clientX;
      this.touchDeltaX = 0;
    }, { passive: true });

    this.modalEl.addEventListener('touchmove', (e) => {
      if (this.touchStartX === null) return;
      this.touchDeltaX = e.touches[0].clientX - this.touchStartX;
    }, { passive: true });

    this.modalEl.addEventListener('touchend', () => {
      if (this.touchStartX === null) return;
      if (this.touchDeltaX < -42) {
        this.goTo(this.slideIndex + 1);
      } else if (this.touchDeltaX > 42) {
        this.goTo(this.slideIndex - 1);
      }
      this.touchStartX = null;
      this.touchDeltaX = 0;
    });
  }

  getSlides() {
    const slides = t(`carousels.topics.${this.topic}.slides`);
    return Array.isArray(slides) ? slides : [];
  }

  open(topic = 'passport', startIndex = 0) {
    this.topic = CAROUSEL_TOPICS.includes(topic) ? topic : 'passport';
    this.slideIndex = startIndex;
    this.render();
    this.modalEl.hidden = false;
    document.body.classList.add('modal-open');
  }

  close() {
    this.modalEl.hidden = true;
    document.body.classList.remove('modal-open');
  }

  goTo(idx) {
    const slides = this.getSlides();
    if (!slides.length) return;
    this.slideIndex = Math.max(0, Math.min(slides.length - 1, idx));
    this.updateSlidePosition();
  }

  updateSlidePosition() {
    const track = this.modalEl.querySelector('.carousel-track');
    if (track) {
      track.style.transform = `translateX(-${this.slideIndex * 100}%)`;
    }
    const slides = this.getSlides();
    this.modalEl.querySelectorAll('[data-carousel-dot]').forEach((dot, i) => {
      dot.classList.toggle('active', i === this.slideIndex);
      dot.setAttribute('aria-current', i === this.slideIndex ? 'true' : 'false');
    });
    const prevBtn = this.modalEl.querySelector('[data-carousel-prev]');
    const nextBtn = this.modalEl.querySelector('[data-carousel-next]');
    if (prevBtn) prevBtn.disabled = this.slideIndex === 0;
    if (nextBtn) {
      nextBtn.textContent = this.slideIndex >= slides.length - 1
        ? t('carousels.done')
        : t('carousels.next');
    }
  }

  render() {
    const slides = this.getSlides();
    const topicTabs = CAROUSEL_TOPICS.map((tp) => {
      const name = t(`carousels.topics.${tp}.name`);
      return `<button type="button" class="topic-pill ${tp === this.topic ? 'active' : ''}" data-carousel-topic="${tp}">${name}</button>`;
    }).join('');

    const slideHtml = slides.map((s, idx) => `
      <div class="carousel-slide">
        <div class="carousel-illus">${getSlideSvg(this.topic, idx)}</div>
        <h3 class="carousel-slide-title">${s.title}</h3>
        <p class="carousel-slide-text">${s.text}</p>
      </div>
    `).join('');

    const dotsHtml = slides.map((_, idx) => `
      <button type="button" class="carousel-dot ${idx === this.slideIndex ? 'active' : ''}"
        data-carousel-dot="${idx}" aria-label="Slide ${idx + 1}"></button>
    `).join('');

    this.modalEl.innerHTML = `
      <div class="modal-sheet carousel-sheet" role="dialog" aria-modal="true" aria-label="${t('carousels.modalTitle')}">
        <div class="modal-header">
          <div>
            <h2 class="modal-title">${t('carousels.modalTitle')}</h2>
            <p class="modal-sub">${t('carousels.swipeHint')}</p>
          </div>
          <button type="button" class="icon-close-btn" data-carousel-close aria-label="${t('app.close')}">✕</button>
        </div>

        <div class="topic-strip">${topicTabs}</div>

        <div class="carousel-viewport">
          <div class="carousel-track" style="transform: translateX(-${this.slideIndex * 100}%);">
            ${slideHtml}
          </div>
        </div>

        <div class="carousel-dots">${dotsHtml}</div>

        <div class="carousel-footer">
          <button type="button" class="btn btn-secondary" data-carousel-prev ${this.slideIndex === 0 ? 'disabled' : ''}>
            ${t('carousels.prev')}
          </button>
          <button type="button" class="btn btn-primary" data-carousel-next>
            ${this.slideIndex >= slides.length - 1 ? t('carousels.done') : t('carousels.next')}
          </button>
        </div>
      </div>
    `;
  }
}
