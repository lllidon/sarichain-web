'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft, faBoxesStacked, faBox, faClock, faGaugeHigh,
  faLightbulb, faRoute, faSnowflake, faTruckFast, faXmark,
} from '@fortawesome/free-solid-svg-icons';
import {
  acceptMarketplaceOrder, acceptLogisticsShipment,
  pickupMarketplaceOrder, completeMarketplaceOrder,
} from '../../app/(workspace)/partners/actions';
import { partnerHref } from './workspaceSections';
import './LogisticsWorkspace.css';

const number = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
const precise = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 3 });
const dateTime = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran',
});
const vehicleLabels = {
  motorcycle: 'موتورسیکلت', car: 'سواری', pickup: 'وانت',
  van: 'ون', truckette: 'کامیونت', truck: 'کامیون',
};
const slotLabels = { morning: '۹ تا ۱۲', afternoon: '۱۲ تا ۱۵', evening: '۱۵ تا ۱۸' };

function todayTehranDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return values.year + '-' + values.month + '-' + values.day;
}

function isPickupDateReached(value) {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const today = todayTehranDate();
  return value <= today;
}

function pointLabel(point) {
  if (!point) return 'موقعیت ثبت نشده';
  return [point.city, point.province].filter(Boolean).join('، ') || point.label || 'موقعیت ثبت‌شده';
}

function routePoints(order, kind) {
  const cargo = order.cargo || order.logisticsSummary || order;
  const logisticsPoints = kind === 'pickup' ? cargo.pickups : cargo.destinations;
  if (Array.isArray(logisticsPoints) && logisticsPoints.length) return logisticsPoints;
  return (order.stops || [])
    .filter(stop => kind === 'pickup' ? stop.kind === 'pickup' : stop.kind === 'dropoff')
    .map(stop => ({ label: stop.label, city: stop.city, province: stop.province, address: stop.address }));
}

function routeSummary(order, kind) {
  const points = routePoints(order, kind);
  if (!points.length) return 'موقعیت ثبت نشده';
  const first = pointLabel(points[0]);
  return points.length > 1 ? first + ' و ' + number.format(points.length - 1) + ' نقطه دیگر' : first;
}

function utilizationText(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? number.format(amount) + '٪' : '—';
}

function CapacityFit({ recommendation }) {
  if (!recommendation) return <p className="logistics-fit-missing">اطلاعات ظرفیت وسیله برای این سفارش در دسترس نیست.</p>;
  const weight = Math.max(0, Math.min(100, Number(recommendation.weightUtilizationPercent) || 0));
  const volume = Math.max(0, Math.min(100, Number(recommendation.volumeUtilizationPercent) || 0));
  return <div className="logistics-capacity-fit">
    <div className="logistics-capacity-fit-heading">
      <strong><FontAwesomeIcon icon={faTruckFast} /> {vehicleLabels[recommendation.vehicleType] || recommendation.vehicleType || 'وسیله ثبت‌شده'}</strong>
      <span>{utilizationText(recommendation.utilizationPercent)} اشغال ظرفیت</span>
    </div>
    <div className="logistics-capacity-line">
      <div><span>وزن</span><b>{utilizationText(weight)}</b></div>
      <span className="logistics-capacity-track"><i style={{ width: weight + '%' }} /></span>
    </div>
    <div className="logistics-capacity-line">
      <div><span>حجم</span><b>{utilizationText(volume)}</b></div>
      <span className="logistics-capacity-track volume"><i style={{ width: volume + '%' }} /></span>
    </div>
    <small>ظرفیت باقی‌مانده: {number.format(recommendation.remainingWeightKg || 0)} کیلوگرم · {precise.format(recommendation.remainingVolumeM3 || 0)} مترمکعب</small>
  </div>;
}

