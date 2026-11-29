'use client';

import { useState } from 'react';
import Link from 'next/link';
import InspectionWorkspace from './InspectionWorkspace';
import TransportBulletin from './TransportBulletin';
import { partnerHref } from './workspaceSections';

const serviceLabels = {
  warehouse: 'انبارداری',
  harvest: 'برداشت محصول',
  labor: 'نیروی کار',
  other: 'سایر خدمات',
};

export default function ActivitiesWorkspace({ profile, transportItems = [], transportError = '' }) {
  const services = profile.serviceTypes || [];
  const allowInspector = services.some(type => ['supervisor', 'quality'].includes(type));
  const allowProducer = Boolean(profile.producerType);
  const allowTransport = services.includes('driver');
  const otherServices = services.filter(type => !['driver', 'supervisor', 'quality'].includes(type));
  const tabs = [
    ...((allowInspector || allowProducer) ? [{ id: 'inspection', label: 'نظارت' }] : []),
    ...(allowTransport ? [{ id: 'transport', label: 'حمل‌ونقل' }] : []),
    ...(otherServices.length ? [{ id: 'other', label: 'سایر خدمات' }] : []),
  ];
  const [active, setActive] = useState(tabs[0]?.id || '');

  return <div className="partner-activities">
    <header className="partner-activities-intro">
      <div><span>مرکز مأموریت‌های همکاران</span><h2>فعالیت‌های قابل اجرا</h2>
        <p>فرصت‌های کاری متناسب با خدمات ثبت‌شده شما؛ اعلام آمادگی، پذیرش و پیگیری مأموریت‌ها در یک محل.</p></div>
      <Link href={partnerHref('profile')}>مدیریت خدمات و صلاحیت‌ها</Link>
    </header>
    {tabs.length ? <>
      <nav className="partner-activities-tabs" role="tablist" aria-label="دسته‌بندی فعالیت‌ها">
        {tabs.map(tab => <button key={tab.id} type="button" role="tab" aria-selected={active === tab.id}
          className={active === tab.id ? 'active' : ''} onClick={() => setActive(tab.id)}>{tab.label}</button>)}
      </nav>
      <div className="partner-activities-panel">
        {active === 'inspection' && <InspectionWorkspace allowInspector={allowInspector} allowProducer={allowProducer} />}
        {active === 'transport' && (!profile.capabilities?.drive
          ? <section className="partner-activities-gate">
              <h3>فعال‌سازی خدمات حمل‌ونقل</h3>
              <p>{profile.driverStatus === 'pending'
                ? 'مدارک رانندگی و وسیله نقلیه شما در انتظار بررسی است. پس از تأیید، مأموریت‌های متناسب نمایش داده می‌شوند.'
                : profile.driverStatus === 'rejected'
                  ? 'مدارک رانندگی نیازمند اصلاح است. اطلاعات و مستندات را در پروفایل بازبینی کنید.'
                  : 'برای مشاهده و پذیرش مأموریت‌های حمل، مشخصات وسیله نقلیه و مدارک رانندگی را تکمیل کنید.'}</p>
              <Link href={partnerHref('profile')}>تکمیل اطلاعات حمل‌ونقل</Link>
            </section>
          : transportError
            ? <div className="partner-empty" role="alert"><p>{transportError}</p><Link href={partnerHref('activities')}>تلاش دوباره</Link></div>
            : <TransportBulletin items={transportItems} />)}
        {active === 'other' && <section className="partner-activities-other">
          <h3>خدمات ثبت‌شده شما</h3>
          <div className="partner-activities-service-list">{otherServices.map(type =>
            <span key={type}>{serviceLabels[type] || type}</span>)}</div>
          <p>در حال حاضر مأموریت اجرایی قابل پذیرش برای این حوزه‌ها در سامانه ثبت نشده است. با فعال شدن گردش‌کار هر خدمت، فرصت‌های مرتبط در همین بخش نمایش داده می‌شوند.</p>
        </section>}
      </div>
    </> : <section className="partner-activities-gate">
      <h3>هنوز خدمتی برای دریافت مأموریت ثبت نشده است</h3>
      <p>برای نمایش فرصت‌های نظارت، حمل‌ونقل یا سایر خدمات، ابتدا حوزه فعالیت و مدارک مربوط را در پروفایل خود ثبت کنید.</p>
      <Link href={partnerHref('profile')}>تکمیل پروفایل و خدمات</Link>
    </section>}
  </div>;
}
