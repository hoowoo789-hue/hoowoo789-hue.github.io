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
