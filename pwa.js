/* Makes Frantech Ajo installable: manifest, icons, service worker and the install prompt. */
(function () {
  const head = document.head;
  const add = (tag, attrs) => { const el = document.createElement(tag); Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k])); head.appendChild(el); };
  const has = sel => !!document.querySelector(sel);

  if (!has('link[rel="manifest"]')) add('link', { rel: 'manifest', href: '/manifest.webmanifest' });
  if (!has('link[rel="apple-touch-icon"]')) add('link', { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' });
  if (!has('link[rel="icon"]')) add('link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/icons/favicon-32.png' });
  if (!has('meta[name="theme-color"]')) add('meta', { name: 'theme-color', content: '#ffffff' });
  if (!has('meta[name="apple-mobile-web-app-capable"]')) {
    add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
    add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
    add('meta', { name: 'apple-mobile-web-app-title', content: 'Frantech' });
    add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' });
  }

  const ua = navigator.userAgent;
  const PWA = {
    ev: null,
    standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    ios: /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    nudge() { return !this.standalone && (!!this.ev || this.ios) && !localStorage.getItem('frantech_install_dismissed'); },
    async install() { if (!this.ev) return 'unavailable'; this.ev.prompt(); const r = await this.ev.userChoice; this.ev = null; return r.outcome; }
  };
  window.PWA = PWA;

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA.ev = e; window.dispatchEvent(new Event('pwa-ready')); });
  window.addEventListener('appinstalled', () => { PWA.ev = null; PWA.standalone = true; window.dispatchEvent(new Event('pwa-installed')); });

  if ('serviceWorker' in navigator) {
    const reg = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
    document.readyState === 'complete' ? reg() : window.addEventListener('load', reg);
  }
  window.dispatchEvent(new Event('pwa-loaded'));
})();