function DialogShell({ title, eyebrow, onClose, children }) {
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

  return <div className="logistics-dialog-backdrop" onClick={onClose}>
    <section className="logistics-dialog" role="dialog" aria-modal="true"
      aria-labelledby="logistics-dialog-title" onClick={event => event.stopPropagation()}>
      <header className="logistics-dialog-header">
        <div><small>{eyebrow}</small><h3 id="logistics-dialog-title">{title}</h3></div>
        <button type="button" onClick={onClose} aria-label="بستن پنجره"><FontAwesomeIcon icon={faXmark} /></button>
      </header>
      {children}
    </section>
  </div>;
}

function RouteDetails({ order }) {
  const pickups = routePoints(order, 'pickup');
  const destinations = routePoints(order, 'dropoff');
  return <section className="logistics-dialog-section">
    <h4>مسیر حمل</h4>
    <div className="logistics-route-details">
      <div><strong><i className="pickup" /> مبدأهای بارگیری</strong>
        <ol>{pickups.length ? pickups.map((point, index) => <li key={index}>
          <b>{pointLabel(point)}</b>{point.label && point.label !== pointLabel(point) && <small>{point.label}</small>}
          {point.address && <small>{point.address}</small>}
        </li>) : <li>مبدأ ثبت نشده</li>}</ol>
      </div>
      <div><strong><i className="dropoff" /> مقصدهای تحویل</strong>
        <ol>{destinations.length ? destinations.map((point, index) => <li key={index}>
          <b>{pointLabel(point)}</b>{point.address && <small>{point.address}</small>}
        </li>) : <li>مقصد ثبت نشده</li>}</ol>
      </div>
    </div>
  </section>;
}

function CargoMetrics({ cargo }) {
  if (!cargo || (cargo.weightKg == null && cargo.volumeM3 == null && cargo.billableWeightKg == null)) return null;
  return <div className="logistics-metrics-grid">
    <div><small>وزن واقعی</small><strong>{number.format(cargo.weightKg || 0)} کیلوگرم</strong></div>
    <div><small>حجم بار</small><strong>{precise.format(cargo.volumeM3 || 0)} مترمکعب</strong></div>
    <div><small>وزن مبنای ظرفیت</small><strong>{number.format(cargo.billableWeightKg || 0)} کیلوگرم</strong></div>
    <div><small>تعداد توقف</small><strong>{number.format((cargo.pickupCount || 0) + (cargo.destinationCount || 0))}</strong></div>
    {(cargo.weightEstimated || cargo.volumeEstimated) && <p className="logistics-estimate-warning">
      {cargo.weightEstimated && cargo.volumeEstimated ? 'وزن و حجم برآوردی است' : cargo.weightEstimated ? 'وزن برآوردی است' : 'حجم برآوردی است'}
      ؛ مشخصات فیزیکی محصول باید تکمیل شود.
    </p>}
  </div>;
}

