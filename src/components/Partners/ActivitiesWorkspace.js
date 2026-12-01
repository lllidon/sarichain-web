'use client';

import { Component, useState } from 'react';
import Link from 'next/link';
import TransportBulletin from './TransportBulletin';
import InspectionOpportunitiesBoard from './InspectionOpportunitiesBoard';
import { partnerHref } from './workspaceSections';
import './ActivitiesWorkspace.css';

const serviceLabels = {
  warehouse: 'انبارداری',
  harvest: 'برداشت محصول',
  labor: 'نیروی کار',
  other: 'سایر خدمات',
};

function isNextControlFlowError(error) {
  const digest = typeof error?.digest === 'string' ? error.digest : '';
  return digest.startsWith('NEXT_REDIRECT;') ||
    digest.startsWith('NEXT_NOT_FOUND') ||
    digest.startsWith('NEXT_HTTP_ERROR_FALLBACK;');
}

class ActivitiesPanelBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    // Next.js uses thrown control-flow signals for redirect/not-found.
    // They must reach the App Router instead of being rendered as panel errors.
    if (isNextControlFlowError(error)) throw error;
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (isNextControlFlowError(error)) throw error;
    console.error('[partner-activities] Panel render failed:', error);
  }

  render() {
    if (this.state.hasError) {
      return <div className="partner-activities-error" role="alert">
        <span aria-hidden="true">!</span>
        <p>نمایش این بخش با خطا روبه‌رو شد. می‌توانید فقط همین بخش را دوباره بارگذاری کنید.</p>
        <button type="button" onClick={() => this.setState({ hasError: false })}>تلاش دوباره</button>
      </div>;
    }
    return this.props.children;
  }
}

const tabMeta = {
  inspection: { icon: '⌖', description: 'فرصت‌های نظارت و ارزیابی کیفیت' },
  transport: { icon: '↗', description: 'مأموریت‌های حمل‌ونقل قابل پذیرش' },
  other: { icon: '✳', description: 'خدمات تکمیلی ثبت‌شده در پروفایل' },
};

