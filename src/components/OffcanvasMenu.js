'use client';

import { useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import './OffcanvasMenu.css';

export default function OffcanvasMenu({
  open,
  onClose,
  title = 'منو',
  eyebrow = 'ساری‌چین',
  children,
  footer = null,
}) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const closeHandler = useRef(onClose);

  useEffect(() => {
    closeHandler.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeHandler.current?.();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter(element => element.getClientRects().length > 0);
      if (!focusable.length) {
        event.preventDefault();
        closeRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
    };
  }, [open]);

  if (!open) return null;

  return <div className="shared-drawer-backdrop" onMouseDown={event => {
    if (event.target === event.currentTarget) closeHandler.current?.();
  }}>
    <aside ref={panelRef} className="shared-drawer-panel" role="dialog" aria-modal="true"
      aria-labelledby="shared-drawer-title" dir="rtl">
      <header className="shared-drawer-header">
        <div className="shared-drawer-brand">
          <img src="/img/sarichain-logo.svg" alt="" width="104" height="35" />
          <div><small>{eyebrow}</small><h2 id="shared-drawer-title">{title}</h2></div>
        </div>
        <button ref={closeRef} type="button" className="shared-drawer-close"
          aria-label="بستن منو" onClick={() => closeHandler.current?.()}>
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </header>
      <div className="shared-drawer-body">{children}</div>
      {footer && <footer className="shared-drawer-footer">{footer}</footer>}
    </aside>
  </div>;
}
