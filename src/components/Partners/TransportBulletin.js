'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClock, faMapMarkerAlt, faBox, faRoute, faWeightHanging } from '@fortawesome/free-solid-svg-icons';
import { acceptTransportOrder, acceptMarketplaceOrder, acceptLogisticsShipment, pickupMarketplaceOrder, completeMarketplaceOrder } from '../../app/(workspace)/partners/actions';
import { partnerHref } from './workspaceSections';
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
  return <article className="transport-bulletin-card">
    <header className="transport-bulletin-card-heading">
      <div><strong>{order.goodsType}</strong><small>{order.kind === 'own' ? 'درخواست ثبت‌شده شما' : 'فرصت حمل بار'} · {order._id ? String(order._id).slice(-7) : ''}</small></div>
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
    {order.kind === 'job' && order.status === 'approved' && <form className="transport-accept-form" action={acceptTransportOrder}>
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

function dateInputValue(value) {
  if (typeof value !== 'string') return '';
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!match) return '';
  const parsed = new Date(match[1] + 'T00:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === match[1] ? match[1] : '';
}

function isPickupDateReached(value) {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const todayParts = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  const today = `${todayParts.year}-${todayParts.month}-${todayParts.day}`;
  return value <= today;
}

function MarketplaceOrderCard({ order }) {
  const fee = Number(order.delivery?.fee || 0);
  const canConfirmPickup = isPickupDateReached(order.delivery?.loadingDate);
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
    {order.status === 'ready_for_pickup' && <form action={acceptMarketplaceOrder} noValidate
      onSubmit={() => console.info('[driver-orders] accept form submit event', { orderId: order._id })}
      className="marketplace-driver-action">
      <input type="hidden" name="orderId" value={order._id} />
      <label>تاریخ بارگیری<input type="date" name="loadingDate" required
        defaultValue={dateInputValue(order.delivery?.dispatchDate || order.delivery?.loadingDate)} /></label>
      <label>بازه بارگیری<select name="loadingSlot" defaultValue={order.delivery?.slot || order.delivery?.loadingSlot || 'morning'}>
        <option value="morning">۹ تا ۱۲</option><option value="afternoon">۱۲ تا ۱۵</option><option value="evening">۱۵ تا ۱۸</option>
      </select></label>
      <button className="partner-primary" type="submit">پذیرش سفارش و تعیین بارگیری</button>
    </form>}
    {order.status === 'driver_assigned' && <form action={pickupMarketplaceOrder}
      onSubmit={() => console.info('[driver-orders] pickup form submit event', { orderId: order._id, loadingDate: order.delivery?.loadingDate })}
      className="marketplace-driver-action">
      <input type="hidden" name="orderId" value={order._id} />
      <p>زمان بارگیری: {order.delivery?.loadingDate || '—'} · {order.delivery?.loadingSlot === 'morning' ? '۹ تا ۱۲' : order.delivery?.loadingSlot === 'afternoon' ? '۱۲ تا ۱۵' : '۱۵ تا ۱۸'}</p>
      {!canConfirmPickup && <p className="marketplace-driver-waiting" role="status">
        ثبت دریافت کالا از تاریخ تعیین‌شده بارگیری امکان‌پذیر است. لطفاً در روز {order.delivery?.loadingDate || 'تعیین‌شده'} دوباره مراجعه کنید.
      </p>}
      <button className="partner-primary" type="submit" disabled={!canConfirmPickup}>
        {canConfirmPickup ? 'ثبت دریافت و بارگیری کالا' : 'در انتظار تاریخ بارگیری'}
      </button>
    </form>}
    {order.status === 'in_transit' && <form action={completeMarketplaceOrder} className="marketplace-driver-action">
      <input type="hidden" name="orderId" value={order._id} />
      <label>کد دریافت اعلام‌شده توسط مشتری<input name="confirmationCode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} placeholder="کد ۶ رقمی مشتری" required /></label>
      <button className="partner-primary" type="submit">تأیید کد و تکمیل سفارش</button>
      <small>با تأیید کد، سفارش نهایی و تسویه کارسا انجام می‌شود.</small>
    </form>}
  </article>;
}

function todayTehranDate() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return values.year + '-' + values.month + '-' + values.day;
}