function OrderDialog({ order, onClose }) {
  const cargo = order.cargo || order.logisticsSummary || order;
  const recommendation = cargo.vehicleRecommendation || order.vehicleRecommendation;
  const pending = order.status === 'waiting_for_aggregation';
  const ready = order.status === 'ready_for_pickup';
  const assigned = order.status === 'driver_assigned';
  const inTransit = order.status === 'in_transit';
  const canPickup = isPickupDateReached(order.delivery?.loadingDate);
  const title = 'سفارش ' + String(order.orderNumber || order._id || '').slice(-24);
  return <DialogShell title={title} eyebrow="جزئیات سفارش لجستیکی" onClose={onClose}>
    <div className="logistics-dialog-body">
      <div className="logistics-dialog-status-row">
        <span className={'logistics-state ' + (pending ? 'waiting' : ready ? 'ready' : 'active')}>
          {pending ? 'در صف بررسی تجمیع' : ready ? 'آماده پذیرش حمل تکی' : inTransit ? 'در مسیر تحویل' : assigned ? 'راننده تعیین شده' : 'در حال اجرا'}
        </span>
        {order.createdAt && <small>ثبت: {dateTime.format(new Date(order.createdAt))}</small>}
      </div>
      <RouteDetails order={order} />
      <section className="logistics-dialog-section">
        <h4>مشخصات بار</h4>
        <CargoMetrics cargo={cargo} />
        {cargo.refrigerated || cargo.fragile ? <div className="logistics-cargo-flags">
          {cargo.refrigerated && <span><FontAwesomeIcon icon={faSnowflake} /> نیازمند زنجیره سرد</span>}
          {cargo.fragile && <span><FontAwesomeIcon icon={faBox} /> کالای حساس و شکستنی</span>}
        </div> : null}
        <CapacityFit recommendation={recommendation} />
      </section>
      {Array.isArray(order.items) && order.items.length > 0 && <section className="logistics-dialog-section">
        <h4>اقلام سفارش</h4>
        <ul className="logistics-order-items">{order.items.map((item, index) => <li key={index}>
          <span>{item.name}</span><b>{number.format(item.quantity)} {item.unitName || 'واحد'}</b>
          {item.sellerName && <small>{item.sellerName}</small>}
        </li>)}</ul>
      </section>}
      {pending && <div className="logistics-wait-note">
        <FontAwesomeIcon icon={faClock} />
        <span>این سفارش در بازه بررسی تجمیع قرار دارد. زمان باقی‌مانده: {number.format(order.waitMinutesRemaining || 0)} دقیقه. پس از پایان این بازه، در صورت تشکیل نشدن محموله مشترک، امکان پذیرش تکی بررسی می‌شود.</span>
      </div>}
      <section className="logistics-dialog-section logistics-dialog-finance">
        <div><span>کرایه حمل</span><strong>{number.format(order.delivery?.fee ?? cargo.customerFreightKar ?? 0)} کارسا</strong></div>
        {order.customer?.fullName && <div><span>مشتری</span><strong>{order.customer.fullName}</strong></div>}
      </section>
      {ready && <form action={acceptMarketplaceOrder} className="logistics-action-form">
        <input type="hidden" name="orderId" value={order._id} />
        <label>تاریخ بارگیری<input type="date" name="loadingDate" required defaultValue={todayTehranDate()} /></label>
        <label>بازه بارگیری<select name="loadingSlot" defaultValue="morning">
          <option value="morning">۹ تا ۱۲</option><option value="afternoon">۱۲ تا ۱۵</option><option value="evening">۱۵ تا ۱۸</option>
        </select></label>
        <button type="submit">پذیرش سفارش و تعیین بارگیری</button>
      </form>}
      {assigned && <form action={pickupMarketplaceOrder} className="logistics-action-form single">
        <input type="hidden" name="orderId" value={order._id} />
        <p>زمان بارگیری: {order.delivery?.loadingDate || '—'} · {slotLabels[order.delivery?.loadingSlot] || '—'}</p>
        {!canPickup && <small>ثبت دریافت کالا از تاریخ تعیین‌شده بارگیری امکان‌پذیر است.</small>}
        <button type="submit" disabled={!canPickup}>{canPickup ? 'ثبت دریافت و بارگیری کالا' : 'در انتظار تاریخ بارگیری'}</button>
      </form>}
      {inTransit && <form action={completeMarketplaceOrder} className="logistics-action-form single">
        <input type="hidden" name="orderId" value={order._id} />
        <label>کد دریافت مشتری<input name="confirmationCode" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6}" minLength={6} maxLength={6} placeholder="کد ۶ رقمی مشتری" required /></label>
        <button type="submit">تأیید کد و تکمیل سفارش</button>
      </form>}
    </div>
  </DialogShell>;
}

