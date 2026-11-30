'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { trackMemberEvent } from '../lib/visitorTracking';

export default function VisitorTracking() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locationKey = pathname + '?' + searchParams.toString();
  const session = useRef(null);
  const page = useRef(null);
  const sessionRequests = useRef(new Map());

  function accumulate() {
    const current = page.current;
    if (!current) return;
    const now = performance.now();
    if (document.visibilityState === 'visible') current.activeMs += Math.max(0, now - current.lastTick);
    current.lastTick = now;
  }

  function flushEngagement() {
    const current = page.current;
    if (!current) return;
    accumulate();
    const durationMs = Math.min(300000, Math.round(current.activeMs));
    if (session.current?.actorType === 'member' && durationMs > 0) {
      void trackMemberEvent('page_engagement', {}, { pagePath: current.path, durationMs });
    }
    current.activeMs = 0;
    current.lastTick = performance.now();
  }

  function flushPage() {
    if (!page.current) return;
    flushEngagement();
    page.current = null;
  }

  useEffect(() => {
    let cancelled = false;
    async function start() {
      flushPage();
      try {
        let pending = sessionRequests.current.get(locationKey);
        if (!pending) {
          pending = fetch('/api/tracking/session', { method: 'POST', cache: 'no-store' })
            .then(response => {
              if (!response.ok) throw new Error('Session initialization failed');
              return response.json();
            });
          sessionRequests.current.set(locationKey, pending);
          if (sessionRequests.current.size > 8) sessionRequests.current.clear();
          sessionRequests.current.set(pathname, pending);
        }
        const next = await pending;
        if (cancelled) return;
        const isNewSession = session.current?.sessionId !== next.sessionId;
        session.current = next;
        if (next.actorType !== 'member') return;

        const path = window.location.pathname;
        page.current = { path, activeMs: 0, lastTick: performance.now() };
        const attribution = {};
        if (isNewSession) {
          const params = new URLSearchParams(window.location.search);
          const attributionKeys = {
            utm_source: 'utmSource', utm_medium: 'utmMedium', utm_campaign: 'utmCampaign',
            utm_term: 'utmTerm', utm_content: 'utmContent',
          };
          for (const [key, target] of Object.entries(attributionKeys)) {
            const value = params.get(key);
            if (value) attribution[target] = value.slice(0, 100);
          }
          try {
            const referrer = new URL(document.referrer);
            if (referrer.origin !== window.location.origin) attribution.referrerHost = referrer.hostname;
          } catch {}
        }
        void trackMemberEvent('page_view', attribution, { pagePath: path });

        const productMatch = /^\/products\/([^/]+)/.exec(path);
        if (productMatch) void trackMemberEvent('view_item', { productSlug: productMatch[1] }, { pagePath: path });
        const categoryMatch = /^\/categories\/([^/]+)/.exec(path);
        if (categoryMatch) void trackMemberEvent('view_category', { categorySlug: categoryMatch[1] }, { pagePath: path });
        if (path === '/cart') void trackMemberEvent('view_cart', {}, { pagePath: path });
        if (path === '/weekly-basket') void trackMemberEvent('view_weekly_basket', {}, { pagePath: path });
      } catch {
        // Tracking must never interrupt storefront navigation.
      }
    }
    void start();
    return () => { cancelled = true; };
  }, [pathname, locationKey]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushEngagement();
      else if (page.current) page.current.lastTick = performance.now();
    };
    const onPageHide = () => flushPage();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') flushEngagement();
    }, 30000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      flushPage();
    };
  }, []);

  return null;
}
