'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft, faBorderAll, faBox, faBuilding, faBullhorn,
  faClipboardCheck, faClipboardList, faHeadset,
  faLeaf, faMessage, faRightFromBracket, faStore, faTruckFast,
  faTruckRampBox, faUserPen, faWallet,
} from '@fortawesome/free-solid-svg-icons';
import { leaveWorkspace } from '../../app/(workspace)/partners/actions';
import { partnerHref } from './workspaceSections';
import OffcanvasMenu from '../OffcanvasMenu';
import '../MobileSiteMenu.css';
import './PartnerMobileMenu.css';

const icons = {
  grid: faBorderAll, orders: faClipboardList, fulfillment: faTruckFast,
  logistics: faTruckRampBox, products: faBox, wallet: faWallet,
  bulletin: faBullhorn, activities: faClipboardCheck, orchards: faLeaf,
  advisory: faMessage, profile: faUserPen, inspections: faClipboardCheck,
};
const number = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 });

export default function PartnerMobileMenu({ profile = {}, sections = [], activeSection = 'overview' }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const balance = profile.currencyPreference === 'IRR' && profile.equivalentRial != null
    ? number.format(profile.equivalentRial) + ' ریال'
    : number.format(profile.karshaBalance ?? 0) + ' کارسا';

  return <div className="partner-dash-mobile-menu">
    <button type="button" className="shared-menu-trigger partner-mobile-menu-trigger"
      aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
      <FontAwesomeIcon icon={faBorderAll} />
      <span>منوی پنل</span>
      <span className="partner-mobile-menu-current">{sections.find(item => item.key === activeSection)?.label || 'داشبورد'}</span>
    </button>
    <OffcanvasMenu open={open} onClose={close} title="میز کار همکاران" eyebrow="فضای همکاری ساری‌چین"
      footer={<form action={leaveWorkspace} className="partner-mobile-menu-logout">
        <button type="submit"><FontAwesomeIcon icon={faRightFromBracket} /> خروج از حساب</button>
      </form>}>
      <div className="partner-mobile-menu-content">
        <section className="partner-mobile-menu-profile">
          <span className="partner-mobile-menu-avatar">{profile.fullName?.trim().slice(0, 1) || 'س'}</span>
          <div><strong>{profile.fullName || 'همکار ساری‌چین'}</strong><small>حساب همکار</small></div>
        </section>

        <Link className="partner-mobile-menu-wallet" href={partnerHref('wallet')} onClick={close}>
          <span><FontAwesomeIcon icon={faWallet} /> مانده حساب</span>
          <strong>{balance}</strong>
        </Link>

        <section className="shared-menu-section">
          <h3>بخش‌های پنل همکاری</h3>
          <nav aria-label="بخش‌های پنل همکاری">
            {sections.map(item => <Link key={item.key} href={partnerHref(item.key)} onClick={close}
              aria-current={activeSection === item.key ? 'page' : undefined}>
              <span className="shared-menu-link-icon"><FontAwesomeIcon icon={icons[item.icon] || faBorderAll} /></span>
              <span>{item.label}</span>
              {item.count > 0
                ? <b className="partner-mobile-menu-count">{number.format(item.count)}</b>
                : <span className="shared-menu-link-arrow"><FontAwesomeIcon icon={faArrowLeft} /></span>}
            </Link>)}
          </nav>
        </section>

        <section className="shared-menu-section">
          <h3>دسترسی سریع به سایت</h3>
          <nav aria-label="دسترسی سریع به سایت">
            <Link href="/categories" onClick={close}>
              <span className="shared-menu-link-icon"><FontAwesomeIcon icon={faBox} /></span><span>بازار محصولات</span><span className="shared-menu-link-arrow"><FontAwesomeIcon icon={faArrowLeft} /></span>
            </Link>
            <Link href="/suppliers" onClick={close}>
              <span className="shared-menu-link-icon"><FontAwesomeIcon icon={faStore} /></span><span>تولیدکنندگان</span><span className="shared-menu-link-arrow"><FontAwesomeIcon icon={faArrowLeft} /></span>
            </Link>
            <Link href="/pilot" onClick={close}>
              <span className="shared-menu-link-icon"><FontAwesomeIcon icon={faLeaf} /></span><span>راهکارهای کشاورزی</span><span className="shared-menu-link-arrow"><FontAwesomeIcon icon={faArrowLeft} /></span>
            </Link>
            <Link href="/pilot" onClick={close}>
              <span className="shared-menu-link-icon"><FontAwesomeIcon icon={faClipboardCheck} /></span><span>راهنما و آموزش</span><span className="shared-menu-link-arrow"><FontAwesomeIcon icon={faArrowLeft} /></span>
            </Link>
            <Link href="/support" onClick={close}>
              <span className="shared-menu-link-icon"><FontAwesomeIcon icon={faHeadset} /></span><span>پشتیبانی</span><span className="shared-menu-link-arrow"><FontAwesomeIcon icon={faArrowLeft} /></span>
            </Link>
            <Link href="/partners" onClick={close}>
              <span className="shared-menu-link-icon"><FontAwesomeIcon icon={faBuilding} /></span><span>همکاری با ساری‌چین</span><span className="shared-menu-link-arrow"><FontAwesomeIcon icon={faArrowLeft} /></span>
            </Link>
          </nav>
        </section>
      </div>
    </OffcanvasMenu>
  </div>;
}