export default function ActivitiesWorkspace({ profile = {}, transportItems = [], transportError = '', marketplaceError = '', logisticsOffers = {}, logisticsError = '' }) {
  const services = Array.isArray(profile?.serviceTypes) ? profile.serviceTypes : [];
  const safeTransportItems = Array.isArray(transportItems) ? transportItems : [];
  const allowTransport = services.includes('driver');
  const otherServices = services.filter(type => typeof type === 'string' && !['driver', 'supervisor', 'quality'].includes(type));
  const tabs = [
    { id: 'inspection', label: 'نظارت' },
    ...(allowTransport ? [{ id: 'transport', label: 'حمل‌ونقل' }] : []),
    ...(otherServices.length ? [{ id: 'other', label: 'سایر خدمات' }] : []),
  ];
  const [active, setActive] = useState('inspection');
  const activeTab = tabs.find(tab => tab.id === active) || tabs[0];

  function handleTabKeyDown(event, currentIndex) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const nextIndex = event.key === 'Home' ? 0
      : event.key === 'End' ? tabs.length - 1
        : (currentIndex + (event.key === 'ArrowLeft' ? 1 : -1) + tabs.length) % tabs.length;
    const nextTab = tabs[nextIndex];
    setActive(nextTab.id);
    document.getElementById('partner-activities-tab-' + nextTab.id)?.focus();
  }

  return <div className="partner-activities">
    <header className="partner-activities-intro">
      <div className="partner-activities-intro-copy">
        <span className="partner-activities-kicker"><span aria-hidden="true"/> مرکز مأموریت‌های همکاران</span>
        <h2>فعالیت‌های قابل اجرا</h2>
        <p>فرصت‌های کاری متناسب با خدمات ثبت‌شده شما؛ اعلام آمادگی، پذیرش و پیگیری مأموریت‌ها در یک محل.</p>
        <div className="partner-activities-highlights" aria-label="حوزه‌های فعالیت">
          <span><b aria-hidden="true">✓</b> فرصت‌های متناسب با تخصص</span>
          <span><b aria-hidden="true">✓</b> پیگیری یکپارچه مأموریت‌ها</span>
        </div>
      </div>
      <Link className="partner-activities-profile-link" href={partnerHref('profile')}>
        <span>مدیریت خدمات و صلاحیت‌ها</span><span aria-hidden="true">←</span>
      </Link>
      <span className="partner-activities-orbit partner-activities-orbit-one" aria-hidden="true"/>
      <span className="partner-activities-orbit partner-activities-orbit-two" aria-hidden="true"/>
    </header>

    <section className="partner-activities-workspace" aria-label="فرصت‌های فعالیت">
      <div className="partner-activities-section-heading">
        <div>
          <span>فرصت‌های متناسب با حساب شما</span>
          <h3>انتخاب حوزه فعالیت</h3>
        </div>
        <small>برای مشاهده جزئیات، یک حوزه را انتخاب کنید.</small>
      </div>
      <nav className="partner-activities-tabs" role="tablist" aria-label="دسته‌بندی فعالیت‌ها">
        {tabs.map((tab, index) => <button key={tab.id} id={'partner-activities-tab-' + tab.id}
          type="button" role="tab" aria-selected={active === tab.id}
          aria-controls="partner-activities-panel" tabIndex={active === tab.id ? 0 : -1}
          className={active === tab.id ? 'active' : ''}
          onClick={() => setActive(tab.id)}
          onKeyDown={event => handleTabKeyDown(event, index)}>
          <span className="partner-activities-tab-icon" aria-hidden="true">{tabMeta[tab.id].icon}</span>
          <span className="partner-activities-tab-copy"><strong>{tab.label}</strong><small>{tabMeta[tab.id].description}</small></span>
          <span className="partner-activities-tab-arrow" aria-hidden="true">←</span>
        </button>)}
      </nav>

      <ActivitiesPanelBoundary>
        <div className="partner-activities-panel" id="partner-activities-panel" role="tabpanel"
          aria-labelledby={'partner-activities-tab-' + activeTab.id}>
        {active === 'inspection' && <InspectionOpportunitiesBoard/>}
        {active === 'transport' && (!profile?.capabilities?.drive
          ? <section className="partner-activities-gate">
              <span className="partner-activities-gate-icon" aria-hidden="true">↗</span>
              <div><h3>فعال‌سازی خدمات حمل‌ونقل</h3>
                <p>{profile?.driverStatus === 'pending'
                  ? 'مدارک رانندگی و وسیله نقلیه شما در انتظار بررسی است. پس از تأیید، مأموریت‌های متناسب نمایش داده می‌شوند.'
                  : profile?.driverStatus === 'rejected'
                    ? 'مدارک رانندگی نیازمند اصلاح است. اطلاعات و مستندات را در پروفایل بازبینی کنید.'
                    : 'برای مشاهده و پذیرش مأموریت‌های حمل، مشخصات وسیله نقلیه و مدارک رانندگی را تکمیل کنید.'}</p>
                <Link href={partnerHref('profile')}>تکمیل اطلاعات حمل‌ونقل <span aria-hidden="true">←</span></Link>
              </div>
            </section>
          : transportError
            ? <div className="partner-activities-error" role="alert">
                <span aria-hidden="true">!</span><p>{transportError}</p>
                <Link href={partnerHref('activities')}>تلاش دوباره</Link>
              </div>
            : <TransportBulletin items={safeTransportItems} marketplaceError={marketplaceError} logisticsOffers={logisticsOffers} logisticsError={logisticsError}/>)}
        {active === 'other' && <section className="partner-activities-other">
          <div className="partner-activities-other-heading">
            <span className="partner-activities-gate-icon" aria-hidden="true">✳</span>
            <div><h3>خدمات ثبت‌شده شما</h3><p>حوزه‌هایی که در پروفایل همکاران ثبت کرده‌اید.</p></div>
          </div>
          <div className="partner-activities-service-list">{otherServices.map(type =>
            <span key={type}>{serviceLabels[type] || type}</span>)}</div>
          <p>در حال حاضر مأموریت اجرایی قابل پذیرش برای این حوزه‌ها در سامانه ثبت نشده است. با فعال شدن گردش‌کار هر خدمت، فرصت‌های مرتبط در همین بخش نمایش داده می‌شوند.</p>
        </section>}
        </div>
      </ActivitiesPanelBoundary>
    </section>
  </div>;
}
