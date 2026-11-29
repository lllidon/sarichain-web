'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClock, faBox, faRoute, faWeightHanging } from '@fortawesome/free-solid-svg-icons';
import { acceptTransportOrder } from '../../app/(workspace)/partners/actions';
import { partnerHref } from './workspaceSections';
import TransportStopsMap from './TransportStopsMap';

const number = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
const dateTime = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran' });
const urgency = { normal: 'اقتصادی', special: 'ویژه', express: 'سریع', urgent: 'فوری', hourly: 'ساعتی و فوری', daily: 'روزانه', multiday: 'چندروزه' };
const statusLabels = { approved: 'آماده پذیرش', assigned: 'واگذار شده به شما', in_transit: 'در حال حمل', delivered: 'تحویل شده' };
const tabs = [
  { id: 'intracity', label: 'درون‌شهری' },
  { id: 'intercity', label: 'بین‌شهری' },
  { id: 'interprovincial', label: 'بین‌استانی' },
];

function OrderCard({ order }) {
  const available = order.status === 'approved';
  return <article className="transport-bulletin-card">
    <header className="transport-bulletin-card-heading">
      <div><strong>{order.goodsType}</strong><small>{available ? 'فرصت حمل بار' : 'مأموریت شما'} · {order._id ? String(order._id).slice(-7) : ''}</small></div>
      <span className={'transport-job-status ' + (available ? 'available' : 'assigned')}>{statusLabels[order.status] || order.status}</span>
    </header>
    <div className="transport-bulletin-facts">
      <span><FontAwesomeIcon icon={faWeightHanging}/> {number.format(order.weightKg)} کیلوگرم</span>
      <span><FontAwesomeIcon icon={faBox}/> {number.format(order.volumeM3)} مترمکعب</span>
      <span><FontAwesomeIcon icon={faClock}/> {urgency[order.urgency] || '—'}</span>
      <span><FontAwesomeIcon icon={faRoute}/> {number.format(order.quote?.distanceKm || 0)} کیلومتر · {order.quote?.distanceSource === 'road' ? 'مسیر جاده‌ای' : 'تخمین مستقیم'}</span>
    </div>
    <div className="transport-bulletin-stops">
      <span>{number.format(order.stops?.filter(stop => stop.kind === 'pickup').length || 0)} مبدأ</span>
      <span>{number.format(order.stops?.filter(stop => stop.kind === 'dropoff').length || 0)} مقصد</span>
      <span>مهلت: {order.deadline ? dateTime.format(new Date(order.deadline)) : '—'}</span>
    </div>
    <div className="transport-bulletin-quote">
      {order.acceptedRateKar != null
        ? <span>کرایه پذیرفته‌شده: <b>{number.format(order.acceptedRateKar)} کارسا</b></span>
        : <><span>عادی: <b>{number.format(order.quote?.standardKar || 0)} کارسا</b></span>
          <span>ویژه: <b>{number.format(order.quote?.specialKar || 0)} کارسا</b></span></>}
    </div>
    <ol className="transport-bulletin-stop-list">
      {order.stops?.map((stop, index) => <li key={index}>
        <i className={stop.kind === 'pickup' ? 'pickup' : 'dropoff'} />
        <span><b>{stop.kind === 'pickup' ? 'مبدأ' : 'مقصد'} {number.format(index + 1)}: {stop.label}</b><small>{stop.province}، {stop.city} · {stop.address}</small></span>
      </li>)}
    </ol>
    {available && <form className="transport-accept-form" action={acceptTransportOrder}>
      <input type="hidden" name="id" value={String(order._id)} />
      <button className="partner-primary" type="submit">پذیرش حمل با {number.format(order.special ? order.quote?.specialKar || 0 : order.quote?.standardKar || 0)} کارسا</button>
    </form>}
  </article>;
}

export default function TransportBulletin({ items = [] }) {
  const [active, setActive] = useState('intracity');
  const jobs = useMemo(() => items.filter(order => order.kind === 'job'), [items]);
  const byCategory = useMemo(() => ({
    intracity: jobs.filter(order => order.quote?.category === 'intracity'),
    intercity: jobs.filter(order => order.quote?.category === 'intercity'),
    interprovincial: jobs.filter(order => order.quote?.category === 'interprovincial'),
  }), [jobs]);
  const visible = byCategory[active];
  const allStops = useMemo(() => visible.flatMap(order => order.stops || []), [visible]);
  const routes = useMemo(() => visible.map(order => order.stops || []), [visible]);
  return <div className="transport-bulletin">
    <header className="transport-bulletin-intro">
      <div><span>فرصت‌های حمل ساری‌چین</span><h2>مأموریت‌های متناسب با مسیر و ظرفیت شما</h2>
        <p>فقط سفارش‌های واقعی و متناسب با وسیله نقلیه و محدوده خدمت شما نمایش داده می‌شوند.</p></div>
      <Link href={partnerHref('profile')}>تنظیم فعالیت حمل‌ونقل</Link>
    </header>
    <nav className="transport-route-tabs" aria-label="دسته‌بندی مسیرها">
      {tabs.map(tab => <button key={tab.id} type="button" className={active === tab.id ? 'active' : ''} aria-pressed={active === tab.id} onClick={() => setActive(tab.id)}>
        {tab.label}<span>{number.format(byCategory[tab.id].length)}</span>
      </button>)}
    </nav>
    {visible.length > 0 && <section className="transport-demo-map-section">
      <div><h3>نقشه مسیرها</h3><p>سبز: مبدأ بارگیری · آبی: مقصد تخلیه</p></div>
      <TransportStopsMap stops={allStops} routes={routes} />
    </section>}
    <div className="transport-bulletin-heading"><h2>{tabs.find(tab => tab.id === active)?.label}</h2><p>{number.format(visible.length)} مأموریت</p></div>
    {visible.length
      ? <div className="transport-bulletin-cards">{visible.map(order => <OrderCard key={String(order._id)} order={order} />)}</div>
      : <div className="partner-empty"><p>در حال حاضر مأموریت حمل قابل اجرایی در این دسته برای شما وجود ندارد.</p><Link href={partnerHref('profile')}>بررسی محدوده و مشخصات وسیله نقلیه</Link></div>}
  </div>;
}
