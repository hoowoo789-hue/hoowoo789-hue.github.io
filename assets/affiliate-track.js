/* 제휴 링크 클릭 추적 (GA4: affiliate_click)
 * a[rel*="sponsored"] 클릭 시 아고다·트립닷컴·쿠팡 등 파트너, 링크 URL, 페이지 경로를 전송한다.
 * 모든 페이지에서 공통으로 사용: <script src="/assets/affiliate-track.js" defer></script>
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
      page_path: window.location.pathname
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
