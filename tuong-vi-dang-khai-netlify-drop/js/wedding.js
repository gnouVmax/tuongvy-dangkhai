(() => {
  'use strict';

  const isPreviewRoute = window.location.pathname === '/preview' || new URLSearchParams(window.location.search).get('preview') === '1';
  let isStaticMode = false;
  let siteConfig = null;
  let albumPhotos = [];
  let currentLightboxIdx = 0;
  let countdownTimer = null;
  let petalsAnimId = null;

  // ==================== ROMANTIC PIANO AUDIO ENGINE ====================
  const musicEngine = (() => {
    let ctx = null;
    let timer = null;
    let isPlaying = false;
    let customUrl = '';
    const audioEl = document.getElementById('bg-audio-el');

    // Warm Canon-inspired romantic F-major arpeggio frequencies (Hz)
    const sequence = [
      349.23, 440.00, 523.25, 659.25, 523.25, 440.00,
      261.63, 329.63, 392.00, 523.25, 392.00, 329.63,
      293.66, 349.23, 440.00, 587.33, 440.00, 349.23,
      220.00, 261.63, 329.63, 440.00, 329.63, 261.63,
      233.08, 293.66, 349.23, 466.16, 349.23, 293.66,
      174.61, 261.63, 349.23, 440.00, 349.23, 261.63,
      233.08, 293.66, 349.23, 523.25, 466.16, 349.23,
      261.63, 329.63, 392.00, 523.25, 440.00, 392.00
    ];
    let step = 0;

    function playNote(freq) {
      if (!ctx || !isPlaying) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, now);

      osc.connect(filter);
      osc2.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 1.9);
      osc2.stop(now + 1.9);
    }

    function updateFab() {
      const fab = document.getElementById('music-toggle-btn');
      const label = document.getElementById('music-fab-label');
      if (!fab) return;
      fab.classList.toggle('is-playing', isPlaying);
      if (label) label.textContent = isPlaying ? 'Đang phát' : 'Bật nhạc';
    }

    return {
      configure(url) {
        customUrl = url || '';
        if (customUrl && audioEl) {
          audioEl.src = customUrl;
        }
      },
      start() {
        if (isPlaying) return;
        isPlaying = true;
        if (customUrl && audioEl) {
          audioEl.volume = 0.45;
          audioEl.play().catch(() => {
            isPlaying = false;
            updateFab();
          });
        } else {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          if (!ctx) ctx = new AudioCtx();
          if (ctx.state === 'suspended') ctx.resume();
          playNote(sequence[step % sequence.length]);
          step++;
          timer = setInterval(() => {
            if (!isPlaying) return;
            playNote(sequence[step % sequence.length]);
            step++;
          }, 560);
        }
        updateFab();
      },
      stop() {
        isPlaying = false;
        if (timer) { clearInterval(timer); timer = null; }
        if (audioEl && !audioEl.paused) audioEl.pause();
        updateFab();
      },
      toggle() {
        if (isPlaying) this.stop();
        else this.start();
      }
    };
  })();

  // ==================== HELPERS ====================
  function $(id) { return document.getElementById(id); }

  function setText(id, val) {
    const el = $(id);
    if (el && val !== undefined && val !== null) el.textContent = val;
  }

  function showToast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add('hidden'), 3200);
  }

  function formatVnDateTime(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      return d.toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  // ==================== APPLY THEME & DATA ====================
  function applyTheme(theme) {
    if (!theme) return;
    const r = document.documentElement.style;
    if (theme.burgundy) r.setProperty('--burgundy', theme.burgundy);
    if (theme.wine) r.setProperty('--wine', theme.wine);
    if (theme.gold) r.setProperty('--gold', theme.gold);
    if (theme.champagne) r.setProperty('--champagne', theme.champagne);
    if (theme.cream) r.setProperty('--cream', theme.cream);
    if (theme.ivory) r.setProperty('--ivory', theme.ivory);
    if (theme.headingFont) r.setProperty('--font-heading', `'${theme.headingFont}', Georgia, serif`);
    if (theme.scriptFont) r.setProperty('--font-script', `'${theme.scriptFont}', Georgia, serif`);
    if (theme.bodyFont) r.setProperty('--font-body', `'${theme.bodyFont}', system-ui, sans-serif`);
    if (theme.desktopAlbumColumns) r.setProperty('--album-cols-desktop', String(theme.desktopAlbumColumns));
    if (theme.mobileAlbumColumns) r.setProperty('--album-cols-mobile', String(theme.mobileAlbumColumns));

    document.body.classList.toggle('no-animations', theme.enableAnimations === false);

    if (theme.logoUrl) {
      document.querySelectorAll('.js-logo-gold').forEach(img => { img.src = theme.logoUrl; });
    }
    if (theme.logoBurgundyUrl) {
      document.querySelectorAll('.js-logo-burgundy').forEach(img => { img.src = theme.logoBurgundyUrl; });
    }

    const coupleGrid = $('couple-grid');
    if (coupleGrid) {
      coupleGrid.classList.remove('layout-side', 'layout-stack');
      coupleGrid.classList.add(theme.coupleLayoutDesktop === 'stack' ? 'layout-stack' : 'layout-side');
    }

    const musicFab = $('music-toggle-btn');
    if (musicFab) {
      musicFab.classList.toggle('hidden', theme.enableMusic === false);
    }
    musicEngine.configure(theme.musicUrl || '');

    if (theme.enablePetals !== false && theme.enableAnimations !== false) {
      startPetals();
    } else {
      stopPetals();
    }
  }

  function renderSite(site) {
    siteConfig = site;
    applyTheme(site.theme);

    if (site.meta && site.meta.title) document.title = site.meta.title;

    const couple = site.couple || {};
    const bride = couple.bride || {};
    const groom = couple.groom || {};
    const env = site.envelope || {};

    document.querySelectorAll('.js-couple-name').forEach(el => {
      el.textContent = couple.displayName || 'TƯỜNG VI & ĐĂNG KHẢI';
    });
    document.querySelectorAll('.js-wedding-date').forEach(el => {
      el.textContent = couple.weddingDate || '19.12.2026';
    });

    // Envelope & Hero
    setText('env-invite-vi', env.inviteLineVi);
    setText('env-invite-en', env.inviteLineEn);
    setText('env-btn-text', env.buttonText || 'MỞ THIỆP CƯỚI');
    setText('hero-subtitle', env.heroSubtitle || 'WEDDING INVITATION');
    setText('hero-bride-name', bride.name || 'TƯỜNG VI');
    setText('hero-groom-name', groom.name || 'ĐĂNG KHẢI');
    setText('hero-invite-prompt', env.heroInvitePrompt);

    const heroPhoto = $('hero-main-photo');
    if (heroPhoto && env.heroImage) {
      heroPhoto.src = env.heroImage;
      heroPhoto.style.objectPosition = env.heroImagePosition || '50% 25%';
    }
    const heroBg = $('hero-bg-layer');
    if (heroBg && env.heroBackgroundImage) {
      heroBg.style.backgroundImage = `url('${env.heroBackgroundImage}')`;
    }

    if (env.enabled === false) {
      $('envelope-screen')?.classList.add('hidden');
      document.body.classList.remove('is-locked');
    }

    // Love Letter
    const ll = site.loveLetter || {};
    setText('love-letter-heading', ll.heading);
    setText('love-letter-subheading', ll.subheading ? `“${ll.subheading.replace(/^["“]|["”]$/g, '')}”` : '');
    setText('love-letter-content', ll.content);

    // Couple
    setText('bride-label', bride.label || 'CÔ DÂU');
    setText('bride-name', bride.name || 'TƯỜNG VI');
    setText('bride-bio', bride.bio);
    setText('bride-hometown-short', bride.hometown);
    const brideImg = $('bride-photo');
    if (brideImg && bride.photo) {
      brideImg.src = bride.photo;
      brideImg.style.objectPosition = bride.photoPosition || '50% 20%';
    }

    setText('groom-label', groom.label || 'CHÚ RỂ');
    setText('groom-name', groom.name || 'ĐĂNG KHẢI');
    setText('groom-bio', groom.bio);
    setText('groom-hometown-short', groom.hometown);
    const groomImg = $('groom-photo');
    if (groomImg && groom.photo) {
      groomImg.src = groom.photo;
      groomImg.style.objectPosition = groom.photoPosition || '50% 18%';
    }

    // Families
    const fam = site.family || {};
    setText('family-heading', fam.heading);
    setText('bride-side-title', fam.brideSideTitle || 'NHÀ GÁI');
    setText('groom-side-title', fam.groomSideTitle || 'NHÀ TRAI');
    document.querySelectorAll('.js-parents-prefix').forEach(el => {
      el.textContent = fam.parentsPrefix || 'Ông - Bà:';
    });
    setText('bride-father', bride.father);
    setText('bride-mother', bride.mother);
    setText('bride-hometown', bride.hometown);
    setText('groom-father', groom.father);
    setText('groom-mother', groom.mother);
    setText('groom-hometown', groom.hometown);

    // Album
    const album = site.album || {};
    setText('album-heading', album.heading);
    setText('album-subtitle', album.subtitle);
    renderAlbum(album.photos || []);

    // Countdown
    const cd = site.countdown || {};
    setText('countdown-heading', cd.heading);
    setText('countdown-subtitle', cd.subtitle);
    setText('countdown-done-text', cd.completedMessage || 'HÔM NAY LÀ NGÀY HẠNH PHÚC CỦA CHÚNG MÌNH!');
    startCountdown(couple.weddingDateIso || '2026-12-19T08:00:00+07:00');

    // Calendar (Tháng 12/2026 - 19/12/2026)
    const cal = site.calendar || {};
    setText('calendar-heading', cal.heading);
    setText('calendar-month-title', cal.monthTitle || 'THÁNG 12 / 2026');
    setText('calendar-date-label', cal.dateLabel || 'THỨ BẢY – 19/12/2026');
    setText('calendar-reminder', `“${(cal.reminderText || 'ĐỪNG QUÊN NGÀY HẠNH PHÚC CỦA CHÚNG MÌNH NHÉ!').replace(/^["“]|["”]$/g, '')}”`);
    renderCalendar(Number(cal.year) || 2026, Number(cal.month) || 12, Number(cal.highlightDay) || 19);

    // Events (Two strictly separate sections)
    const ev = site.events || {};
    if (ev.vuQuy) {
      setText('vuquy-title', ev.vuQuy.title);
      setText('vuquy-time', ev.vuQuy.time);
      setText('vuquy-location', ev.vuQuy.location);
      setText('vuquy-subtitle', ev.vuQuy.subtitle);
      setText('vuquy-map-text', ev.vuQuy.mapButtonText || 'XEM BẢN ĐỒ GOOGLE MAPS');
      const vLink = $('vuquy-map-link');
      if (vLink && ev.vuQuy.mapUrl) vLink.href = ev.vuQuy.mapUrl;
    }
    if (ev.tiecCuoi) {
      setText('tieccuoi-title', ev.tiecCuoi.title);
      setText('tieccuoi-time', ev.tiecCuoi.time);
      setText('tieccuoi-location', ev.tiecCuoi.location);
      setText('tieccuoi-subtitle', ev.tiecCuoi.subtitle);
      setText('tieccuoi-map-text', ev.tiecCuoi.mapButtonText || 'XEM BẢN ĐỒ GOOGLE MAPS');
      const tLink = $('tieccuoi-map-link');
      if (tLink && ev.tiecCuoi.mapUrl) tLink.href = ev.tiecCuoi.mapUrl;
    }

    // RSVP & Footer
    const rsvp = site.rsvp || {};
    setText('rsvp-heading', rsvp.heading);
    setText('rsvp-subtitle', rsvp.subtitle);
    setText('thankyou-title', rsvp.thankYouTitle);
    setText('thankyou-message', rsvp.thankYouMessage);

    const footer = site.footer || {};
    setText('footer-closing', footer.closingText);
    setText('footer-note', footer.note);
  }

  // ==================== CALENDAR BUILDER (MON-SUN) ====================
  function renderCalendar(year, month, highlightDay) {
    const grid = $('calendar-days-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const firstDay = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;

    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-day is-empty';
      grid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cell = document.createElement('div');
      cell.className = 'cal-day';
      if (day === highlightDay) {
        cell.classList.add('is-wedding-day');
        cell.setAttribute('aria-label', `Ngày cưới ${day}/${month}/${year}`);
        cell.innerHTML = `
          <svg class="cal-heart-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M32 56C32 56 8 41.2 8 22.8C8 14.8 14.3 9 21.8 9C26.5 9 30.2 11.4 32 14.6C33.8 11.4 37.5 9 42.2 9C49.7 9 56 14.8 56 22.8C56 41.2 32 56 32 56Z"
              fill="#800020" stroke="#D4AF37" stroke-width="2.5"/>
          </svg>
          <span>${day}</span>
        `;
      } else {
        cell.textContent = String(day);
      }
      grid.appendChild(cell);
    }
  }

  // ==================== REAL-TIME COUNTDOWN (UTC+7) ====================
  function startCountdown(targetIso) {
    if (countdownTimer) clearInterval(countdownTimer);
    const targetMs = new Date(targetIso).getTime();

    function tick() {
      const diff = targetMs - Date.now();
      const boxes = $('countdown-boxes');
      const done = $('countdown-done');
      if (diff <= 0) {
        boxes?.classList.add('hidden');
        done?.classList.remove('hidden');
        return;
      }
      boxes?.classList.remove('hidden');
      done?.classList.add('hidden');

      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);

      setText('cd-days', String(days).padStart(2, '0'));
      setText('cd-hours', String(hours).padStart(2, '0'));
      setText('cd-minutes', String(mins).padStart(2, '0'));
      setText('cd-seconds', String(secs).padStart(2, '0'));
    }

    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  // ==================== ALBUM & LIGHTBOX WITH SWIPE ====================
  function renderAlbum(photos) {
    albumPhotos = photos;
    const grid = $('album-grid');
    if (!grid) return;
    grid.innerHTML = '';

    photos.forEach((p, idx) => {
      const fig = document.createElement('figure');
      fig.className = 'album-item';
      fig.style.margin = '0';
      fig.tabIndex = 0;
      fig.setAttribute('role', 'button');
      fig.setAttribute('aria-label', p.caption || `Ảnh cưới ${idx + 1}`);

      const img = document.createElement('img');
      img.src = p.url;
      img.alt = p.caption || `Ảnh cưới Tường Vi và Đăng Khải ${idx + 1}`;
      img.loading = 'lazy';
      img.style.objectPosition = p.objectPosition || '50% 35%';

      const cap = document.createElement('figcaption');
      cap.className = 'album-item-overlay';
      cap.textContent = p.caption || 'Nhấn để phóng to';

      fig.appendChild(img);
      fig.appendChild(cap);
      fig.addEventListener('click', () => openLightbox(idx));
      fig.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(idx); }
      });
      grid.appendChild(fig);
    });
  }

  function openLightbox(idx) {
    if (!albumPhotos.length) return;
    currentLightboxIdx = (idx + albumPhotos.length) % albumPhotos.length;
    updateLightbox();
    $('lightbox')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    $('lightbox')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function updateLightbox() {
    const photo = albumPhotos[currentLightboxIdx];
    if (!photo) return;
    $('lb-img').src = photo.url;
    $('lb-img').alt = photo.caption || 'Ảnh cưới phóng to';
    setText('lb-caption', photo.caption || '');
    setText('lb-counter', `${currentLightboxIdx + 1} / ${albumPhotos.length}`);
  }

  function setupLightboxEvents() {
    $('lb-close')?.addEventListener('click', closeLightbox);
    $('lb-prev')?.addEventListener('click', () => {
      currentLightboxIdx = (currentLightboxIdx - 1 + albumPhotos.length) % albumPhotos.length;
      updateLightbox();
    });
    $('lb-next')?.addEventListener('click', () => {
      currentLightboxIdx = (currentLightboxIdx + 1) % albumPhotos.length;
      updateLightbox();
    });
    $('lightbox')?.addEventListener('click', (e) => {
      if (e.target.id === 'lightbox') closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if ($('lightbox')?.classList.contains('hidden')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') $('lb-prev')?.click();
      if (e.key === 'ArrowRight') $('lb-next')?.click();
    });

    // Touch swipe on mobile
    let touchStartX = 0;
    const stage = $('lb-stage');
    stage?.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    stage?.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        if (dx > 0) $('lb-prev')?.click();
        else $('lb-next')?.click();
      }
    }, { passive: true });
  }

  // ==================== ENVELOPE OPENING ====================
  function setupEnvelope() {
    const envScreen = $('envelope-screen');
    const envBox = $('wedding-envelope');
    const openBtn = $('open-invitation-btn');
    let opened = false;

    function openInvitation() {
      if (opened) return;
      opened = true;
      envBox?.classList.add('is-opening');
      if (siteConfig?.theme?.enableMusic !== false) {
        musicEngine.start();
      }
      setTimeout(() => {
        envScreen?.classList.add('is-fading');
        document.body.classList.remove('is-locked');
        setTimeout(() => envScreen?.classList.add('hidden'), 900);
      }, 1250);
    }

    openBtn?.addEventListener('click', openInvitation);
    envBox?.addEventListener('click', openInvitation);
    envBox?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openInvitation(); }
    });

    $('replay-envelope-btn')?.addEventListener('click', () => {
      opened = false;
      envBox?.classList.remove('is-opening');
      envScreen?.classList.remove('hidden', 'is-fading');
      document.body.classList.add('is-locked');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ==================== PUBLIC WISHES & RSVP ====================
  function renderWishCard(w) {
    const card = document.createElement('article');
    card.className = 'wish-card';

    const head = document.createElement('div');
    head.className = 'wish-head';

    const author = document.createElement('span');
    author.className = 'wish-author';
    author.textContent = w.name || 'Khách quý';

    const tag = document.createElement('span');
    tag.className = 'wish-tag';
    tag.textContent = w.attending ? `Tham dự (${w.guests || 1} khách)` : 'Gửi lời chúc từ xa';

    head.appendChild(author);
    head.appendChild(tag);

    const body = document.createElement('p');
    body.className = 'wish-body';
    body.textContent = w.message || '';

    const time = document.createElement('div');
    time.className = 'wish-time';
    time.textContent = formatVnDateTime(w.createdAt);

    card.appendChild(head);
    card.appendChild(body);
    if (time.textContent) card.appendChild(time);
    return card;
  }

  const LOCAL_WISHES_KEY = 'vk_wedding_local_wishes_v1';

  function getLocalWishes() {
    try {
      const raw = localStorage.getItem(LOCAL_WISHES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  function saveLocalWish(w) {
    try {
      const cur = getLocalWishes();
      cur.unshift(w);
      localStorage.setItem(LOCAL_WISHES_KEY, JSON.stringify(cur.slice(0, 50)));
    } catch {}
  }

  async function loadWishes() {
    try {
      let list = [];
      if (!isStaticMode) {
        const res = await fetch('/api/wishes');
        if (res.ok) {
          const data = await res.json();
          list = data.wishes || [];
        } else {
          isStaticMode = true;
        }
      }
      if (isStaticMode) {
        let seed = [];
        try {
          const r = await fetch('./wishes-seed.json');
          if (r.ok) {
            const d = await r.json();
            seed = d.wishes || [];
          }
        } catch {}
        list = [...getLocalWishes(), ...seed];
      }
      const container = $('wishes-list');
      if (!container) return;
      container.innerHTML = '';
      setText('wishes-count-badge', `${list.length} lời chúc`);
      if (list.length === 0) {
        const empty = document.createElement('p');
        empty.style.color = 'var(--ink-soft)';
        empty.style.textAlign = 'center';
        empty.textContent = 'Hãy là người đầu tiên gửi lời chúc ngọt ngào đến Tường Vi & Đăng Khải nhé!';
        container.appendChild(empty);
        return;
      }
      list.forEach(w => container.appendChild(renderWishCard(w)));
    } catch (e) {
      console.error('Khong the tai loi chuc:', e);
    }
  }

  function setupRsvpForm() {
    const form = $('rsvp-form');
    const thankYou = $('rsvp-thankyou');
    const errEl = $('rsvp-error');
    const guestsGroup = $('guests-count-group');

    form?.querySelectorAll('input[name="attending"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const isAttending = form.querySelector('input[name="attending"]:checked')?.value === 'true';
        guestsGroup?.classList.toggle('hidden', !isAttending);
      });
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl?.classList.add('hidden');

      const name = $('rsvp-name').value.trim();
      const phone = $('rsvp-phone').value.trim();
      const attending = form.querySelector('input[name="attending"]:checked')?.value === 'true';
      const guests = attending ? Number($('rsvp-guests').value || 1) : 0;
      const message = $('rsvp-message').value.trim();

      if (!name) {
        errEl.textContent = 'Vui lòng nhập họ tên của bạn.';
        errEl.classList.remove('hidden');
        $('rsvp-name').focus();
        return;
      }

      const btn = $('rsvp-submit-btn');
      btn.disabled = true;
      btn.textContent = 'ĐANG GỬI...';

      try {
        let savedWish = null;
        if (!isStaticMode) {
          const res = await fetch('/api/rsvp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, phone, attending, guests, message })
          });
          if (res.status === 404 || res.status === 405) {
            isStaticMode = true;
          } else {
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Không thể gửi xác nhận. Vui lòng thử lại.');
            savedWish = data.wish;
          }
        }

        if (isStaticMode) {
          // Submit directly to Netlify Forms backend (saves securely in Netlify Dashboard -> Forms -> rsvp)
          const params = new URLSearchParams();
          params.append('form-name', 'rsvp');
          params.append('name', name);
          params.append('phone', phone);
          params.append('attending', attending ? 'Tham dự' : 'Không tham dự');
          params.append('guests', String(guests));
          params.append('message', message);

          const nfRes = await fetch('/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString()
          });
          if (!nfRes.ok) {
            throw new Error('Không thể gửi xác nhận qua biểu mẫu trực tuyến. Vui lòng thử lại.');
          }
          if (message) {
            savedWish = { id: 'local_' + Date.now(), name, attending, guests, message, createdAt: new Date().toISOString() };
            saveLocalWish(savedWish);
          }
        }

        form.classList.add('hidden');
        thankYou.classList.remove('hidden');
        showToast('Đã lưu xác nhận tham dự & lời chúc của bạn!');

        if (savedWish && savedWish.message) {
          const list = $('wishes-list');
          list.prepend(renderWishCard(savedWish));
          const count = list.querySelectorAll('.wish-card').length;
          setText('wishes-count-badge', `${count} lời chúc`);
        } else {
          loadWishes();
        }
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'GỬI XÁC NHẬN & LỜI CHÚC';
      }
    });

    $('rsvp-send-another')?.addEventListener('click', () => {
      form.reset();
      guestsGroup?.classList.remove('hidden');
      thankYou.classList.add('hidden');
      form.classList.remove('hidden');
    });
  }

  // ==================== FALLING ROSE PETALS ====================
  function stopPetals() {
    if (petalsAnimId) { cancelAnimationFrame(petalsAnimId); petalsAnimId = null; }
    const canvas = $('petals-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx && ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function startPetals() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stopPetals();
    const canvas = $('petals-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const count = window.innerWidth < 640 ? 12 : 20;
    const petals = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: 4 + Math.random() * 6,
      speedY: 0.45 + Math.random() * 0.75,
      speedX: -0.35 + Math.random() * 0.7,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.025,
      isGold: Math.random() > 0.55,
      alpha: 0.25 + Math.random() * 0.35
    }));

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of petals) {
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(p.y * 0.012) * 0.4;
        p.rot += p.rotSpeed;
        if (p.y > canvas.height + 20) { p.y = -20; p.x = Math.random() * canvas.width; }
        if (p.x > canvas.width + 20) p.x = -20;
        if (p.x < -20) p.x = canvas.width + 20;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.isGold ? '#D4AF37' : '#A61C34';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      petalsAnimId = requestAnimationFrame(draw);
    }
    draw();
  }

  // ==================== SHARE & NAVIGATION ====================
  function setupUiControls() {
    $('music-toggle-btn')?.addEventListener('click', () => musicEngine.toggle());

    const menuBtn = $('mobile-menu-toggle');
    const drawer = $('mobile-drawer');
    menuBtn?.addEventListener('click', () => drawer?.classList.toggle('hidden'));
    drawer?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => drawer.classList.add('hidden')));

    const getShareUrl = () => (siteConfig?.meta?.shareUrl && siteConfig.meta.shareUrl.trim()) || window.location.origin + '/';
    $('share-copy-btn')?.addEventListener('click', async () => {
      const url = getShareUrl();
      try {
        await navigator.clipboard.writeText(url);
        showToast('Đã sao chép đường link thiệp cưới!');
      } catch {
        prompt('Sao chép đường link thiệp cưới:', url);
      }
    });
    $('share-fb-btn')?.addEventListener('click', () => {
      const url = encodeURIComponent(getShareUrl());
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank', 'noopener');
    });
    $('share-zalo-btn')?.addEventListener('click', async () => {
      const url = getShareUrl();
      if (navigator.share) {
        try {
          await navigator.share({ title: document.title, text: 'Trân trọng kính mời bạn xem thiệp cưới Tường Vi & Đăng Khải (19.12.2026)', url });
          return;
        } catch {}
      }
      try {
        await navigator.clipboard.writeText(url);
        showToast('Đã sao chép link! Bạn có thể dán trực tiếp vào Zalo / Messenger.');
      } catch {
        prompt('Sao chép link để gửi qua Zalo:', url);
      }
    });

    // Scroll reveal observer
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
  }

  // ==================== BOOTSTRAP ====================
  async function init() {
    setupEnvelope();
    setupLightboxEvents();
    setupRsvpForm();
    setupUiControls();

    try {
      const endpoint = isPreviewRoute ? '/api/site?preview=1' : '/api/site';
      const res = await fetch(endpoint);
      if (res.ok) {
        const payload = await res.json();
        if (payload.mode === 'preview') {
          $('preview-banner')?.classList.remove('hidden');
          document.body.classList.add('has-preview-banner');
          $('envelope-screen')?.classList.add('hidden');
          document.body.classList.remove('is-locked');
        }
        if (payload.site) renderSite(payload.site);
      } else {
        isStaticMode = true;
      }
    } catch {
      isStaticMode = true;
    }

    if (isStaticMode) {
      try {
        const sRes = await fetch('./site-config.json');
        if (sRes.ok) {
          const site = await sRes.json();
          renderSite(site);
        }
      } catch (e) {
        console.error('Khong the tai site-config.json:', e);
      }
    }

    loadWishes();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
