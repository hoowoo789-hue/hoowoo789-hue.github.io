/* 블로그 공통 스크립트 (모든 페이지: <script src="/assets/affiliate-track.js" defer></script>)
 * 1) 제휴 링크 클릭 추적 (GA4: affiliate_click)
 *    a[rel*="sponsored"] 클릭 시 아고다·트립닷컴·쿠팡 등 파트너, 링크 URL, 페이지 경로를 전송한다.
 * 2) '글자 크게 보기' 토글 (5060 가독성)
 *    header .nav-links 안의 [data-font-toggle] 버튼 → <html class="large-font"> + localStorage 유지.
 */
(function () {
  'use strict';

  function partnerFromUrl(url) {
    var host = '';
    try {
      host = new URL(url, window.location.href).hostname.toLowerCase().replace(/^www\./, '');
    } catch (e) {
      return 'unknown';
    }
    if (/^(.*\.)?agoda\.com$/.test(host)) return 'agoda';
    if (/^(.*\.)?trip\.com$/.test(host)) return 'trip.com';
    if (/^(.*\.)?coupang\.com$/.test(host)) return 'coupang';
    if (/^(.*\.)?booking\.com$/.test(host)) return 'booking.com';
    if (/^(.*\.)?klook\.com$/.test(host)) return 'klook';
    return host || 'unknown';
  }

  function track(anchor) {
    if (!anchor || typeof window.gtag !== 'function') return;
    var url = anchor.href || '';
    window.gtag('event', 'affiliate_click', {
      partner: partnerFromUrl(url),
      link_url: url,
      page_path: window.location.pathname,
      transport_type: 'beacon'
    });
  }

  function findSponsored(event) {
    var node = event.target;
    while (node && node !== document) {
      if (node.tagName === 'A' && node.getAttribute) {
        var rel = (node.getAttribute('rel') || '').toLowerCase();
        if (rel.indexOf('sponsored') !== -1) return node;
        return null;
      }
      node = node.parentNode;
    }
    return null;
  }

  document.addEventListener('click', function (event) {
    track(findSponsored(event));
  }, true);

  document.addEventListener('auxclick', function (event) {
    track(findSponsored(event));
  }, true);
})();

/* 글자 크게 보기 토글 — 선택은 localStorage('tsn-font-size')에 남고,
 * <head>의 짧은 인라인 스크립트가 첫 페인트 전에 같은 클래스를 이미 붙인다.
 */
(function () {
  'use strict';

  var KEY = 'tsn-font-size';
  var root = document.documentElement;

  function isLarge() {
    return root.classList.contains('large-font');
  }

  function sync() {
    var large = isLarge();
    var buttons = document.querySelectorAll('[data-font-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var label = large
        ? (btn.getAttribute('data-label-on') || '글자 보통 A-')
        : (btn.getAttribute('data-label-off') || '글자 크게 A+');
      btn.setAttribute('aria-pressed', large ? 'true' : 'false');
      if (btn.textContent !== label) btn.textContent = label;
    }
  }

  function setLarge(large) {
    root.classList.toggle('large-font', large);
    try {
      if (large) window.localStorage.setItem(KEY, 'large');
      else window.localStorage.removeItem(KEY);
    } catch (e) {
      /* 저장이 막힌 환경(사생활 보호 모드 등)에서는 이번 방문에만 적용 */
    }
    sync();
  }

  function onClick(event) {
    var node = event.target;
    while (node && node !== document) {
      if (node.nodeType === 1 && node.hasAttribute && node.hasAttribute('data-font-toggle')) {
        event.preventDefault();
        setLarge(!isLarge());
        return;
      }
      node = node.parentNode;
    }
  }

  document.addEventListener('click', onClick);
  sync();
})();

/* 내부 가이드 클릭 추적 (GA4: guide_click) — 홈 직행 카드(.quick-pick), 글 목록(.post-card a),
 * 관련 가이드(.related-guide a)에서 같은 사이트(http/https) 내부 글로 이동하는 클릭만 보낸다.
 * 제휴 링크(rel 에 sponsored 포함)는 affiliate_click 이 담당하므로 건너뛴다.
 */
(function () {
  'use strict';

  function guideLocation(anchor) {
    if (!anchor.closest) return null;
    if (anchor.closest('.quick-pick')) return 'quick_pick';
    if (anchor.closest('.post-card')) return 'post_card';
    if (anchor.closest('.related-guide')) return 'related_guide';
    return null;
  }

  function trackGuide(event) {
    if (typeof window.gtag !== 'function') return;
    var node = event.target;
    var anchor = null;
    while (node && node !== document) {
      if (node.tagName === 'A' && node.getAttribute) {
        anchor = node;
        break;
      }
      node = node.parentNode;
    }
    if (!anchor) return;
    var rel = (anchor.getAttribute('rel') || '').toLowerCase();
    if (rel.indexOf('sponsored') !== -1) return;
    var location = guideLocation(anchor);
    if (!location) return;
    var url;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch (e) {
      return;
    }
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.host !== window.location.host) return;
    window.gtag('event', 'guide_click', {
      location: location,
      link_path: url.pathname,
      from_path: window.location.pathname,
      transport_type: 'beacon'
    });
  }

  document.addEventListener('click', trackGuide);
  document.addEventListener('auxclick', trackGuide);
})();