function ShipmentDialog({ shipment, active = false, onClose }) {
  const pickups = Array.isArray(shipment.pickups) ? shipment.pickups : [];
  const destinations = Array.isArray(shipment.destinations) ? shipment.destinations : [];
  const fit = shipment.vehicleRecommendation;
  return <DialogShell title={'محموله ' + String(shipment.id || '').slice(-8)}
    eyebrow={active ? 'مأموریت تجمیعی پذیرفته‌شده' : 'پیشنهاد هوشمند تجمیع'} onClose={onClose}>
    <div className="logistics-dialog-body">
      <div className="logistics-metrics-grid">
        <div><small>تعداد سفارش</small><strong>{number.format(shipment.orderCount || 0)}</strong></div>
        <div><small>وزن کل</small><strong>{number.format(shipment.totalWeightKg || 0)} کیلوگرم</strong></div>
        <div><small>حجم کل</small><strong>{precise.format(shipment.totalVolumeM3 || 0)} مترمکعب</strong></div>
        <div><small>کرایه راننده</small><strong>{number.format(shipment.driverPayoutTotalKar || 0)} کارسا</strong></div>
      </div>
      <RouteDetails order={{ pickups, destinations }} />
      <section className="logistics-dialog-section">
        <h4>تناسب وسیله نقلیه</h4>
        <CapacityFit recommendation={fit} />
      </section>
      {Array.isArray(shipment.orderNumbers) && shipment.orderNumbers.length > 0 && <section className="logistics-dialog-section">
        <h4>سفارش‌های تشکیل‌دهنده محموله</h4>
        <div className="logistics-order-number-list">{shipment.orderNumbers.map((value, index) =>
          <span key={index}><bdi>{value}</bdi></span>)}</div>
      </section>}
      <section className="logistics-dialog-section logistics-dialog-finance">
        <div><span>کرایه کل سفارش‌ها</span><strong>{number.format(shipment.customerFreightTotalKar || 0)} کارسا</strong></div>
        <div><span>کرایه قابل دریافت راننده</span><strong>{number.format(shipment.driverPayoutTotalKar || 0)} کارسا</strong></div>
        <div><span>وسیله مناسب</span><strong>{vehicleLabels[shipment.vehicleType] || shipment.vehicleType || '—'}</strong></div>
        {active
          ? <div><span>زمان بارگیری</span><strong>{shipment.loadingDate || '—'} · {slotLabels[shipment.loadingSlot] || '—'}</strong></div>
          : <div><span>مهلت پذیرش</span><strong>{shipment.expiresAt ? dateTime.format(new Date(shipment.expiresAt)) : '—'}</strong></div>}
      </section>
      {!active && <form action={acceptLogisticsShipment} className="logistics-action-form">
        <input type="hidden" name="shipmentId" value={shipment.id} />
        <label>تاریخ بارگیری<input type="date" name="loadingDate" required defaultValue={todayTehranDate()} /></label>
        <label>بازه بارگیری<select name="loadingSlot" defaultValue="morning">
          <option value="morning">۹ تا ۱۲</option><option value="afternoon">۱۲ تا ۱۵</option><option value="evening">۱۵ تا ۱۸</option>
        </select></label>
        <button type="submit">پذیرش محموله {number.format(shipment.orderCount || 0)} سفارش</button>
      </form>}
      {active && <p className="logistics-active-note">این محموله به شما واگذار شده است. هر سفارش در گردش‌کار بارگیری و تحویل خود پیگیری می‌شود.</p>}
    </div>
  </DialogShell>;
}

