(function () {
  var globalCfg = window.ERGOO_GLOBAL || {};
  var products = window.ERGOO_PRODUCTS || {};
  var sku = document.body.getAttribute('data-sku');
  var product = products[sku];

  if (!product) {
    return;
  }

  var state = {
    variantIndex: 0,
    mediaIndex: 0,
    reviewFilter: 'all',
    lightboxItems: [],
    lightboxIndex: 0
  };

  function formatRM(num) {
    return 'RM ' + Number(num).toFixed(2);
  }

  function makePlaceholderSvg(title, subtitle) {
    var safeTitle = String(title || 'Slot Media').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var safeSub = String(subtitle || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">' +
      '<rect width="800" height="800" fill="#F4F1EC"/>' +
      '<rect x="44" y="44" width="712" height="712" rx="20" fill="#F9F7F2" stroke="#DDD3C7" stroke-width="4" stroke-dasharray="14 10"/>' +
      '<rect x="290" y="210" width="220" height="220" rx="16" fill="#705A4F" opacity="0.12"/>' +
      '<rect x="322" y="242" width="156" height="156" rx="10" fill="none" stroke="#C5A059" stroke-width="6"/>' +
      '<text x="400" y="330" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="700" fill="#44352D">ERGOO MEDIA</text>' +
      '<text x="400" y="495" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="700" fill="#44352D">' + safeTitle + '</text>' +
      '<text x="400" y="538" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#705A4F">' + safeSub + '</text>' +
      '<text x="400" y="595" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#6E655F">Drop file di folder aset untuk ganti otomatis</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function applyImageWithFallback(imgEl, item) {
    imgEl.onerror = function () {
      imgEl.onerror = null;
      imgEl.src = makePlaceholderSvg(item.label, item.hintFile || '');
      imgEl.dataset.fallbackSrc = imgEl.src;
    };
    imgEl.src = item.src;
    imgEl.alt = item.label || product.shortName;
  }

  function buildWhatsAppUrl(variant, intent) {
    var compactSize = String(variant.label || '')
      .replace(/\s*[×x]\s*/gi, 'x')
      .replace(/\s+/g, '');
    var message =
      intent === 'order'
        ? 'Hi ERGOO, nak order Khat ' + product.shortName + ' saiz ' + compactSize + '. Boleh proses?'
        : 'Hi ERGOO, nak tanya Khat ' + product.shortName + ' saiz ' + compactSize + '. Boleh bantu?';

    if (message.length > 80) {
      message =
        'Hi ERGOO, nak ' +
        (intent === 'order' ? 'order ' : 'tanya ') +
        product.shortName +
        ' ' +
        compactSize +
        '.';
    }

    return 'https://wa.me/' + globalCfg.whatsappNumber + '?text=' + encodeURIComponent(message);
  }

  function initMetaPixel() {
    if (!globalCfg.metaPixelId) {
      return;
    }
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    window.fbq('init', globalCfg.metaPixelId);
    window.fbq('track', 'PageView');

    var v = product.variants[state.variantIndex];
    window.fbq('track', 'ViewContent', {
      content_ids: [v.code],
      content_name: product.shortName,
      content_type: 'product',
      currency: 'MYR',
      value: v.price
    });
  }

  function trackWhatsAppClick(intent) {
    if (!globalCfg.metaPixelId || typeof window.fbq !== 'function') {
      return;
    }
    var v = product.variants[state.variantIndex];
    var payload = {
      content_ids: [v.code],
      content_name: product.shortName + ' - ' + v.label,
      content_category: intent === 'order' ? 'wa_order' : 'wa_tanya',
      currency: 'MYR',
      value: v.price
    };
    window.fbq('track', 'Contact', payload);
    window.fbq('track', 'Lead', payload);
  }

  function renderGallery() {
    var stage = document.getElementById('gallery-stage');
    var mainImg = document.getElementById('gallery-main-img');
    var mainVideo = document.getElementById('gallery-main-video');
    var counterEl = document.getElementById('gallery-counter');
    var thumbsEl = document.getElementById('gallery-thumbs');
    var items = product.media || [];

    if (!items.length || !mainImg) {
      return;
    }

    if (!mainVideo && stage) {
      mainVideo = document.createElement('video');
      mainVideo.id = 'gallery-main-video';
      mainVideo.controls = true;
      mainVideo.playsInline = true;
      mainVideo.setAttribute('playsinline', '');
      mainVideo.preload = 'none';
      mainVideo.style.display = 'none';
      mainVideo.addEventListener('click', function (e) {
        e.stopPropagation();
      });
      stage.insertBefore(mainVideo, document.getElementById('gallery-prev'));
    }

    var current = items[state.mediaIndex];
    if (current.type === 'video' && mainVideo) {
      mainImg.style.display = 'none';
      mainVideo.style.display = 'block';
      mainVideo.poster = current.poster || current.src || '';
      if (mainVideo.getAttribute('data-src') !== current.videoSrc) {
        mainVideo.setAttribute('data-src', current.videoSrc || '');
        mainVideo.src = current.videoSrc || '';
      }
    } else {
      if (mainVideo) {
        if (!mainVideo.paused) mainVideo.pause();
        mainVideo.style.display = 'none';
      }
      mainImg.style.display = 'block';
      applyImageWithFallback(mainImg, current);
    }
    counterEl.textContent = state.mediaIndex + 1 + ' / ' + items.length;

    thumbsEl.innerHTML = '';
    items.forEach(function (item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'thumb-btn' + (idx === state.mediaIndex ? ' active' : '');
      btn.setAttribute('aria-label', item.label || 'Media ' + (idx + 1));

      var img = document.createElement('img');
      applyImageWithFallback(img, item);
      btn.appendChild(img);

      if (item.type === 'video') {
        var tag = document.createElement('span');
        tag.className = 'thumb-tag';
        tag.textContent = '▶ Video';
        btn.appendChild(tag);
      }

      btn.addEventListener('click', function () {
        state.mediaIndex = idx;
        renderGallery();
      });

      thumbsEl.appendChild(btn);
    });

    var activeThumb = thumbsEl.querySelector('.thumb-btn.active');
    if (activeThumb) {
      var targetLeft = activeThumb.offsetLeft - thumbsEl.clientWidth / 2 + activeThumb.clientWidth / 2;
      thumbsEl.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }

  function renderVariantSection() {
    var gridEl = document.getElementById('variant-grid');
    if (!gridEl) return;
    gridEl.innerHTML = '';

    product.variants.forEach(function (v, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'size-chip' + (idx === state.variantIndex ? ' active' : '');

      var lbl = document.createElement('span');
      lbl.className = 'size-chip-label';
      lbl.textContent = v.label;

      btn.appendChild(lbl);

      if (globalCfg.showPrice === true) {
        var prc = document.createElement('span');
        prc.className = 'size-chip-price';
        prc.textContent = formatRM(v.price);
        btn.appendChild(prc);
      } else {
        var codeSpan = document.createElement('span');
        codeSpan.className = 'size-chip-code';
        codeSpan.textContent = v.code;
        btn.appendChild(codeSpan);
      }

      btn.addEventListener('click', function () {
        state.variantIndex = idx;
        if (
          typeof v.mediaIndex === 'number' &&
          v.mediaIndex >= 0 &&
          v.mediaIndex < (product.media || []).length
        ) {
          state.mediaIndex = v.mediaIndex;
          renderGallery();
        }
        updateDynamicState();
      });

      gridEl.appendChild(btn);
    });
  }

  function updateDynamicState() {
    var v = product.variants[state.variantIndex];

    var priceCurrentEl = document.getElementById('price-current');
    if (priceCurrentEl) priceCurrentEl.textContent = formatRM(v.price);
    var priceOrigEl = document.getElementById('price-original');
    if (priceOrigEl) priceOrigEl.textContent = formatRM(v.originalPrice);
    var badgeDiscEl = document.getElementById('badge-discount');
    if (badgeDiscEl) badgeDiscEl.textContent = '-' + v.discountPct + '%';

    document.getElementById('variant-meta').textContent =
      'Pilihan anda: ' + v.label + ' (' + v.code + ') · Berat Paket: ' + v.weightKg + ' kg';

    document.getElementById('spec-size').textContent = v.label + ' (Saiz Paket: ' + v.packageSize + ')';
    document.getElementById('spec-weight').textContent = v.weightKg + ' kg';

    var stickyPriceEl = document.getElementById('sticky-price');
    if (stickyPriceEl) stickyPriceEl.textContent = formatRM(v.price);
    document.getElementById('sticky-variant').textContent = 'Pilihan: ' + v.label + ' · ' + v.code;

    var waLinks = document.querySelectorAll('.js-wa-cta');
    waLinks.forEach(function (el) {
      var intent = el.getAttribute('data-wa-intent') || 'tanya';
      el.setAttribute('href', buildWhatsAppUrl(v, intent));
    });

    renderVariantSection();
  }

  function getInitials(name, fallback) {
    if (fallback) return fallback;
    var parts = String(name || 'ER').trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return String(name || 'ER').slice(0, 2).toUpperCase();
  }

  function renderReviews() {
    var listEl = document.getElementById('review-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    var allReviews = product.reviews || [];
    var filtered = allReviews.filter(function (rev) {
      if (state.reviewFilter === 'media') {
        return rev.photos && rev.photos.length > 0;
      }
      return true;
    });

    if (!filtered.length) {
      var empty = document.createElement('div');
      empty.className = 'review-empty';
      empty.textContent = 'Belum ada ulasan dengan media untuk penapis ini.';
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach(function (rev) {
      var card = document.createElement('article');
      card.className = 'review-card';

      var top = document.createElement('div');
      top.className = 'review-top';

      var authorWrap = document.createElement('div');
      authorWrap.className = 'review-author-wrap';

      var avatar = document.createElement('div');
      avatar.className = 'review-avatar';
      avatar.textContent = getInitials(rev.user, rev.initials);

      var infoCol = document.createElement('div');
      var userSpan = document.createElement('span');
      userSpan.className = 'review-user';
      userSpan.textContent = rev.user;

      var starsLine = document.createElement('div');
      starsLine.className = 'review-stars-line';

      var starSpan = document.createElement('span');
      starSpan.className = 'review-stars';
      starSpan.textContent = rev.stars || '★★★★★';

      var varTag = document.createElement('span');
      varTag.className = 'review-variant-tag';
      varTag.textContent = rev.variant ? '· ' + rev.variant : '';

      starsLine.appendChild(starSpan);
      starsLine.appendChild(varTag);
      infoCol.appendChild(userSpan);
      infoCol.appendChild(starsLine);

      authorWrap.appendChild(avatar);
      authorWrap.appendChild(infoCol);

      var meta = document.createElement('span');
      meta.className = 'review-meta';
      meta.textContent = rev.dateOrSource || rev.source || '';

      top.appendChild(authorWrap);
      top.appendChild(meta);
      card.appendChild(top);

      if (rev.quote) {
        var quote = document.createElement('p');
        quote.className = 'review-text';
        quote.textContent = rev.quote;
        card.appendChild(quote);
      }

      if (rev.photos && rev.photos.length) {
        var photosWrap = document.createElement('div');
        photosWrap.className = 'review-photos';

        rev.photos.forEach(function (p, pIdx) {
          var pBtn = document.createElement('button');
          pBtn.type = 'button';
          pBtn.className = 'review-photo-btn';
          var pImg = document.createElement('img');
          applyImageWithFallback(pImg, p);
          pBtn.appendChild(pImg);

          pBtn.addEventListener('click', function () {
            openLightbox(rev.photos, pIdx);
          });
          photosWrap.appendChild(pBtn);
        });
        card.appendChild(photosWrap);
      }

      listEl.appendChild(card);
    });
  }

  function renderLightboxSlide() {
    var items = state.lightboxItems;
    if (!items.length) return;
    var item = items[state.lightboxIndex];
    var img = document.getElementById('lightbox-img');
    var cap = document.getElementById('lightbox-caption');
    var cnt = document.getElementById('lightbox-counter');
    var prevBtn = document.getElementById('lightbox-prev');
    var nextBtn = document.getElementById('lightbox-next');

    applyImageWithFallback(img, item);
    cap.textContent = item.label || '';
    cnt.textContent = items.length > 1 ? state.lightboxIndex + 1 + ' / ' + items.length : '';

    var hideNav = items.length <= 1;
    prevBtn.classList.toggle('hidden', hideNav);
    nextBtn.classList.toggle('hidden', hideNav);
  }

  function openLightbox(items, startIndex) {
    var modal = document.getElementById('lightbox-modal');
    state.lightboxItems = items || [];
    state.lightboxIndex = startIndex || 0;
    renderLightboxSlide();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    var modal = document.getElementById('lightbox-modal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function stepLightbox(delta) {
    var total = state.lightboxItems.length;
    if (total <= 1) return;
    state.lightboxIndex = (state.lightboxIndex + delta + total) % total;
    renderLightboxSlide();
  }

  function stepGallery(delta) {
    var total = product.media.length;
    if (total <= 1) return;
    state.mediaIndex = (state.mediaIndex + delta + total) % total;
    renderGallery();
  }

  function attachSwipe(el, onSwipeLeft, onSwipeRight) {
    var startX = 0;
    var startY = 0;
    var active = false;

    el.addEventListener(
      'touchstart',
      function (e) {
        if (!e.touches || e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        active = true;
      },
      { passive: true }
    );

    el.addEventListener(
      'touchend',
      function (e) {
        if (!active || !e.changedTouches || !e.changedTouches.length) return;
        active = false;
        var dx = e.changedTouches[0].clientX - startX;
        var dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          el.dataset.justSwiped = '1';
          setTimeout(function () {
            delete el.dataset.justSwiped;
          }, 300);
          if (dx < 0) {
            onSwipeLeft();
          } else {
            onSwipeRight();
          }
        }
      },
      { passive: true }
    );
  }

  function bindEvents() {
    var galleryStage = document.getElementById('gallery-stage');
    var lightboxModal = document.getElementById('lightbox-modal');

    document.getElementById('gallery-prev').addEventListener('click', function (e) {
      e.stopPropagation();
      stepGallery(-1);
    });

    document.getElementById('gallery-next').addEventListener('click', function (e) {
      e.stopPropagation();
      stepGallery(1);
    });

    galleryStage.addEventListener('click', function () {
      if (galleryStage.dataset.justSwiped) return;
      if (product.media[state.mediaIndex] && product.media[state.mediaIndex].type === 'video') return;
      openLightbox(product.media, state.mediaIndex);
    });

    attachSwipe(
      galleryStage,
      function () {
        stepGallery(1);
      },
      function () {
        stepGallery(-1);
      }
    );

    attachSwipe(
      lightboxModal,
      function () {
        stepLightbox(1);
      },
      function () {
        stepLightbox(-1);
      }
    );

    document.getElementById('lightbox-prev').addEventListener('click', function (e) {
      e.stopPropagation();
      stepLightbox(-1);
    });

    document.getElementById('lightbox-next').addEventListener('click', function (e) {
      e.stopPropagation();
      stepLightbox(1);
    });

    document.querySelectorAll('.info-tab-btn').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        var targetId = tabBtn.getAttribute('data-tab');
        document.querySelectorAll('.info-tab-btn').forEach(function (b) {
          var isMatch = b === tabBtn;
          b.classList.toggle('active', isMatch);
          b.setAttribute('aria-selected', isMatch ? 'true' : 'false');
        });
        document.querySelectorAll('.tab-panel').forEach(function (panel) {
          panel.classList.toggle('active', panel.id === targetId);
        });
      });
    });

    document.querySelectorAll('.review-filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.reviewFilter = btn.getAttribute('data-filter') || 'all';
        document.querySelectorAll('.review-filter-btn').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        renderReviews();
      });
    });

    var toggleDescBtn = document.getElementById('btn-toggle-desc');
    var fullDescEl = document.getElementById('desc-full');
    toggleDescBtn.addEventListener('click', function () {
      var isOpen = fullDescEl.classList.toggle('open');
      toggleDescBtn.textContent = isOpen ? 'Tutup Penerangan ▴' : 'Lihat Penerangan Penuh ▾';
    });

    document.querySelectorAll('.faq-question').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.faq-item');
        var isOpen = item.classList.toggle('open');
        btn.querySelector('.faq-icon').textContent = isOpen ? '−' : '+';
      });
    });

    document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
    document.getElementById('lightbox-modal').addEventListener('click', function (e) {
      if (e.target.id === 'lightbox-modal') {
        closeLightbox();
      }
    });

    var shippingModal = document.getElementById('shipping-modal');
    function closeShipping() {
      shippingModal.classList.remove('open');
      shippingModal.setAttribute('aria-hidden', 'true');
    }
    document.getElementById('btn-open-shipping').addEventListener('click', function () {
      shippingModal.classList.add('open');
      shippingModal.setAttribute('aria-hidden', 'false');
    });
    document.getElementById('shipping-close').addEventListener('click', closeShipping);
    document.getElementById('shipping-done').addEventListener('click', closeShipping);
    shippingModal.addEventListener('click', function (e) {
      if (e.target.id === 'shipping-modal') {
        closeShipping();
      }
    });

    var warrantyModal = document.getElementById('warranty-modal');
    function closeWarranty() {
      warrantyModal.classList.remove('open');
      warrantyModal.setAttribute('aria-hidden', 'true');
    }
    document.getElementById('btn-open-warranty').addEventListener('click', function () {
      warrantyModal.classList.add('open');
      warrantyModal.setAttribute('aria-hidden', 'false');
    });
    document.getElementById('warranty-close').addEventListener('click', closeWarranty);
    document.getElementById('warranty-done').addEventListener('click', closeWarranty);
    warrantyModal.addEventListener('click', function (e) {
      if (e.target.id === 'warranty-modal') {
        closeWarranty();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeLightbox();
        closeWarranty();
        closeShipping();
        return;
      }
      var modalOpen = document.getElementById('lightbox-modal').classList.contains('open');
      if (!modalOpen) return;
      if (e.key === 'ArrowLeft') {
        stepLightbox(-1);
      } else if (e.key === 'ArrowRight') {
        stepLightbox(1);
      }
    });

    document.querySelectorAll('.js-wa-cta').forEach(function (btn) {
      btn.addEventListener('click', function () {
        trackWhatsAppClick(btn.getAttribute('data-wa-intent') || 'tanya');
      });
    });
  }

  function hydrateStaticContent() {
    document.title = product.title + ' | ERGOO Malaysia';
    document.getElementById('product-title').textContent = product.title;
    document.getElementById('product-hook').textContent = product.hook;
    document.getElementById('rating-text').textContent =
      product.rating + ' (' + product.reviewCount + ')  |  ' + product.soldCount;
    var numericScore = /^[0-9.]+$/.test(String(product.rating)) ? product.rating : '5.0';
    document.getElementById('review-score-big').textContent = numericScore;
    document.getElementById('review-summary-count').textContent =
      'Berdasarkan ' + product.reviewCount + ' · Sumber: Shopee';

    document.getElementById('desc-short').textContent = product.descShort;
    var descList = document.getElementById('desc-points');
    descList.innerHTML = '';
    product.descPoints.forEach(function (pt) {
      var li = document.createElement('li');
      li.textContent = pt;
      descList.appendChild(li);
    });

    document.getElementById('spec-material').textContent = product.specs.material;
    document.getElementById('spec-thickness').textContent = product.specs.thickness;
    document.getElementById('spec-finishing').textContent = product.specs.finishing;
    document.getElementById('spec-mounting').textContent = product.specs.mounting;
    document.getElementById('spec-packaging').textContent = product.specs.packaging;
    document.getElementById('spec-shipping').textContent = product.specs.shipping;

    var opt = globalCfg.warrantyOption || 'B';
    document.getElementById('faq-warranty-answer').textContent = globalCfg.warrantyText[opt];
  }

  hydrateStaticContent();
  renderGallery();
  updateDynamicState();
  renderReviews();
  bindEvents();
  initMetaPixel();
})();
