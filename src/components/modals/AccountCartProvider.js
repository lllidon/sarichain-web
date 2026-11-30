'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cartCookie, cartLineId } from '../Products/cartData';
import { trackMemberEvent } from '../../lib/visitorTracking';

const AccountCartContext = createContext(null);

export function AccountCartProvider({ initial, children }) {
  const [current, setCurrent] = useState(initial);
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(false);
  const queue = useRef(Promise.resolve());
  const accept = useCallback(snapshot => {
    setCurrent(active => !active || snapshot.revision >= active.revision ? snapshot : active);
  }, []);

  useEffect(() => {
    if (initial) accept(initial);
    else setCurrent(null);
  }, [initial, accept]);

  const request = useCallback((method = 'GET', op, payload) => {
    setPending(count => count + 1);
    const task = queue.current.then(async () => {
      try {
        const response = await fetch('/api/account-cart' + (op ? '?op=' + op : ''), {
          method, cache: 'no-store', signal: AbortSignal.timeout(12000),
          ...(payload && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
        });
        const snapshot = await response.json();
        if (!response.ok) throw Object.assign(new Error(typeof snapshot.message === 'string'
          ? snapshot.message : response.status === 401 ? 'برای ادامه دوباره وارد حساب شوید.' : 'به‌روزرسانی سبد انجام نشد.'), { status: response.status });
        accept(snapshot);
        if (method === 'DELETE') {
          void trackMemberEvent('cart_clear', { cartType: 'regular' });
        } else if (method === 'POST' && op === 'items' && payload?.productId) {
          const operation = payload.operation;
          const line = snapshot.items?.find(item => item.productId === payload.productId &&
            (item.unitId ?? 'unit') === (payload.unitId ?? 'unit') &&
            (item.offerId ?? '') === (payload.offerId ?? ''));
          const eventName = operation === 'add' ? 'cart_add'
            : operation === 'reduce' ? (line ? 'cart_reduce' : 'cart_remove')
            : operation === 'set' && payload.quantity === 0 ? 'cart_remove'
            : 'cart_quantity_change';
          void trackMemberEvent(eventName, {
            productId: payload.productId, offerId: payload.offerId, unitId: payload.unitId,
            quantity: line?.quantity ?? payload.quantity, cartType: 'regular',
          });
        }
        setFailed(false);
        return snapshot;
      } catch (error) {
        setFailed(true);
        throw error;
      } finally {
        setPending(count => count - 1);
      }
    });
    queue.current = task.catch(() => {});
    return task;
  }, [accept]);

  const signedIn = Boolean(initial);
  useEffect(() => {
    if (!signedIn) return;
    const refresh = async () => {
      try {
        if (document.cookie.split('; ').some(cookie => cookie.startsWith(cartCookie + '=') && cookie !== cartCookie + '=')) {
          await request('POST', 'merge');
        } else {
          await request();
        }
        try { localStorage.removeItem('sarichain-catalog-cart'); } catch {}
      } catch {
        // Preserve the guest cart and allow retry after reconnecting.
      }
    };
    const onVisible = () => { if (!document.hidden) void refresh(); };
    void refresh();
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [signedIn, request]);

  const value = useMemo(() => signedIn && current ? {
    ...current, pending: pending > 0, failed, request,
    items: current.items.map(line => ({ ...line, packId: line.unitId, id: cartLineId(line.productId, line.unitId, line.offerId) })),
  } : null, [signedIn, current, failed, pending, request]);

  return <AccountCartContext.Provider value={value}>{children}</AccountCartContext.Provider>;
}

export function useAccountCart() {
  return useContext(AccountCartContext);
}