function LogisticsOrderRow({ order, onSelect }) {
  const pending = order.status === 'waiting_for_aggregation';
  const ready = order.status === 'ready_for_pickup';
  const cargo = order.cargo || order.logisticsSummary || order;
  const fit = cargo.vehicleRecommendation || order.vehicleRecommendation;
  return <button type="button" className="logistics-order-row" onClick={() => onSelect(order)}
    aria-haspopup="dialog" aria-label={'جزئیات سفارش ' + String(order.orderNumber || order._id)}>
    <span className="logistics-order-number"><small>سفارش</small><bdi>{order.orderNumber || String(order._id).slice(-8)}</bdi></span>
    <span className="logistics-order-route">
      <span><i className="pickup" />{routeSummary(order, 'pickup')}</span>
      <b aria-hidden="true">←</b>
      <span><i className="dropoff" />{routeSummary(order, 'dropoff')}</span>
    </span>
    <span className="logistics-order-load">
      <b>{cargo.weightKg == null ? 'وزن ثبت نشده' : number.format(cargo.weightKg) + ' کیلوگرم'}</b>
      <small>{cargo.volumeM3 == null ? 'حجم ثبت نشده' : precise.format(cargo.volumeM3) + ' مترمکعب'}</small>
      {(cargo.weightEstimated || cargo.volumeEstimated) && <small className="logistics-estimate-inline">برآوردی</small>}
    </span>
    <span className="logistics-order-vehicle">
      <b>{vehicleLabels[fit?.vehicleType] || fit?.vehicleType || 'در حال بررسی'}</b>
      <small>{fit ? utilizationText(fit.utilizationPercent) + ' ظرفیت' : 'تطبیق وسیله'}</small>
    </span>
    <span className={'logistics-state ' + (pending ? 'waiting' : ready ? 'ready' : 'active')}>
      {pending ? 'در صف تجمیع' : ready ? 'آماده پذیرش' : 'در حال اجرا'}
    </span>
    <span className="logistics-order-open"><FontAwesomeIcon icon={faArrowLeft} /></span>
  </button>;
}

function ShipmentRow({ shipment, active = false, onSelect }) {
  const fit = shipment.vehicleRecommendation;
  return <button type="button" className="logistics-shipment-row" onClick={() => onSelect(shipment)}
    aria-haspopup="dialog" aria-label={'جزئیات محموله ' + String(shipment.id).slice(-8)}>
    <span className="logistics-order-number"><small>{active ? 'مأموریت فعال' : 'پیشنهاد تجمیع'}</small><bdi>{String(shipment.id).slice(-8)}</bdi></span>
    <span className="logistics-order-route">
      <span><i className="pickup" />{routeSummary(shipment, 'pickup')}</span>
      <b aria-hidden="true">←</b>
      <span><i className="dropoff" />{routeSummary(shipment, 'dropoff')}</span>
    </span>
    <span className="logistics-order-load">
      <b>{number.format(shipment.orderCount || 0)} سفارش</b>
      <small>{number.format(shipment.totalWeightKg || 0)} کیلوگرم · {precise.format(shipment.totalVolumeM3 || 0)} مترمکعب</small>
    </span>
    <span className="logistics-order-vehicle">
      <b>{vehicleLabels[fit?.vehicleType || shipment.vehicleType] || fit?.vehicleType || shipment.vehicleType || '—'}</b>
      <small>{fit ? utilizationText(fit.utilizationPercent) + ' ظرفیت' : 'وسیله متناسب'}</small>
    </span>
    <strong className="logistics-shipment-fee">{number.format(shipment.driverPayoutTotalKar || 0)} کارسا</strong>
    <span className="logistics-order-open"><FontAwesomeIcon icon={faArrowLeft} /></span>
  </button>;
}

