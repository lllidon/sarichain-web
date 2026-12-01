'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClock, faMapMarkerAlt, faBox, faRoute, faWeightHanging } from '@fortawesome/free-solid-svg-icons';
import { acceptTransportOrder, acceptMarketplaceOrder, pickupMarketplaceOrder, completeMarketplaceOrder } from '../../app/(workspace)/partners/actions';
import { partnerHref } from './workspaceSections';
import { demoTransportOrders } from './demoTransportOrders';
import TransportStopsMap from './TransportStopsMap';

const number = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
const dateTime = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran' });
const urgency = { hourly: 'ساعتی و فوری', daily: 'روزانه', multiday: 'چندروزه' };
const tabs = [
  { id: 'intracity', label: 'درون‌شهری' },
  { id: 'intercity', label: 'بین‌شهری تا ۵۰ کیلومتر' },
  { id: 'interprovincial', label: 'بین‌استانی' },
];

function OrderCard({ order }) {
  const isSampleOrder = Boolean(order.isSample);
  return <article className="transport-bulletin-card">
    <header className="transport-bulletin-card-heading">
      <div><strong>{order.goodsType}</strong><small>{order.kind === 'own' ? 'درخواست ثبت‌شده شما' : 'فرصت حمل بار'} · {order._id ? String(order._id).slice(-7) : ''}</small></div>
      {isSampleOrder && <span className="transport-demo-chip">نمونه</span>}
    </header>
    <div className="transport-bulletin-facts">
      <span><FontAwesomeIcon icon={faWeightHanging}/> {number.format(order.weightKg)} کیلوگرم</span>
      <span><FontAwesomeIcon icon={faBox}/> {number.format(order.volumeM3)} مترمکعب</span>
      <span><FontAwesomeIcon icon={faClock}/> {urgency[order.urgency] || '—'}</span>
      <span><FontAwesomeIcon icon={faRoute}/> {number.format(order.quote?.distanceKm || 0)} کیلومتر مستقیم تخمینی</span>
    </div>
    <div className="transport-bulletin-stops">
      <span>{number.format(order.stops?.filter(stop => stop.kind === 'pickup').length || 0)} مبدأ</span>
      <span>{number.format(order.stops?.filter(stop => stop.kind === 'dropoff').length || 0)} مقصد</span>
      <span>مهلت: {order.deadline ? dateTime.format(new Date(order.deadline)) : '—'}</span>
    </div>
    <div className="transport-bulletin-quote">
      <span>عادی: <b>{number.format(order.quote?.standardKar || 0)} کارسا</b></span>
      <span>ویژه: <b>{number.format(order.quote?.specialKar || 0)} کارسا</b></span>
    </div>
    <ol className="transport-bulletin-stop-list">
      {order.stops?.map((stop, index) => <li key={index}>
        <i className={stop.kind === 'pickup' ? 'pickup' : 'dropoff'} />
        <span><b>{stop.kind === 'pickup' ? 'مبدأ' : 'مقصد'} {number.format(index + 1)}: {stop.label}</b><small>{stop.province}، {stop.city} · {stop.address}</small></span>
      </li>)}
    </ol>
    {!isSampleOrder && order.kind === 'job' && order.status === 'approved' && <form className="transport-accept-form" action={acceptTransportOrder}>
      <input type="hidden" name="id" value={String(order._id)} />
      <button className="partner-primary" type="submit">پذیرش حمل با {number.format(order.special ? order.quote?.specialKar || 0 : order.quote?.standardKar || 0)} کارسا</button>
    </form>}
  </article>;
}


const marketplaceStatus = {
  ready_for_pickup: 'آماده پذیرش راننده',
  driver_assigned: 'راننده و زمان بارگیری مشخص شد',
  in_transit: 'در مسیر تحویل به مشتری',
};