const vehicleLabels = { motorcycle: 'موتورسیکلت', car: 'سواری', pickup: 'وانت', van: 'ون', truckette: 'کامیونت', truck: 'کامیون' };

function remainingWaitLabel(value) {
  const minutes = Math.max(0, Math.ceil(Number(value) || 0));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return number.format(hours) + ' ساعت و ' + number.format(rest) + ' دقیقه';
  if (hours) return number.format(hours) + ' ساعت';
  return number.format(minutes) + ' دقیقه';
}

function compactPointLabel(points, fallback) {
  const safe = Array.isArray(points) ? points : [];
  if (!safe.length) return fallback || 'موقعیت ثبت نشده';
  const first = safe[0];
  const label = [first?.city, first?.province].filter(Boolean).join('، ') || 'موقعیت ثبت‌شده';
  return safe.length > 1 ? label + ' و ' + number.format(safe.length - 1) + ' نقطه دیگر' : label;
}

function shipmentSlotLabel(slot) {
  return slot === 'morning' ? '۹ تا ۱۲' : slot === 'afternoon' ? '۱۲ تا ۱۵' : slot === 'evening' ? '۱۵ تا ۱۸' : 'تعیین نشده';
}

function ShipmentDetailsDialog({ shipment, active = false, onClose }) {
  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const pickups = Array.isArray(shipment.pickups) ? shipment.pickups : [];
  const destinations = Array.isArray(shipment.destinations) ? shipment.destinations : [];
  const orderNumbers = Array.isArray(shipment.orderNumbers) ? shipment.orderNumbers : [];
  const pointLabel = (point, kind) => {
    const cityProvince = [point?.city, point?.province].filter(Boolean).join('، ');
    if (kind === 'pickup') return point?.label || cityProvince || 'مبدأ ثبت‌شده';
    return active && point?.label ? point.label : cityProvince || 'مقصد ثبت‌شده';
  };
  return <div className="marketplace-shipment-dialog-backdrop" onClick={onClose}>
    <section className="marketplace-shipment-dialog" role="dialog" aria-modal="true"
      aria-labelledby="marketplace-shipment-dialog-title" onClick={event => event.stopPropagation()}>
      <header className="marketplace-shipment-dialog-header">
        <div><small>{active ? 'مأموریت پذیرفته‌شده' : 'پیشنهاد حمل تجمیعی'}</small>
          <h3 id="marketplace-shipment-dialog-title">جزئیات محموله <bdi>{String(shipment.id || '').slice(-8)}</bdi></h3></div>
        <button type="button" className="marketplace-shipment-dialog-close" onClick={onClose} aria-label="بستن پنجره">×</button>
      </header>
      <div className="marketplace-shipment-dialog-stats">
        <div><small>تعداد سفارش</small><strong>{number.format(shipment.orderCount || 0)}</strong></div>
        <div><small>وزن کل</small><strong>{number.format(shipment.totalWeightKg || 0)} کیلوگرم</strong></div>
        <div><small>حجم کل</small><strong>{number.format(shipment.totalVolumeM3 || 0)} مترمکعب</strong></div>
        <div><small>کرایه قابل دریافت</small><strong>{number.format(shipment.driverPayoutTotalKar || 0)} کارسا</strong></div>
      </div>
      <section className="marketplace-shipment-dialog-section">
        <h4>مسیر محموله</h4>
        <div className="marketplace-shipment-dialog-routes">
          <div><strong><i className="pickup" /> مبدأهای بارگیری</strong>
            <ol>{pickups.length ? pickups.map((point, index) => <li key={index}>{pointLabel(point, 'pickup')}</li>) : <li>مبدأ ثبت نشده</li>}</ol>
          </div>
          <div><strong><i className="dropoff" /> مقصدهای تحویل</strong>
            <ol>{destinations.length ? destinations.map((point, index) => <li key={index}>{pointLabel(point, 'dropoff')}</li>) : <li>مقصد ثبت نشده</li>}</ol>
          </div>
        </div>
      </section>
      {orderNumbers.length > 0 && <section className="marketplace-shipment-dialog-section">
        <h4>سفارش‌های داخل محموله</h4>
        <div className="marketplace-shipment-order-numbers">
          {orderNumbers.map((orderNumber, index) => <span key={index}><bdi>{orderNumber}</bdi></span>)}
        </div>
      </section>}
      <section className="marketplace-shipment-dialog-section marketplace-shipment-dialog-meta">
        <div><span>وسیله نقلیه مناسب</span><strong>{vehicleLabels[shipment.vehicleType] || shipment.vehicleType || '—'}</strong></div>
        {active
          ? <div><span>زمان بارگیری</span><strong>{shipment.loadingDate || '—'} · {shipmentSlotLabel(shipment.loadingSlot)}</strong></div>
          : <div><span>مهلت پذیرش پیشنهاد</span><strong>{shipment.expiresAt ? dateTime.format(new Date(shipment.expiresAt)) : '—'}</strong></div>}
        {active && shipment.acceptedAt && <div><span>زمان پذیرش مأموریت</span><strong>{dateTime.format(new Date(shipment.acceptedAt))}</strong></div>}
      </section>
      {!active && <form action={acceptLogisticsShipment} className="marketplace-shipment-dialog-action">
        <input type="hidden" name="shipmentId" value={shipment.id} />
        <label>تاریخ بارگیری<input type="date" name="loadingDate" required defaultValue={todayTehranDate()} /></label>
        <label>بازه بارگیری<select name="loadingSlot" defaultValue="morning">
          <option value="morning">۹ تا ۱۲</option><option value="afternoon">۱۲ تا ۱۵</option><option value="evening">۱۵ تا ۱۸</option>
        </select></label>
        <button className="partner-primary" type="submit">پذیرش مأموریت {number.format(shipment.orderCount || 0)} سفارش</button>
      </form>}
      {active && <p className="marketplace-shipment-dialog-note">این محموله به شما واگذار شده است. جزئیات مسیر و زمان بارگیری را از همین پنجره بررسی کنید.</p>}
    </section>
  </div>;
}