export default function LogisticsWorkspace({
  profile = {}, marketplaceItems = [], marketplaceError = '',
  logisticsOffers = {}, logisticsError = '',
}) {
  const [activeTab, setActiveTab] = useState('orders');
  const [selected, setSelected] = useState(null);
  const closeDialog = useCallback(() => setSelected(null), []);

  const singleById = useMemo(() => new Map(
    (logisticsOffers.singleOrders || []).map(order => [String(order.orderId), order]),
  ), [logisticsOffers.singleOrders]);
  const orderRows = useMemo(() => {
    const byId = new Map();
    for (const order of marketplaceItems) {
      if (order.status !== 'ready_for_pickup') continue;
      const cargo = singleById.get(String(order._id));
      byId.set(String(order._id), { ...order, cargo, status: 'ready_for_pickup' });
    }
    for (const order of logisticsOffers.pendingSingleOrders || []) {
      if (!byId.has(String(order.orderId))) {
        byId.set(String(order.orderId), {
          _id: String(order.orderId), orderNumber: order.orderNumber,
          status: 'waiting_for_aggregation', cargo: order, waitMinutesRemaining: order.waitMinutesRemaining,
          availableAt: order.availableAt,
        });
      }
    }
    for (const order of logisticsOffers.singleOrders || []) {
      if (!byId.has(String(order.orderId))) {
        byId.set(String(order.orderId), {
          _id: String(order.orderId), orderNumber: order.orderNumber,
          status: 'ready_for_pickup', cargo: order,
        });
      }
    }
    return [...byId.values()].sort((a, b) => {
      const aPending = a.status === 'waiting_for_aggregation' ? 0 : 1;
      const bPending = b.status === 'waiting_for_aggregation' ? 0 : 1;
      return aPending - bPending || new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    });
  }, [marketplaceItems, logisticsOffers.pendingSingleOrders, logisticsOffers.singleOrders, singleById]);

  const activeOrders = useMemo(() => marketplaceItems.filter(order =>
    ['driver_assigned', 'in_transit'].includes(order.status),
  ), [marketplaceItems]);
  const activeSingleOrders = activeOrders.filter(order => !order.logistics?.shipmentId);
  const activeConsolidatedOrders = activeOrders.filter(order => Boolean(order.logistics?.shipmentId));

  const proposedShipments = Array.isArray(logisticsOffers.consolidatedShipments) ? logisticsOffers.consolidatedShipments : [];
  const activeShipments = Array.isArray(logisticsOffers.activeConsolidatedShipments) ? logisticsOffers.activeConsolidatedShipments : [];
  const activeShipmentIds = new Set(activeShipments.map(shipment => String(shipment.id)));
  const unlinkedConsolidatedOrders = activeConsolidatedOrders.filter(order =>
    !activeShipmentIds.has(String(order.logistics?.shipmentId)),
  );
  const pendingCount = orderRows.filter(order => order.status === 'waiting_for_aggregation').length;
  const readyCount = orderRows.filter(order => order.status === 'ready_for_pickup').length;
  const activeCount = activeSingleOrders.length + activeShipments.length + unlinkedConsolidatedOrders.length;

  if (!profile.capabilities?.drive) {
    return <div className="logistics-workspace">
      <section className="logistics-gate">
        <span><FontAwesomeIcon icon={faTruckFast} /></span>
        <div><small>مرکز عملیات لجستیک</small><h2>فعال‌سازی دسترسی حمل‌ونقل</h2>
          <p>{profile.driverStatus === 'pending'
            ? 'مدارک رانندگی و وسیله نقلیه شما در انتظار بررسی است. پس از تأیید، سفارش‌ها و پیشنهادهای متناسب با ظرفیت وسیله شما نمایش داده می‌شوند.'
            : profile.driverStatus === 'rejected'
              ? 'مدارک رانندگی نیازمند اصلاح است. لطفاً اطلاعات و مستندات را در پروفایل بازبینی کنید.'
              : 'برای مشاهده سفارش‌های آماده حمل، ثبت وسیله نقلیه و تکمیل مدارک رانندگی لازم است.'}</p>
          <Link href={partnerHref('profile')}>تکمیل اطلاعات حمل‌ونقل <FontAwesomeIcon icon={faArrowLeft} /></Link>
        </div>
      </section>
    </div>;
  }

  return <div className="logistics-workspace">
    <header className="logistics-workspace-hero">
      <div className="logistics-hero-copy">
        <span><FontAwesomeIcon icon={faRoute} /> مرکز عملیات حمل ساری‌چین</span>
        <h2>مدیریت هوشمند بار و ناوگان</h2>
        <p>سفارش‌های آماده حمل، ظرفیت وسیله نقلیه، محموله‌های قابل تجمیع و مأموریت‌های فعال را یکجا مدیریت کنید.</p>
        <div className="logistics-hero-note"><FontAwesomeIcon icon={faLightbulb} />
          پیشنهادها بر اساس وزن، حجم، نوع وسیله، تعداد توقف، شرایط نگهداری و هم‌مسیر بودن بارها بررسی می‌شوند.
        </div>
      </div>
      <Link href={partnerHref('profile')}>مشخصات ناوگان <FontAwesomeIcon icon={faArrowLeft} /></Link>
    </header>

    {(marketplaceError || logisticsError) && <div className="logistics-error" role="alert">
      <strong>بخشی از اطلاعات لجستیک دریافت نشد.</strong>
      {marketplaceError && <span>{marketplaceError}</span>}
      {logisticsError && <span>{logisticsError}</span>}
      <Link href={partnerHref('logistics')}>تلاش دوباره</Link>
    </div>}
    {logisticsOffers.diagnostics?.policyEnabled === false && <div className="logistics-warning">
      موتور تخصیص حمل موقتاً غیرفعال است؛ مأموریت‌های قبلی قابل مشاهده‌اند اما پیشنهاد جدید صادر نمی‌شود.
    </div>}

    <section className="logistics-kpis" aria-label="خلاصه عملیات لجستیک">
      <div><span><FontAwesomeIcon icon={faBox} /></span><small>سفارش آماده حمل</small><strong>{number.format(readyCount)}</strong></div>
      <div><span><FontAwesomeIcon icon={faClock} /></span><small>در صف بررسی تجمیع</small><strong>{number.format(pendingCount)}</strong></div>
      <div><span><FontAwesomeIcon icon={faBoxesStacked} /></span><small>پیشنهاد محموله مشترک</small><strong>{number.format(proposedShipments.length)}</strong></div>
      <div><span><FontAwesomeIcon icon={faTruckFast} /></span><small>مأموریت در حال اجرا</small><strong>{number.format(activeCount)}</strong></div>
    </section>

    <section className="logistics-board">
      <div className="logistics-board-heading">
        <div><small>گردش‌کار حمل‌ونقل</small><h3>صف عملیات</h3></div>
        <span>اطلاعات ظرفیت بر اساس وسیله ثبت‌شده در پروفایل شماست.</span>
      </div>
      <nav className="logistics-tabs" role="tablist" aria-label="بخش‌های لجستیک">
        <button type="button" role="tab" aria-selected={activeTab === 'orders'} onClick={() => setActiveTab('orders')}>
          سفارش‌ها <b>{number.format(orderRows.length)}</b>
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'consolidations'} onClick={() => setActiveTab('consolidations')}>
          پیشنهادهای تجمیع <b>{number.format(proposedShipments.length)}</b>
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'active'} onClick={() => setActiveTab('active')}>
          مأموریت‌های فعال <b>{number.format(activeCount)}</b>
        </button>
      </nav>

      {activeTab === 'orders' && <div className="logistics-tab-panel" role="tabpanel">
        <div className="logistics-list-heading">
          <div><h4>سفارش‌های قابل برنامه‌ریزی</h4><p>برای هر سفارش، مسیر، وزن، حجم، وسیله مناسب و وضعیت تجمیع نمایش داده می‌شود.</p></div>
          <span>{number.format(orderRows.length)} سفارش</span>
        </div>
        {orderRows.length
          ? <div className="logistics-order-list">{orderRows.map(order =>
              <LogisticsOrderRow key={order._id} order={order} onSelect={value => setSelected({ kind: 'order', value })} />,
            )}</div>
          : <div className="logistics-empty"><FontAwesomeIcon icon={faBox} /><strong>سفارش آماده برنامه‌ریزی وجود ندارد</strong><p>پس از آماده شدن سفارش توسط تولیدکننده و تکمیل اطلاعات حمل، سفارش در این فهرست ظاهر می‌شود.</p></div>}
      </div>}

      {activeTab === 'consolidations' && <div className="logistics-tab-panel" role="tabpanel">
        <div className="logistics-list-heading">
          <div><h4>پیشنهادهای هوشمند تجمیع</h4><p>این محموله‌ها توسط موتور لجستیک و بر اساس سازگاری مسیر و ظرفیت تشکیل شده‌اند.</p></div>
          <span>{number.format(proposedShipments.length)} محموله</span>
        </div>
        {proposedShipments.length
          ? <div className="logistics-order-list">{proposedShipments.map(shipment =>
              <ShipmentRow key={shipment.id} shipment={shipment} onSelect={value => setSelected({ kind: 'shipment', value, active: false })} />,
            )}</div>
          : <div className="logistics-empty"><FontAwesomeIcon icon={faBoxesStacked} /><strong>هنوز محموله تجمیعی مناسبی تشکیل نشده است</strong><p>با ورود سفارش‌های هم‌مسیر و سازگار از نظر ظرفیت و شرایط بار، پیشنهاد تجمیع به‌صورت خودکار ایجاد می‌شود.</p></div>}
      </div>}

      {activeTab === 'active' && <div className="logistics-tab-panel" role="tabpanel">
        <div className="logistics-list-heading">
          <div><h4>مأموریت‌های در حال اجرا</h4><p>محموله‌های تجمیعی و سفارش‌های تکی واگذارشده به شما.</p></div>
          <span>{number.format(activeCount)} مأموریت</span>
        </div>
        {activeShipments.length > 0 && <div className="logistics-sublist">
          <h5>محموله‌های تجمیعی</h5>
          <div className="logistics-order-list">{activeShipments.map(shipment =>
            <div className="logistics-active-shipment-group" key={shipment.id}>
              <ShipmentRow shipment={shipment} active
                onSelect={value => setSelected({ kind: 'shipment', value, active: true })} />
              {activeConsolidatedOrders.filter(order =>
                String(order.logistics?.shipmentId) === String(shipment.id),
              ).length > 0 && <div className="logistics-shipment-orders">
                <small>سفارش‌های این محموله · برای ثبت بارگیری یا تحویل انتخاب کنید</small>
                {activeConsolidatedOrders.filter(order =>
                  String(order.logistics?.shipmentId) === String(shipment.id),
                ).map(order => <LogisticsOrderRow key={order._id} order={order}
                  onSelect={value => setSelected({ kind: 'order', value })} />)}
              </div>}
            </div>,
          )}</div>
        </div>}
        {unlinkedConsolidatedOrders.length > 0 && <div className="logistics-sublist">
          <h5>سفارش‌های تجمیعی در حال اجرا</h5>
          <div className="logistics-order-list">{unlinkedConsolidatedOrders.map(order =>
            <LogisticsOrderRow key={order._id} order={order}
              onSelect={value => setSelected({ kind: 'order', value })} />,
          )}</div>
        </div>}
        {activeSingleOrders.length > 0 && <div className="logistics-sublist">
          <h5>سفارش‌های تکی</h5>
          <div className="logistics-order-list">{activeSingleOrders.map(order =>
            <LogisticsOrderRow key={order._id} order={order}
              onSelect={value => setSelected({ kind: 'order', value })} />,
          )}</div>
        </div>}
        {activeCount === 0 && <div className="logistics-empty"><FontAwesomeIcon icon={faTruckFast} /><strong>مأموریت فعالی ندارید</strong><p>پس از پذیرش یک سفارش یا محموله تجمیعی، مراحل بارگیری و تحویل در این بخش قابل پیگیری خواهد بود.</p></div>}
      </div>}
    </section>

    <footer className="logistics-method-note">
      <FontAwesomeIcon icon={faGaugeHigh} />
      <p><strong>روش محاسبه ظرفیت:</strong> درصد اشغال وزن و حجم جداگانه محاسبه می‌شود و مقدار بزرگ‌تر، محدودیت اصلی بار را نشان می‌دهد. پیشنهادها تا زمانی که ظرفیت واقعی وسیله و شرایط حمل تأیید نشود، صرفاً راهنمای تصمیم هستند.</p>
    </footer>

    {selected?.kind === 'order' && <OrderDialog order={selected.value} onClose={closeDialog} />}
    {selected?.kind === 'shipment' && <ShipmentDialog shipment={selected.value} active={selected.active} onClose={closeDialog} />}
  </div>;
}