function MarketplaceOrderCard({ order }) {
  const fee = Number(order.delivery?.fee || 0);
  return <article className="marketplace-driver-order">
    <header>
      <div><small>سفارش فروشگاهی</small><strong><bdi>{order.orderNumber || order._id}</bdi></strong></div>
      <span className={'marketplace-driver-status status-' + order.status}>{marketplaceStatus[order.status] || order.status}</span>
    </header>
    <div className="marketplace-driver-customer">
      <strong>{order.customer?.fullName || 'مشتری ساری‌چین'}</strong>
      {order.customer?.phone && <span>{order.customer.phone}</span>}
    </div>
    <div className="marketplace-driver-items">
      {(order.items || []).map((item, index) => <div key={index}>
        <span>{item.name}</span><b>{number.format(item.quantity)} {item.unitName || 'واحد'}</b>
        <small>{item.sellerName || 'تولیدکننده'}</small>
      </div>)}
    </div>
    <div className="marketplace-driver-route">
      {(order.stops || []).map((stop, index) => <div key={index}>
        <span className={stop.kind === 'pickup' ? 'pickup' : 'dropoff'} />
        <div><strong>{stop.kind === 'pickup' ? 'بارگیری' : 'تحویل'} · {stop.label}</strong>
          <small>{[stop.province, stop.city, stop.address].filter(Boolean).join('، ')}</small></div>
      </div>)}
    </div>
    <div className="marketplace-driver-fee">
      <span>کرایه حمل قابل تسویه</span><strong>{number.format(fee)} کارسا</strong>
    </div>
    {order.status === 'ready_for_pickup' && <form action={acceptMarketplaceOrder} className="marketplace-driver-action">
      <input type="hidden" name="orderId" value={order._id} />
      <label>تاریخ بارگیری<input type="date" name="loadingDate" required defaultValue={order.delivery?.dispatchDate || ''} /></label>
      <label>بازه بارگیری<select name="loadingSlot" defaultValue={order.delivery?.slot || 'morning'}>
        <option value="morning">۹ تا ۱۲</option><option value="afternoon">۱۲ تا ۱۵</option><option value="evening">۱۵ تا ۱۸</option>
      </select></label>
      <button className="partner-primary" type="submit">پذیرش سفارش و تعیین بارگیری</button>
    </form>}
    {order.status === 'driver_assigned' && <form action={pickupMarketplaceOrder} className="marketplace-driver-action">
      <input type="hidden" name="orderId" value={order._id} />
      <p>زمان بارگیری: {order.delivery?.loadingDate || '—'} · {order.delivery?.loadingSlot === 'morning' ? '۹ تا ۱۲' : order.delivery?.loadingSlot === 'afternoon' ? '۱۲ تا ۱۵' : '۱۵ تا ۱۸'}</p>
      <button className="partner-primary" type="submit">ثبت دریافت و بارگیری کالا</button>
    </form>}
    {order.status === 'in_transit' && <form action={completeMarketplaceOrder} className="marketplace-driver-action">
      <input type="hidden" name="orderId" value={order._id} />
      <label>کد دریافت اعلام‌شده توسط مشتری<input name="confirmationCode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} placeholder="کد ۶ رقمی مشتری" required /></label>
      <button className="partner-primary" type="submit">تأیید کد و تکمیل سفارش</button>
      <small>با تأیید کد، سفارش نهایی و تسویه کارسا انجام می‌شود.</small>
    </form>}
  </article>;
}