export default function TransportBulletin({ items = [], marketplaceError = '', logisticsOffers = {}, logisticsError = '', showMarketplaceLogistics = false }) {
  const [active, setActive] = useState('intracity');
  const [selectedShipment, setSelectedShipment] = useState(null);
  const safeItems = useMemo(() => Array.isArray(items)
    ? items.filter(order => order && typeof order === 'object' && !order.isDemo && !order.isSample).map(order => ({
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
  const marketplaceOrders = safeItems.filter(order => order.kind === 'marketplace_order');
  const consolidatedOffers = Array.isArray(logisticsOffers?.consolidatedShipments) ? logisticsOffers.consolidatedShipments : [];
  const activeConsolidated = Array.isArray(logisticsOffers?.activeConsolidatedShipments) ? logisticsOffers.activeConsolidatedShipments : [];
  const pendingSingleOrders = Array.isArray(logisticsOffers?.pendingSingleOrders) ? logisticsOffers.pendingSingleOrders : [];
  const diagnostics = logisticsOffers?.diagnostics && typeof logisticsOffers.diagnostics === 'object'
    ? logisticsOffers.diagnostics : {};
  const diagnosticMessages = [
    Number(diagnostics.cargoIncomplete) > 0
      ? number.format(diagnostics.cargoIncomplete) + ' سفارش به دلیل ناقص بودن اطلاعات موقعیت بارگیری، مقصد یا مشخصات بار قابل پیشنهاد نیست.'
      : '',
    Number(diagnostics.singleVehicleMismatch) > 0
      ? number.format(diagnostics.singleVehicleMismatch) + ' سفارش با ظرفیت، نوع وسیله یا محدوده فعالیت شما برای حمل تکی تطبیق ندارد.'
      : '',
    Number(diagnostics.paymentBlocked) > 0
      ? number.format(diagnostics.paymentBlocked) + ' سفارش هنوز شرایط پرداخت و اعتبار امانی لازم برای واگذاری حمل را ندارد.'
      : '',
    Number(diagnostics.includedInActiveShipment) > 0
      ? number.format(diagnostics.includedInActiveShipment) + ' سفارش در محموله تجمیعی فعال قرار گرفته و فقط به رانندگان دارای ظرفیت مناسب همان محموله پیشنهاد می‌شود.'
      : '',
  ].filter(Boolean);
  const availableMarketplaceOrders = marketplaceOrders.filter(order => order.status === 'ready_for_pickup');
  const assignedMarketplaceOrders = marketplaceOrders.filter(order => ['driver_assigned', 'in_transit'].includes(order.status));
  const selectedReal = realByCategory[active];
  const visible = selectedReal;
  const allStops = useMemo(() => visible.flatMap(order => order.stops || []), [visible]);
  const routes = useMemo(() => visible.map(order => order.stops || []), [visible]);
  return <div className="transport-bulletin">
    <header className="transport-bulletin-intro">
      <div><span>بازار فرصت‌های حمل ساری‌چین</span><h2>بارهای پیشنهادی متناسب با مسیر و ظرفیت شما</h2>
        <p>مبدأها و مقصدهای چندگانه را روی نقشه ببینید و بار مناسب مسیر خود را انتخاب کنید. مسافت‌ها تخمینی و مستقیم‌اند، نه مسافت جاده‌ای.</p></div>
      <Link href={partnerHref('profile')}>تنظیم فعالیت حمل‌ونقل</Link>
    </header>
    {showMarketplaceLogistics && marketplaceError && <div className="transport-feed-warning" role="status">
      <strong>دریافت سفارش‌های فروشگاهی ناموفق بود</strong><span>{marketplaceError}</span>
    </div>}
    {showMarketplaceLogistics && logisticsError && <div className="transport-feed-warning" role="status">
      <strong>دریافت پیشنهادهای تجمیعی ناموفق بود</strong><span>{logisticsError}</span>
    </div>}
    {showMarketplaceLogistics && diagnostics.policyEnabled === false && <div className="transport-feed-warning" role="status">
      <strong>موتور تخصیص حمل غیرفعال است</strong><span>تا زمان فعال‌سازی موتور لجستیک، سفارش تازه‌ای برای پذیرش پیشنهاد نمی‌شود.</span>
    </div>}
    {showMarketplaceLogistics && diagnosticMessages.length > 0 && <div className="transport-feed-warning" role="status">
      <strong>وضعیت بررسی سفارش‌های آماده بارگیری</strong>
      {diagnosticMessages.map((message, index) => <span key={index}>{message}</span>)}
    </div>}
    {showMarketplaceLogistics && activeConsolidated.length > 0 && <section className="marketplace-driver-section marketplace-driver-active-section">
      <header><div><h2>مأموریت‌های تجمیعی پذیرفته‌شده</h2><p>برای مشاهده مسیرها، سفارش‌ها و زمان بارگیری، ردیف هر مأموریت را انتخاب کنید.</p></div><b>{number.format(activeConsolidated.length)} محموله</b></header>
      <div className="marketplace-shipment-list">{activeConsolidated.map(shipment => <button type="button" className="marketplace-shipment-row"
        key={shipment.id} onClick={() => setSelectedShipment({ shipment, active: true })}
        aria-haspopup="dialog" aria-label={'جزئیات مأموریت ' + String(shipment.id).slice(-8)}>
        <span className="marketplace-shipment-row-id"><small>مأموریت</small><bdi>{String(shipment.id).slice(-8)}</bdi></span>
        <span className="marketplace-shipment-route">
          <span><FontAwesomeIcon icon={faMapMarkerAlt} />{compactPointLabel(shipment.pickups, number.format(shipment.pickupCount) + ' مبدأ')}</span>
          <i>←</i>
          <span><FontAwesomeIcon icon={faRoute} />{compactPointLabel(shipment.destinations, number.format(shipment.destinationCount) + ' مقصد')}</span>
        </span>
        <span className="marketplace-shipment-row-meta">{number.format(shipment.orderCount)} سفارش · {number.format(shipment.totalWeightKg)} کیلوگرم</span>
        <strong className="marketplace-shipment-row-fee">{number.format(shipment.driverPayoutTotalKar)} کارسا</strong>
        <span className="marketplace-shipment-row-status status-active">در حال اجرا</span>
      </button>)}</div>
    </section>}
    {showMarketplaceLogistics && <section className="marketplace-driver-section">
      <header><div><h2>محموله‌های تجمیعی پیشنهادی</h2><p>مبدأ و مقصد را در یک نگاه ببینید؛ برای مشاهده جزئیات و پذیرش، محموله را انتخاب کنید.</p></div><b>{number.format(consolidatedOffers.length)} محموله</b></header>
      {consolidatedOffers.length > 0
        ? <div className="marketplace-shipment-list">{consolidatedOffers.map(shipment => <button type="button" className="marketplace-shipment-row"
            key={shipment.id} onClick={() => setSelectedShipment({ shipment, active: false })}
            aria-haspopup="dialog" aria-label={'جزئیات پیشنهاد حمل ' + String(shipment.id).slice(-8)}>
            <span className="marketplace-shipment-row-id"><small>مأموریت</small><bdi>{String(shipment.id).slice(-8)}</bdi></span>
            <span className="marketplace-shipment-route">
              <span><FontAwesomeIcon icon={faMapMarkerAlt} />{compactPointLabel(shipment.pickups, number.format(shipment.pickupCount) + ' مبدأ')}</span>
              <i>←</i>
              <span><FontAwesomeIcon icon={faRoute} />{compactPointLabel(shipment.destinations, number.format(shipment.destinationCount) + ' مقصد')}</span>
            </span>
            <span className="marketplace-shipment-row-meta">{number.format(shipment.orderCount)} سفارش · {number.format(shipment.totalWeightKg)} کیلوگرم</span>
            <strong className="marketplace-shipment-row-fee">{number.format(shipment.driverPayoutTotalKar)} کارسا</strong>
            <span className="marketplace-shipment-row-status">آماده پذیرش</span>
          </button>)}</div>
        : <div className="partner-empty"><p>در حال حاضر محموله تجمیعی واجد شرایط برای وسیله نقلیه شما وجود ندارد.</p></div>}
    </section>}
    {showMarketplaceLogistics && pendingSingleOrders.length > 0 && <section className="marketplace-driver-section">
      <header><div><h2>سفارش‌های در صف تجمیع</h2>
        <p>این سفارش‌ها آماده بارگیری‌اند، اما تا پایان بازه بررسی مسیرهای مشترک، دکمه پذیرش تکی ندارند. اگر محموله مشترک تشکیل شود در بخش محموله‌های تجمیعی نمایش داده می‌شوند؛ در غیر این صورت پس از پایان زمان انتظار به سفارش‌های آماده پذیرش منتقل می‌شوند.</p>
      </div><b>{number.format(pendingSingleOrders.length)} سفارش</b></header>
      <div className="marketplace-driver-grid">
        {pendingSingleOrders.map(order => <article className="marketplace-driver-order marketplace-driver-pending-order" key={order.orderId}>
          <header><div><small>سفارش بازارگاه دهات</small><strong><bdi>{order.orderNumber || order.orderId}</bdi></strong></div>
            <span className="marketplace-driver-status status-pending">در انتظار تجمیع</span></header>
          <div className="marketplace-driver-pending-meta">
            <span>وسیله مناسب: {vehicleLabels[order.vehicleType] || order.vehicleType || '—'}</span>
            <span>زمان باقی‌مانده: {remainingWaitLabel(order.waitMinutesRemaining)}</span>
          </div>
          <small className="marketplace-driver-pending-date">
            زمان بررسی مجدد برای پذیرش تکی: {order.availableAt && !Number.isNaN(new Date(order.availableAt).getTime())
              ? dateTime.format(new Date(order.availableAt)) : 'پس از پایان بازه تجمیع'}
          </small>
        </article>)}
      </div>
    </section>}
    {showMarketplaceLogistics && <section className="marketplace-driver-section">
      <header><div><h2>سفارش‌های آماده پذیرش</h2><p>سفارش‌هایی که تولیدکنندگان آماده بارگیری کرده‌اند و پس از بررسی لجستیکی برای وسیله شما قابل پذیرش هستند.</p></div><b>{number.format(availableMarketplaceOrders.length)} سفارش</b></header>
      {availableMarketplaceOrders.length > 0
        ? <>
            {availableMarketplaceOrders.some(order => Array.isArray(order.stops) && order.stops.length > 0) &&
              <TransportStopsMap stops={availableMarketplaceOrders.flatMap(order => order.stops || [])} routes={availableMarketplaceOrders.map(order => order.stops || [])} />}
            <div className="marketplace-driver-grid">{availableMarketplaceOrders.map(order => <MarketplaceOrderCard key={order._id} order={order} />)}</div>
          </>
        : <div className="partner-empty"><p>در حال حاضر سفارش تکیِ واجد شرایط برای وسیله نقلیه شما وجود ندارد. سفارش‌های در صف تجمیع و دلایل عدم پیشنهاد، در همین بخش نمایش داده می‌شوند.</p></div>}
    </section>}
    {showMarketplaceLogistics && <section className="marketplace-driver-section marketplace-driver-active-section">
      <header><div><h2>فعالیت‌های در دست اجرا</h2><p>سفارش‌هایی که به شما واگذار شده‌اند؛ زمان بارگیری، دریافت کالا و تحویل به مشتری را از همین بخش پیگیری کنید.</p></div><b>{number.format(assignedMarketplaceOrders.length)} فعالیت</b></header>
      {assignedMarketplaceOrders.length > 0
        ? <>
            {assignedMarketplaceOrders.some(order => Array.isArray(order.stops) && order.stops.length > 0) &&
              <TransportStopsMap stops={assignedMarketplaceOrders.flatMap(order => order.stops || [])} routes={assignedMarketplaceOrders.map(order => order.stops || [])} />}
            <div className="marketplace-driver-grid">{assignedMarketplaceOrders.map(order => <MarketplaceOrderCard key={order._id} order={order} />)}</div>
          </>
        : <div className="partner-empty"><p>هنوز سفارشی به شما واگذار نشده است. پس از پذیرش سفارش، آن را در همین قسمت مشاهده می‌کنید.</p></div>}
    </section>}
    <nav className="transport-route-tabs" aria-label="دسته‌بندی مسیرها">
      {tabs.map(tab => <button key={tab.id} type="button" className={active === tab.id ? 'active' : ''} aria-pressed={active === tab.id} onClick={() => setActive(tab.id)}>
        {tab.label}<span>{number.format(realByCategory[tab.id].length)}</span>
      </button>)}
    </nav>
    {allStops.length > 0 && <section className="transport-demo-map-section">
      <div><h3>نقشه مسیرها</h3><p>سبز: مبدأ بارگیری · آبی: مقصد تخلیه</p></div>
      <TransportStopsMap stops={allStops} routes={routes} />
    </section>}
    <div className="transport-bulletin-heading"><h2>{tabs.find(tab => tab.id === active)?.label}</h2><p>{number.format(visible.length)} مأموریت واقعی</p></div>
    {visible.length > 0
      ? <div className="transport-bulletin-cards">{visible.map(order => <OrderCard key={String(order._id)} order={order} />)}</div>
      : <div className="partner-empty"><p>در این دسته‌بندی در حال حاضر مأموریت حمل واقعی برای شما ثبت نشده است.</p><Link href={partnerHref('profile')}>بررسی محدوده و مشخصات حمل‌ونقل</Link></div>}
    {showMarketplaceLogistics && selectedShipment && <ShipmentDetailsDialog shipment={selectedShipment.shipment}
      active={selectedShipment.active} onClose={() => setSelectedShipment(null)} />}
  </div>;
}