/* 목차 클릭 추적 (GA4: toc_click) — nav.toc-box 안 앵커를 누르면 이동 대상 id를 보낸다.
 * 2027-01-01 체류시간 강화 시범: 목차에서 어느 절이 많이 눌리는지 확인용.
 */
(function () {
  'use strict';

  function findAnchor(node) {
    while (node && node !== document) {
      if (node.nodeType === 1 && node.tagName === 'A') return node;
      node = node.parentNode;
    }
    return null;
  }

  function trackToc(event) {
    var anchor = findAnchor(event.target);
    if (!anchor || !anchor.closest || !anchor.closest('.toc-box')) return;
    if (typeof window.gtag !== 'function') return;
    var href = anchor.getAttribute('href') || '';
    var targetId = href.charAt(0) === '#' ? href.slice(1) : '';
    window.gtag('event', 'toc_click', {
      target_id: targetId,
      from_path: window.location.pathname,
      transport_type: 'beacon'
    });
  }

  document.addEventListener('click', trackToc);
})();

/* 가족 공유 / 3줄 요약 복사 (GA4: share_click) — [data-share-copy] 버튼.
 * 모바일 등 navigator.share 지원 환경은 네이티브 공유(취소 AbortError는 조용히 종료),
 * 데스크톱·미지원 환경은 클립보드 복사(실패 시 textarea + execCommand 폴백) 후
 * 같은 .share-box 안의 .share-status에 4초간 완료 문구를 보여준다.
 */
(function () {
  'use strict';

  var MSG_KO = '복사됐어요! 가족 카톡방에 붙여넣기 하세요.';
  var MSG_EN = 'Copied! Paste it into your family chat.';
  var MSG_FAIL_KO = '복사가 안 됐어요. 내용을 길게 눌러 직접 복사해 주세요.';
  var MSG_FAIL_EN = 'Could not copy. Press and hold the text to copy it.';

  function isEnglish() {
    return (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  }

  /* 데스크톱 Chrome도 navigator.share가 있지만 공유 대상이 없으면 AbortError로 끝난다.
   * 터치 기기(모바일·태블릿)에서만 네이티브 공유를 쓰고, 데스크톱은 클립보드 복사로 바로 간다.
   */
  function prefersNativeShare() {
    if (typeof navigator.share !== 'function') return false;
    var ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
    return ('ontouchstart' in window) && navigator.maxTouchPoints > 0;
  }

  function canonicalUrl() {
    var link = document.querySelector('link[rel="canonical"]');
    if (link && link.href) return link.href;
    return window.location.href.split('#')[0];
  }

  function shareText(btn) {
    var text = btn.getAttribute('data-share-text');
    if (text) return text;
    return document.title + '\n' + canonicalUrl();
  }

  function statusNode(btn) {
    var box = btn.closest ? btn.closest('.share-box') : null;
    if (!box) return null;
    return box.querySelector('.share-status');
  }

  function showStatus(btn, message) {
    var node = statusNode(btn);
    if (!node) return;
    node.textContent = message;
    if (node._shareTimer) window.clearTimeout(node._shareTimer);
    node._shareTimer = window.setTimeout(function () { node.textContent = ''; }, 4000);
  }

  function trackShare(method) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'share_click', {
      method: method,
      page_path: window.location.pathname,
      transport_type: 'beacon'
    });
  }

  function fallbackCopy(fullText) {
    var area = document.createElement('textarea');
    area.value = fullText;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.left = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function copyText(btn, fullText) {
    var done = isEnglish() ? MSG_EN : MSG_KO;
    var fail = isEnglish() ? MSG_FAIL_EN : MSG_FAIL_KO;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(fullText).then(function () {
        trackShare('clipboard');
        showStatus(btn, done);
      }, function () {
        if (fallbackCopy(fullText)) {
          trackShare('clipboard');
          showStatus(btn, done);
        } else {
          showStatus(btn, fail);
        }
      });
    } else if (fallbackCopy(fullText)) {
      trackShare('clipboard');
      showStatus(btn, done);
    } else {
      showStatus(btn, fail);
    }
  }

  function findShareButton(node) {
    while (node && node !== document) {
      if (node.nodeType === 1 && node.hasAttribute && node.hasAttribute('data-share-copy')) return node;
      node = node.parentNode;
    }
    return null;
  }

  document.addEventListener('click', function (event) {
    var btn = findShareButton(event.target);
    if (!btn) return;
    event.preventDefault();
    var text = shareText(btn);
    var url = canonicalUrl();
    if (prefersNativeShare()) {
      navigator.share({ title: document.title, text: text, url: url }).then(function () {
        trackShare('web_share');
      }, function (err) {
        if (err && err.name === 'AbortError') return;
        copyText(btn, text);
      });
    } else {
      copyText(btn, text);
    }
  });
})();
