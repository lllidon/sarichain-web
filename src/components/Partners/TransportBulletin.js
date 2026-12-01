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
const categoryIds = ['intracity', 'intercity', 'interprovincial'];
const tabs = [
  { id: 'intracity', label: 'درون‌شهری' },
  { id: 'intercity', label: 'بین‌شهری' },
  { id: 'interprovincial', label: 'بین‌استانی' },
];

function safeNumber(value) {
  const parsed = Number(value);
  return number.format(Number.isFinite(parsed) ? parsed : 0);
}

function safeDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? dateTime.format(parsed) : '—';
}

function safeText(value, fallback = '—') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function normalizeStop(stop) {
  if (!stop || typeof stop !== 'object') return null;
  return {
    ...stop,
    kind: stop.kind === 'pickup' ? 'pickup' : 'dropoff',
    label: safeText(stop.label, 'موقعیت ثبت‌شده'),
    province: safeText(stop.province, ''),
    city: safeText(stop.city, ''),
    address: safeText(stop.address, ''),
  };
}

function classifyLegacyRoute(stops) {
  const provinces = new Set(stops.map(stop => stop.province.trim()).filter(Boolean));
  const cities = new Set(stops.map(stop => stop.city.trim()).filter(Boolean));
  if (provinces.size > 1) return 'interprovincial';
  if (cities.size > 1) return 'intercity';
  return 'intracity';
}

function normalizeOrder(order) {
  const stops = Array.isArray(order?.stops) ? order.stops.map(normalizeStop).filter(Boolean) : [];
  const quote = order?.quote && typeof order.quote === 'object' && !Array.isArray(order.quote) ? order.quote : {};
  const category = categoryIds.includes(quote.category) ? quote.category : classifyLegacyRoute(stops);
  return {
    ...order,
    _id: order?._id == null ? '' : String(order._id),
    kind: order?.kind,
    status: safeText(order?.status, 'approved'),
    goodsType: safeText(order?.goodsType, 'بار ثبت‌شده'),
    weightKg: order?.weightKg,
    volumeM3: order?.volumeM3,
    urgency: order?.urgency,
    deadline: order?.deadline,
    quote: { ...quote, category },
    stops,
  };
}

function OrderCard({ order }) {
  const available = order.status === 'approved';
  const pickupCount = order.stops.filter(stop => stop.kind === 'pickup').length;
  const dropoffCount = order.stops.filter(stop => stop.kind === 'dropoff').length;
  const distanceSource = order.quote.distanceSource === 'road' ? 'مسیر جاده‌ای' : 'تخمین مستقیم';
  const rate = order.special ? order.quote.specialKar : order.quote.standardKar;
  return <article className="transport-bulletin-card">
    <header className="transport-bulletin-card-heading">
      <div><strong>{order.goodsType}</strong><small>{available ? 'فرصت حمل بار' : 'مأموریت شما'} · {order._id ? order._id.slice(-7) : ''}</small></div>
      <span className={'transport-job-status ' + (available ? 'available' : 'assigned')}>{statusLabels[order.status] || order.status}</span>
    </header>
    <div className="transport-bulletin-facts">
      <span><FontAwesomeIcon icon={faWeightHanging}/> {safeNumber(order.weightKg)} کیلوگرم</span>
      <span><FontAwesomeIcon icon={faBox}/> {safeNumber(order.volumeM3)} مترمکعب</span>
      <span><FontAwesomeIcon icon={faClock}/> {urgency[order.urgency] || '—'}</span>
      <span><FontAwesomeIcon icon={faRoute}/> {safeNumber(order.quote.distanceKm)} کیلومتر · {distanceSource}</span>
    </div>
    <div className="transport-bulletin-stops">
      <span>{safeNumber(pickupCount)} مبدأ</span>
      <span>{safeNumber(dropoffCount)} مقصد</span>
      <span>مهلت: {safeDate(order.deadline)}</span>
    </div>
    <div className="transport-bulletin-quote">
      {order.acceptedRateKar != null
        ? <span>کرایه پذیرفته‌شده: <b>{safeNumber(order.acceptedRateKar)} کارسا</b></span>
        : <><span>عادی: <b>{safeNumber(order.quote.standardKar)} کارسا</b></span>
          <span>ویژه: <b>{safeNumber(order.quote.specialKar)} کارسا</b></span></>}
    </div>
    <ol className="transport-bulletin-stop-list">
      {order.stops.map((stop, index) => <li key={index}>
        <i className={stop.kind === 'pickup' ? 'pickup' : 'dropoff'} />
        <span><b>{stop.kind === 'pickup' ? 'مبدأ' : 'مقصد'} {safeNumber(index + 1)}: {stop.label}</b>
          <small>{[stop.province, stop.city, stop.address].filter(Boolean).join('، ') || 'نشانی ثبت نشده'}</small></span>
      </li>)}
    </ol>
    {available && <form className="transport-accept-form" action={acceptTransportOrder}>
      <input type="hidden" name="id" value={order._id} />
      <button className="partner-primary" type="submit">پذیرش حمل با {safeNumber(rate)} کارسا</button>
    </form>}
  </article>;
}

export default function TransportBulletin({ items = [] }) {
  const [active, setActive] = useState('intracity');
  const jobs = useMemo(() => Array.isArray(items)
    ? items.filter(order => order && typeof order === 'object' && order.kind === 'job').map(normalizeOrder)
    : [], [items]);
  const byCategory = useMemo(() => ({
    intracity: jobs.filter(order => order.quote.category === 'intracity'),
    intercity: jobs.filter(order => order.quote.category === 'intercity'),
    interprovincial: jobs.filter(order => order.quote.category === 'interprovincial'),
  }), [jobs]);
  const visible = byCategory[active] || [];
  const allStops = useMemo(() => visible.flatMap(order => order.stops), [visible]);
  const routes = useMemo(() => visible.map(order => order.stops), [visible]);
  return <div className="transport-bulletin">
    <header className="transport-bulletin-intro">
      <div><span>فرصت‌های حمل ساری‌چین</span><h2>مأموریت‌های متناسب با مسیر و ظرفیت شما</h2>
        <p>فقط سفارش‌های واقعی و متناسب با وسیله نقلیه و محدوده خدمت شما نمایش داده می‌شوند.</p></div>
      <Link href={partnerHref('profile')}>تنظیم فعالیت حمل‌ونقل</Link>
    </header>
    <nav className="transport-route-tabs" aria-label="دسته‌بندی مسیرها">
      {tabs.map(tab => <button key={tab.id} type="button" className={active === tab.id ? 'active' : ''} aria-pressed={active === tab.id} onClick={() => setActive(tab.id)}>
        {tab.label}<span>{safeNumber(byCategory[tab.id].length)}</span>
      </button>)}
    </nav>
    {visible.length > 0 && <section className="transport-demo-map-section">
      <div><h3>نقشه مسیرها</h3><p>سبز: مبدأ بارگیری · آبی: مقصد تخلیه</p></div>
      <TransportStopsMap stops={allStops} routes={routes} />
    </section>}
    <div className="transport-bulletin-heading"><h2>{tabs.find(tab => tab.id === active)?.label}</h2><p>{safeNumber(visible.length)} مأموریت</p></div>
    {visible.length
      ? <div className="transport-bulletin-cards">{visible.map((order, index) => <OrderCard key={order._id || index} order={order} />)}</div>
      : <div className="partner-empty"><p>در حال حاضر مأموریت حمل قابل اجرایی در این دسته برای شما وجود ندارد.</p><Link href={partnerHref('profile')}>بررسی محدوده و مشخصات وسیله نقلیه</Link></div>}
  </div>;
}