export default function TransportBulletin({ items = [] }) {
  const [active, setActive] = useState('intracity');
  const safeItems = useMemo(() => Array.isArray(items)
    ? items.filter(order => order && typeof order === 'object').map(order => ({
        ...order,
        quote: order.quote && typeof order.quote === 'object' && !Array.isArray(order.quote) ? order.quote : {},
        stops: Array.isArray(order.stops) ? order.stops.filter(stop => stop && typeof stop === 'object') : [],
        items: Array.isArray(order.items) ? order.items : [],
      }))
    : [], [items]);
  const realByCategory = useMemo(() => ({
    intracity: safeItems.filter(order => order.quote.category === 'intracity'),
    intercity: safeItems.filter(order => order.quote.category === 'intercity' && Number(order.quote.distanceKm) <= 50),
    interprovincial: safeItems.filter(order => order.quote.category === 'interprovincial'),
  }), [safeItems]);
  const realCount = safeItems.filter(order => order.kind !== 'marketplace_order').length;
  const marketplaceOrders = safeItems.filter(order => order.kind === 'marketplace_order');
  const selectedReal = realByCategory[active];
  const showingSampleOrders = selectedReal.length === 0;
  const visible = showingSampleOrders ? demoTransportOrders[active] : selectedReal;
  const allStops = useMemo(() => visible.flatMap(order => order.stops || []), [visible]);
  const routes = useMemo(() => visible.map(order => order.stops || []), [visible]);
  return <div className="transport-bulletin">
    <header className="transport-bulletin-intro">
      <div><span>بازار فرصت‌های حمل ساری‌چین</span><h2>بارهای پیشنهادی متناسب با مسیر و ظرفیت شما</h2>
        <p>مبدأها و مقصدهای چندگانه را روی نقشه ببینید و بار مناسب مسیر خود را انتخاب کنید. مسافت‌ها تخمینی و مستقیم‌اند، نه مسافت جاده‌ای.</p></div>
      <Link href={partnerHref('profile')}>تنظیم فعالیت حمل‌ونقل</Link>
    </header>
    {showingSampleOrders && <div className="transport-demo-notice" role="status"><b>داده تستی</b><span>{realCount ? 'برای این دسته مسیر هنوز سفارش واقعی ثبت نشده است؛ نمونه‌ها فقط جهت نمایش رابط کاربری هستند.' : 'در حال حاضر سفارش حمل واقعی برای نمایش وجود ندارد؛ نمونه‌های زیر صرفاً داده نمایشی هستند و قابل پذیرش یا واگذاری نیستند.'}</span></div>}
    {marketplaceOrders.length > 0 && <section className="marketplace-driver-section">
      <header><div><h2>سفارش‌های فروشگاهی آماده حمل</h2><p>سفارش‌هایی که تولیدکنندگان آماده بارگیری کرده‌اند؛ پس از تحویل، کد مشتری را برای تسویه وارد کنید.</p></div><b>{number.format(marketplaceOrders.length)} سفارش</b></header>
      <TransportStopsMap stops={marketplaceOrders.flatMap(order => order.stops || [])} routes={marketplaceOrders.map(order => order.stops || [])} />
      <div className="marketplace-driver-grid">{marketplaceOrders.map(order => <MarketplaceOrderCard key={order._id} order={order} />)}</div>
    </section>}
    <nav className="transport-route-tabs" aria-label="دسته‌بندی مسیرها">
      {tabs.map(tab => <button key={tab.id} type="button" className={active === tab.id ? 'active' : ''} aria-pressed={active === tab.id} onClick={() => setActive(tab.id)}>
        {tab.label}<span>{number.format(realByCategory[tab.id].length || demoTransportOrders[tab.id].length)}</span>
      </button>)}
    </nav>
    <section className="transport-demo-map-section">
      <div><h3>نقشه مسیرها</h3><p>سبز: مبدأ بارگیری · آبی: مقصد تخلیه</p></div>
      <TransportStopsMap stops={allStops} routes={routes} />
    </section>
    <div className="transport-bulletin-heading"><h2>{tabs.find(tab => tab.id === active)?.label}</h2><p>{number.format(visible.length)} سفارش {showingSampleOrders ? 'نمونه' : 'واقعی'}</p></div>
    <div className="transport-bulletin-cards">{visible.map(order => <OrderCard key={String(order._id)} order={order} />)}</div>
  </div>;
}
