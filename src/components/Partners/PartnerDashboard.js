import { formatPrice } from '../Products/price';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faBorderAll, faBox, faBullhorn, faClipboardList, faLeaf, faMessage, faUserPen, faWallet, faTruckFast, faCircleCheck, faClipboardCheck, faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons';
import { importProductOffers, leaveWorkspace, saveProductOfferLocation, saveWorkspaceEntry, updateSellerOrderStatus, confirmFarmPickup } from '../../app/(workspace)/partners/actions';
import { locationTypes, partnerHref, sections } from './workspaceSections';
import ProductOfferForm from './ProductOfferForm';
import WorkspaceLocationForm from './WorkspaceLocationForm';
import TransportBulletin from './TransportBulletin';
import ActivitiesWorkspace from './ActivitiesWorkspace';
import PartnerOfferExcelActions from './PartnerOfferExcelActions';
import InspectionWorkspace from './InspectionWorkspace';
import './PartnerDashboard.css';
import KarshaWalletActions from './KarshaWalletActions';

const icons = {
  grid: faBorderAll, orders: faClipboardList, fulfillment: faTruckFast, products: faBox, wallet: faWallet,
  bulletin: faBullhorn, activities: faClipboardCheck, orchards: faLeaf, advisory: faMessage, profile: faUserPen, inspections: faClipboardCheck,
};
const feedback = {
  pickupConfirmed: 'دریافت سفارش از محل تولیدکننده ثبت شد و تسویه انجام گرفت.', saved: 'رکورد ثبت شد.', locationSaved: 'موقعیت بارگیری عرضه به‌روزرسانی شد.', locationError: 'به‌روزرسانی موقعیت بارگیری انجام نشد.', partial: 'بخشی از ردیف‌ها به‌روزرسانی شد؛ ردیف‌های نامعتبر را بررسی کنید.', accepted: 'سفارش حمل با موفقیت پذیرفته شد.', driverAccepted: 'سفارش فروشگاهی به شما واگذار شد و زمان بارگیری ثبت شد.', driverPickup: 'دریافت کالا ثبت شد؛ کد تأیید برای مشتری صادر شده است.', pickupNotDue: 'تاریخ بارگیری هنوز نرسیده است؛ در روز تعیین‌شده دریافت کالا را ثبت کنید.', driverDelivered: 'کد مشتری تأیید شد؛ سفارش تکمیل و تسویه کارسا انجام شد.', codeInvalid: 'کد دریافت با اطلاعات سفارش مطابقت ندارد؛ کد را از مشتری دوباره دریافت کنید.', removed: 'رکورد حذف شد.',
  invalid: 'اطلاعات فرم یا تاریخ بارگیری معتبر نیست.', notFound: 'سفارش پیدا نشد یا دیگر در دسترس نیست.', error: 'عملیات انجام نشد. دوباره تلاش کنید.',
};
const statuses = { pending: 'در انتظار بررسی', confirmed: 'تأیید شده', processing: 'در حال آماده‌سازی', shipped: 'ارسال شده' };
const number = new Intl.NumberFormat('fa-IR');
const offerPrice = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 4 });
const date = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' });
const dateTime = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran' });

const orderStatusLabels = {
  pending: 'ثبت سفارش',
  confirmed: 'تأیید شده',
  awaiting_inventory: 'در انتظار تأمین کالا',
  processing: 'در حال آماده‌سازی',
  ready_for_pickup: 'آماده بارگیری راننده', driver_assigned: 'راننده تعیین شده',
  shipped: 'ارسال شده',
  in_transit: 'در مسیر تحویل',
  awaiting_delivery: 'آماده تحویل',
  completed: 'تحویل شده',
  returned: 'مرجوع شده',
  refunded: 'مبلغ برگشت داده شده',
  cancelled: 'لغو شده',
  canceled: 'لغو شده',
};
const orderStatusTone = status => ['completed'].includes(status) ? 'done'
  : ['cancelled', 'canceled', 'returned', 'refunded'].includes(status) ? 'stopped'
  : ['ready_for_pickup', 'driver_assigned', 'shipped', 'in_transit', 'awaiting_delivery'].includes(status) ? 'shipping' : 'active';
const orderProgress = status => ({
  pending: 12, confirmed: 28, awaiting_inventory: 42, processing: 62,
  ready_for_pickup: 74, driver_assigned: 82, shipped: 86, in_transit: 92, awaiting_delivery: 96, completed: 100,
}[status] ?? 8);
const money = (value, currencyPreference = 'KARSA', rateTomanPerKarsha = null) => formatPrice({ min: Number(value || 0), max: Number(value || 0) }, currencyPreference, rateTomanPerKarsha);
const orderDateTime = value => value ? dateTime.format(new Date(value)) : '—';
const orderSubStatusLabels = {
  pending: 'در انتظار بررسی', paid: 'پرداخت کارسایی انجام شده؛ در انتظار تحویل', refunded: 'اعتبار بازگردانده شد', unselected: 'انتخاب نشده', not_requested: 'درخواستی ثبت نشده',
  not_reserved: 'هنوز تأمین نشده', staged: 'تأمین و به انبار واسط منتقل شده',
  posted_to_accounting: 'در حسابداری ثبت شده', synced: 'همگام‌سازی شده',
  released: 'رزرو آزاد شده', delivered: 'تحویل شده', in_transit: 'در مسیر تحویل',
  ready_for_pickup: 'آماده بارگیری راننده', driver_assigned: 'راننده تعیین شده',
};
const orderEventLabels = {
  'order.created': 'سفارش ثبت شد',
  'checkout.request.received': 'درخواست سفارش دریافت شد',
  'checkout.products.validated': 'محصولات و موجودی بررسی شد',
  'checkout.order.persisted': 'سفارش در سامانه ثبت شد',
  'inventory.seller_stock_reservation.started': 'آغاز تأمین از فروشنده',
  'inventory.seller_stock_reservation.completed': 'تأمین کالا و انتقال به انبار واسط انجام شد',
  'accounting.posting.started': 'ثبت حسابداری آغاز شد',
  'inventory.reservation_release.completed': 'رزرو موجودی آزاد شد',
  'delivery.driver_assigned': 'راننده و زمان بارگیری تعیین شد',
  'delivery.picked_up': 'راننده کالا را دریافت و بارگیری کرد',
  'delivery.confirmed_by_customer': 'کد دریافت مشتری تأیید و سفارش تکمیل شد',
  'delivery.customer_pickup_confirmed': 'مشتری دریافت حضوری کالا از محل تولیدکننده را تأیید کرد',
  'customer.pickup.confirmation': 'تأیید دریافت حضوری و تسویه سفارش',
  'seller.fulfillment_status_changed': 'مرحله آماده‌سازی تولیدکننده به‌روزرسانی شد',
  accepted: 'تولیدکننده سفارش را پذیرفت', preparing: 'تولیدکننده آماده‌سازی را آغاز کرد',
  ready: 'کالا آماده بارگیری شد', handed_over: 'کالا به راننده تحویل شد',
};

function OrderStatus({ status, label }) {
  return <span className={'partner-order-status ' + orderStatusTone(status)}>
    {label || orderStatusLabels[status] || 'در حال پیگیری'}
  </span>;
}

function OrderItems({ items, compact = false, currencyPreference = 'KARSA', rateTomanPerKarsha = null }) {
  return <ul className={compact ? 'partner-order-items compact' : 'partner-order-items'}>
    {items.map((item, index) => <li key={item._id || item.productId + ':' + item.unitId + ':' + index}>
      {item.image ? <img src={item.image} alt="" loading="lazy" /> : <span className="partner-order-item-placeholder">🌱</span>}
      <div className="partner-order-item-copy">
        <strong>{item.name}</strong>
        <small>{item.sku ? 'کد کالا: ' + item.sku + ' · ' : ''}{number.format(item.quantity)} {item.unitName || 'واحد'}</small>
        {!compact && item.specifications?.length > 0 && <span>{item.specifications.map(option => option.name + ': ' + option.value).join(' · ')}</span>}
      </div>
      <strong className="partner-order-item-price">{money(item.lineSubtotal?.max ?? item.unitPrice?.max * item.baseQuantity, currencyPreference, rateTomanPerKarsha)}</strong>
    </li>)}
  </ul>;
}

function Orders({ items, counts = {}, selectedStatus = 'current', selectedOrder = '', orderDetail, currencyPreference = 'KARSA', rateTomanPerKarsha = null }) {
  const tabs = [
    ['current', 'جاری', counts.current || 0],
    ['completed', 'تحویل‌شده', counts.completed || 0],
    ['returned', 'مرجوع‌شده', counts.returned || 0],
    ['cancelled', 'لغوشده', counts.cancelled || 0],
  ];
  if (selectedOrder && !orderDetail) return <div className="partner-empty" role="alert"><p>دریافت جزئیات سفارش انجام نشد یا سفارش در دسترس نیست.</p><Link href={partnerHref('orders') + '&status=' + selectedStatus}>بازگشت به سفارش‌ها</Link></div>;
  if (orderDetail) {
    const status = orderDetail.status;
    const events = [...(orderDetail.events || []).map(event => ({
      label: orderEventLabels[event.type] || orderStatusLabels[event.toStatus] || event.type,
      at: event.occurredAt,
    })), ...(orderDetail.timeline || []).map(event => ({
      label: orderEventLabels[event.stage] || event.stage.replaceAll('.', ' · '),
      at: event.occurredAt,
    }))].sort((a, b) => new Date(a.at || 0) - new Date(b.at || 0));
    const delivery = orderDetail.delivery || {};
    return <section className="partner-order-detail">
      <Link className="partner-order-back" href={partnerHref('orders') + '&status=' + selectedStatus}>← بازگشت به سفارش‌ها</Link>
      <header className="partner-order-detail-head">
        <div><span>جزئیات سفارش</span><h2><bdi>{orderDetail.orderNumber || orderDetail._id}</bdi></h2>
          <small>تاریخ ثبت: {orderDateTime(orderDetail.createdAt)}</small></div>
        <OrderStatus status={status} label={status === 'ready_for_pickup' && delivery.method === 'pickup_at_farm' ? 'آماده دریافت حضوری' : undefined} />
      </header>
      <section className="partner-order-progress">
        <div className="partner-order-progress-label"><strong>وضعیت فعلی سفارش</strong><b>{orderStatusLabels[status] || 'در حال پیگیری'}</b></div>
        <div className="partner-order-progress-track"><span style={{ width: orderProgress(status) + '%' }} /></div>
        <small>آخرین به‌روزرسانی: {orderDateTime(orderDetail.updatedAt)}</small>
      </section>
      <section className="partner-order-detail-section">
        <h3>اقلام سفارش ({number.format(orderDetail.items?.length || 0)})</h3>
        <OrderItems items={orderDetail.items || []} currencyPreference={currencyPreference} rateTomanPerKarsha={rateTomanPerKarsha} />
      </section>
      <section className="partner-order-detail-section partner-order-facts">
        <h3>اطلاعات ارسال و پرداخت</h3>
        <dl>
          <div><dt>روش ارسال</dt><dd>{delivery.label || delivery.method || 'ثبت نشده'}</dd></div>
          <div><dt>نشانی تحویل</dt><dd>{delivery.method === 'pickup_at_farm' ? 'دریافت حضوری از محل تولیدکنندگان سفارش' : delivery.addressSnapshot?.address || delivery.addressSnapshot?.title || 'در سفارش ثبت نشده'}</dd></div>
          {delivery.method === 'pickup_at_farm' && <div><dt>محل‌های دریافت</dt><dd><ul className="partner-order-pickup-locations">{[...new Map((orderDetail.items || []).filter(item => item.pickupLocation?.id).map(item => [item.pickupLocation.id, item.pickupLocation])).values()].map(location => <li key={location.id}>{[location.title || 'محل تولیدکننده', location.city, location.province].filter(Boolean).join(' · ')}{location.details ? ' — ' + location.details : ''}</li>)}</ul></dd></div>}
          <div><dt>وضعیت ارسال</dt><dd>{orderStatusLabels[orderDetail.meta?.shipping?.status] || orderSubStatusLabels[orderDetail.meta?.shipping?.status] || orderDetail.meta?.shipping?.status || 'در انتظار تعیین'}</dd></div>
          <div><dt>وضعیت تأمین کالا</dt><dd>{orderSubStatusLabels[orderDetail.meta?.inventory?.status || orderDetail.inventoryStatus] || orderDetail.meta?.inventory?.status || orderDetail.inventoryStatus || 'در انتظار تأمین'}</dd></div>
          <div><dt>وضعیت پرداخت</dt><dd>{orderSubStatusLabels[orderDetail.meta?.payment?.status] || orderDetail.meta?.payment?.status || 'در انتظار پرداخت'}</dd></div>
        </dl>
      </section>
      {status === 'in_transit' && delivery.confirmationCode && <section className="partner-order-confirmation">
        <div><strong>کد تأیید دریافت سفارش</strong><p>پس از تحویل کامل کالا، این کد را فقط به راننده تحویل دهید.</p></div>
        <bdi dir="ltr">{delivery.confirmationCode}</bdi>
      </section>}
      {status === 'ready_for_pickup' && delivery.method === 'pickup_at_farm' && <section className="partner-order-confirmation">
        <div><strong>سفارش آماده دریافت حضوری است</strong><p>پس از مراجعه به محل تولیدکننده و دریافت کامل کالا، دریافت سفارش را تأیید کنید. برای این روش هزینه حمل دریافت نمی‌شود.</p></div>
        <form action={confirmFarmPickup}>
          <input type="hidden" name="orderId" value={orderDetail._id}/>
          <button type="submit" className="partner-primary">تأیید دریافت از درب باغ</button>
        </form>
      </section>}
      <section className="partner-order-detail-section">
        <h3>تاریخچه سفارش</h3>
        {events.length ? <ol className="partner-order-timeline">
          {events.map((event, index) => <li key={index}><span className="partner-order-timeline-dot" />
            <div><strong>{event.label}</strong><small>{orderDateTime(event.at)}</small></div>
          </li>)}
        </ol> : <p className="partner-order-muted">هنوز رویداد جدیدی برای این سفارش ثبت نشده است.</p>}
      </section>
      <section className="partner-order-total"><span>مبلغ نهایی سفارش</span><strong>{money(orderDetail.total, currencyPreference, rateTomanPerKarsha)}</strong></section>
    </section>;
  }
  return <section className="partner-orders">
    <nav className="partner-order-tabs" aria-label="دسته‌بندی سفارش‌ها">
      {tabs.map(([key, label, count]) => <Link key={key}
        className={selectedStatus === key ? 'is-active' : ''}
        aria-current={selectedStatus === key ? 'page' : undefined}
        href={partnerHref('orders') + '&status=' + key}>
        <span>{label}</span><b>{number.format(count)}</b>
      </Link>)}
    </nav>
    {!items?.length ? <div className="partner-empty"><p>در این گروه سفارشی وجود ندارد.</p><Link href="/categories">مشاهده محصولات</Link></div> :
      <ul className="partner-order-list">
        {items.map(order => <li key={order._id} className="partner-order-card">
          <header className="partner-order-card-head">
            <div><span>شماره سفارش</span><strong><bdi>{order.orderNumber || order._id?.slice(0, 14)}</bdi></strong>
              <small>{orderDateTime(order.createdAt)}</small></div>
            <OrderStatus status={order.status} label={order.status === 'ready_for_pickup' && order.delivery?.method === 'pickup_at_farm' ? 'آماده دریافت حضوری' : undefined} />
          </header>
          <div className="partner-order-card-meta">
            <span>مبلغ سفارش <strong>{money(order.total, currencyPreference, rateTomanPerKarsha)}</strong></span>
            <span>{number.format(order.items?.length || order.itemCount || 0)} قلم کالا</span>
          </div>
          <OrderItems items={(order.items || []).slice(0, 3)} compact currencyPreference={currencyPreference} rateTomanPerKarsha={rateTomanPerKarsha} />
          {(order.items?.length || 0) > 3 && <small className="partner-order-more">و {number.format(order.items.length - 3)} قلم کالای دیگر</small>}
          {order.status === 'in_transit' && order.delivery?.confirmationCode && <section className="partner-order-confirmation partner-order-confirmation-card" aria-label="کد تحویل مرسوله">
            <div><strong>کد تحویل مرسوله</strong><p>پس از تحویل کامل کالا، این کد را فقط به راننده اعلام کنید.</p></div>
            <bdi dir="ltr">{order.delivery.confirmationCode}</bdi>
          </section>}
          <div className="partner-order-card-progress">
            <div className="partner-order-progress-track"><span style={{ width: orderProgress(order.status) + '%' }} /></div>
            <span>{order.status === 'ready_for_pickup' && order.delivery?.method === 'pickup_at_farm' ? 'آماده دریافت حضوری' : orderStatusLabels[order.status] || 'در حال پیگیری'}</span>
          </div>
          <footer><Link href={partnerHref('orders') + '&status=' + selectedStatus + '&order=' + order._id}>مشاهده جزئیات سفارش ←</Link></footer>
        </li>)}
      </ul>}
  </section>;
}


function WorkspaceEntries({ section, items, offerCatalogAvailable, producerCategories, producerProducts, producerBrands, locations, profile, result }) {
  const { entry, placeholder, help } = sections[section];
  const action = saveWorkspaceEntry.bind(null, section);
  const isLocation = section === 'orchards';
  const formKey = result === 'saved' ? items[0]?.id : undefined;
  return <div className={isLocation ? 'partner-entry-layout partner-location-layout' : 'partner-entry-layout'}>
    {isLocation ? <WorkspaceLocationForm key={formKey} profile={profile} /> :
      section === 'products' ? offerCatalogAvailable ?
      <ProductOfferForm key={formKey} locations={locations} categories={producerCategories} brands={producerBrands}
        products={producerProducts} /> :
      <div className="partner-empty"><p>کاتالوگ موقتاً در دسترس نیست.</p>
        <Link href={partnerHref('products')}>تلاش دوباره</Link>
      </div> : <form className="partner-entry-form" action={action}>
      <h3>ثبت {entry}</h3>
      <p>{help}</p>
      <label>عنوان<input name="title" maxLength={120} required /></label>
      <label>جزئیات<textarea name="details" rows={4} maxLength={1000} placeholder={placeholder} required /></label>
      <button className="partner-primary" type="submit">{section === 'bulletin' ? 'انتشار آگهی' : 'ثبت'}</button>
    </form>}
    <div>
      {!items.length ? <div className="partner-empty"><p>هنوز موردی در این بخش ثبت نشده است.</p></div> :
        <ul className={isLocation ? 'partner-records partner-location-records' : 'partner-records'}>
          {items.map(item => <li key={item.id}>
            {isLocation && item.hasPhoto && <img className="partner-location-photo" src={'/api/partner-locations/' + item.id + '/image'}
              alt={item.title} loading="lazy" />}
            <div className="partner-record-heading">
              <div><strong>{item.title}</strong><small>{item.location ? locationTypes[item.location.type] : date.format(new Date(item.createdAt))}</small></div>
              {item.owned && <form action={action}>
                <input type="hidden" name="id" value={item.id} />
                <button className="partner-remove" aria-label={`حذف ${item.title}`}>حذف</button>
              </form>}
            </div>
            {item.offer && !item.offer.locationTitle && <form className="partner-offer-location-form" action={saveProductOfferLocation}>
              <input type="hidden" name="offerId" value={item.id} />
              <label>تعیین موقعیت بارگیری برای محاسبه خودکار حمل
                <select name="locationId" required disabled={!locations?.length}>
                  <option value="">{locations?.length ? 'انتخاب باغ، مزرعه یا انبار' : 'ابتدا یک موقعیت مکانی ثبت کنید'}</option>
                  {locations?.map(location => <option key={location.id} value={location.id}>{location.title}{location.city ? ' · ' + location.city : ''}</option>)}
                </select>
              </label>
              {!locations?.length && <Link className="partner-location-link" href={partnerHref('orchards')}>ثبت موقعیت مکانی</Link>}
              <button className="partner-secondary" type="submit" disabled={!locations?.length}>ذخیره موقعیت بارگیری</button>
            </form>}
            {item.offer && <dl className="partner-offer-summary">
              <div><dt>قیمت هر {item.offer.unit}</dt><dd>{offerPrice.format(item.offer.price)} کارسا</dd></div>
              <div><dt>موجودی تقریبی</dt><dd>{number.format(item.offer.stock)} {item.offer.unit}</dd></div>
              {item.offer.harvestDate && <div><dt>برداشت تقریبی</dt><dd>{date.format(new Date(item.offer.harvestDate + 'T12:00:00Z'))}</dd></div>}
              <div><dt>کد محصول</dt><dd><bdi>{item.offer.sku}</bdi></dd></div>
              {item.offer.locationTitle && <div><dt>موقعیت مکانی</dt><dd>{item.offer.locationTitle}</dd></div>}
            </dl>}
            {item.location && <div className="partner-location-address">
              <span>{[item.location.province, item.location.city].join('، ')}</span>
              <a className="partner-location-link" href={`https://www.openstreetmap.org/?mlat=${item.location.latitude}&mlon=${item.location.longitude}#map=15/${item.location.latitude}/${item.location.longitude}`}
                target="_blank" rel="noopener noreferrer">مشاهده روی نقشه</a>
            </div>}
            {item.details && <p>{item.details}</p>}
          </li>)}
        </ul>}
    </div>
  </div>;
}



const serviceLabels = {
  driver: 'راننده و حمل‌ونقل', warehouse: 'انبارداری', harvest: 'برداشت محصول',
  labor: 'نیروی کار', supervisor: 'ناظر خدمات', quality: 'کنترل کیفیت', other: 'سایر خدمات',
};
const producerLabels = { orchard: 'باغدار', farm: 'کشاورز', dairy: 'دامدار و لبنیات', greenhouse: 'گلخانه‌دار', other: 'تولیدکننده' };
const reviewLabels = { pending: 'در انتظار بررسی', approved: 'تأیید شده', rejected: 'نیازمند اصلاح' };
const sellerSteps = [
  ['pending', 'accepted', 'در انتظار بررسی', 'پذیرفتن سفارش'],
  ['accepted', 'preparing', 'پذیرفته‌شده', 'شروع آماده‌سازی'],
  ['preparing', 'ready', 'در حال آماده‌سازی', 'اعلام آماده بودن برای بارگیری'],
];
function SellerOrderCard({ order, currencyPreference = 'KARSA', rateTomanPerKarsha = null }) {
  const step = sellerSteps.find(row => row[0] === order.status);
  return <article className="seller-order-card">
    <header><div><span>سفارش</span><strong><bdi>{order.orderNumber || order.id.slice(0, 12)}</bdi></strong><small>{orderDateTime(order.createdAt)}</small></div>
      <span className={'seller-fulfillment-state state-' + order.status}>{order.statusLabel}</span></header>
    <div className="seller-order-buyer"><span>مشتری</span><strong>{order.buyer?.name || 'مشتری ساری‌چین'}</strong>
      {(order.buyer?.city || order.buyer?.province) && <small>{[order.buyer.city, order.buyer.province].filter(Boolean).join('، ')}</small>}</div>
    <ul className="seller-order-lines">{(order.items || []).map(line => <li key={line.id}>
      <span>{line.name}</span><strong>{number.format(line.quantity)} {line.unitName || line.unit || 'واحد'}</strong>
    </li>)}</ul>
    <div className="seller-order-foot"><span>{number.format(order.itemCount)} قلم کالا</span><strong>{money(order.total, currencyPreference, rateTomanPerKarsha)}</strong></div>
    {order.delivery?.dispatchDate && <p className="seller-order-delivery">زمان ارسال: {order.delivery.dispatchDate}{order.delivery.slot ? ' · ' + order.delivery.slot : ''}</p>}
    {step && <form action={updateSellerOrderStatus} className="seller-order-action">
      <input type="hidden" name="orderId" value={order.id}/>
      <input type="hidden" name="status" value={step[1]}/>
      <button className="partner-primary" disabled={!order.allowedToPrepare}>
        {!order.allowedToPrepare ? 'در انتظار تأیید پرداخت کارسای مشتری' : step[2] === 'در انتظار بررسی' ? 'پذیرش سفارش' : step[3]}
      </button>
    </form>}
    {order.status === 'ready' && <p className="seller-order-done"><FontAwesomeIcon icon={faCircleCheck}/> کالا آماده بارگیری است و در فهرست سفارش‌های رانندگان قرار گرفته است.</p>}
    {order.status === 'handed_over' && <p className="seller-order-done"><FontAwesomeIcon icon={faCircleCheck}/> بارگیری و تحویل کالا توسط راننده ثبت شده است.</p>}
  </article>;
}

const sellerTraceReasonLabels = {
  order_not_found_in_core: 'این شماره سفارش در هسته سفارش‌های دهات پیدا نشد.',
  seller_items_not_found: 'هیچ قلمی از این سفارش به شناسه فروشنده این حساب متصل نیست. ارتباط عرضه و شناسه فروشنده باید بررسی شود.',
  terminal_order_status: 'وضعیت سفارش پایانی است و دیگر در سفارش‌های قابل پردازش نمایش داده نمی‌شود.',
  payment_not_paid: 'وضعیت پرداخت سفارش هنوز تأییدشده نیست.',
  settlement_not_held: 'پرداخت سفارش در حساب واسط در وضعیت نگهداری‌شده قرار ندارد.',
  escrow_account_missing: 'حساب واسط پرداخت برای این سفارش مشخص نشده است.',
};

function SellerOrderDiagnostics({ diagnostics, traceOrderNumber = '', selectedStatus = 'active', hasOrders = false }) {
  const target = diagnostics?.targetOrder;
  const matchesCurrentFilter = Boolean(target?.visibleInSellerList && (selectedStatus === 'completed'
    ? target.fulfillmentStatus === 'handed_over' : target.fulfillmentStatus !== 'handed_over'));
  return <details className="seller-fulfillment-diagnostics" open={Boolean(traceOrderNumber) || !hasOrders}>
    <summary>گزارش فنی و ردیابی سفارش‌های دریافتی</summary>
    <form method="get" action="/partners" className="seller-fulfillment-trace-form">
      <input type="hidden" name="section" value="fulfillment" />
      <input type="hidden" name="fulfillmentStatus" value={selectedStatus} />
      <label>
        <span>شماره سفارش مشتری</span>
        <input name="traceOrderNumber" defaultValue={traceOrderNumber} placeholder="مثلاً SC050913010001" autoComplete="off" />
      </label>
      <button type="submit">ردیابی سفارش</button>
      {traceOrderNumber && <Link href={partnerHref('fulfillment') + '&fulfillmentStatus=' + selectedStatus}>پاک‌کردن</Link>}
    </form>
    <div className="seller-fulfillment-diagnostics-body">
      <p>اقلام متصل به حساب فروشنده: <strong>{number.format(diagnostics?.sellerLineCount ?? 0)}</strong></p>
      <p>سفارش‌های اخیر شناسایی‌شده: <strong>{number.format(diagnostics?.recentSellerOrdersFound ?? 0)}</strong></p>
      {target && <section className="seller-fulfillment-trace-result">
        <h3>نتیجه بررسی سفارش <bdi dir="ltr">{target.orderNumber || traceOrderNumber}</bdi></h3>
        {!target.found
          ? <p className="seller-fulfillment-trace-warning">{sellerTraceReasonLabels[target.reason] || 'سفارش در هسته پیدا نشد.'}</p>
          : <>
            <p>وضعیت سفارش: <strong>{orderStatusLabels[target.orderStatus] || target.orderStatus}</strong></p>
            <p>اقلام کل سفارش: <strong>{number.format(target.totalLineCount || 0)}</strong> · اقلام متصل به این فروشنده: <strong>{number.format(target.sellerLineCount || 0)}</strong></p>
            <p>پرداخت: <strong>{target.paymentStatus}</strong> · وضعیت تسویه: <strong>{target.settlementStatus}</strong></p>
            <p>وضعیت پردازش فروشنده: <strong>{target.fulfillmentStatus}</strong></p>
            <p>قابل نمایش در فهرست فروشنده: <strong>{target.visibleInSellerList ? 'بله' : 'خیر'}</strong></p>
            <p>مطابق فیلتر فعلی ({selectedStatus === 'completed' ? 'تحویل به حمل' : 'در جریان'}): <strong>{matchesCurrentFilter ? 'بله' : 'خیر'}</strong></p>
            <p>اجازه شروع پردازش: <strong>{target.canProcess ? 'دارد' : 'ندارد'}</strong></p>
            {!!target.reasons?.length
              ? <ul>{target.reasons.map(reason => <li key={reason}>{sellerTraceReasonLabels[reason] || reason}</li>)}</ul>
              : <p className="seller-fulfillment-trace-success">سفارش به این فروشنده متصل است و مانع فنی برای نمایش یا شروع پردازش پیدا نشد.</p>}
            <small>زمان ثبت: {orderDateTime(target.createdAt)}</small>
          </>}
      </section>}
      {diagnostics?.latestOrders?.length > 0 && <section>
        <h3>آخرین سفارش‌های متصل به این حساب</h3>
        <ul className="seller-fulfillment-trace-latest">
          {diagnostics.latestOrders.map((order, index) => <li key={order.orderNumber || index}>
            <strong><bdi dir="ltr">{order.orderNumber || 'بدون شماره'}</bdi></strong>
            <span>{orderStatusLabels[order.orderStatus] || order.orderStatus}</span>
            <small>{orderDateTime(order.createdAt)}</small>
          </li>)}
        </ul>
      </section>}
      {!diagnostics && <p>گزارش فنی در دسترس نیست؛ ارتباط با سرویس ردیابی سفارش را بررسی کنید.</p>}
    </div>
  </details>;
}

function SellerOrders({ data, selectedStatus = 'active', diagnostics, traceOrderNumber = '', currencyPreference = 'KARSA', rateTomanPerKarsha = null }) {
  const tabs = [['active','در جریان',data?.counts?.active || 0],['completed','تحویل به حمل',data?.counts?.handed_over || 0]];
  return <section className="seller-fulfillment">
    <SellerOrderDiagnostics diagnostics={diagnostics} traceOrderNumber={traceOrderNumber} selectedStatus={selectedStatus} hasOrders={Boolean(data?.items?.length)} />
    <div className="seller-fulfillment-intro"><div><h2>سفارش‌هایی که باید آماده و تحویل دهید</h2>
      <p>فقط اقلامی نمایش داده می‌شود که از عرضه‌های ثبت‌شده توسط حساب شما خریداری شده‌اند.</p></div>
      <div className="seller-fulfillment-total"><strong>{number.format(data?.counts?.active || 0)}</strong><span>سفارش فعال</span></div>
    </div>
    <nav className="seller-fulfillment-tabs" aria-label="فیلتر سفارش‌های قابل پردازش">{tabs.map(([key,label,count])=><Link key={key} href={partnerHref('fulfillment') + '&fulfillmentStatus=' + key} className={selectedStatus===key?'active':''} aria-current={selectedStatus===key?'page':undefined}>{label}<b>{number.format(count)}</b></Link>)}</nav>
    {!data?.items?.length ? <div className="partner-empty"><p>{selectedStatus === 'completed' ? 'هنوز سفارشی به حمل‌کننده تحویل نشده است.' : 'در حال حاضر سفارش قابل پردازشی برای عرضه‌های شما ثبت نشده است.'}</p>
      <Link href={partnerHref('products')}>مدیریت عرضه‌های من</Link></div> :
      <div className="seller-order-grid">{data.items.map(order=><SellerOrderCard key={order.id} order={order} currencyPreference={currencyPreference} rateTomanPerKarsha={rateTomanPerKarsha}/>)}</div>}
  </section>;
}
function DashboardOverview({ profile, overviewData }) {
  const orders = overviewData?.sellerOrders || { items: [], counts: {}, total: 0 };
  const offers = overviewData?.offers?.total ?? 0;
  const locations = overviewData?.locations?.total ?? 0;
  const tasks = [];
  const addTask = (id,title,description,href,priority='normal') => tasks.push({id,title,description,href,priority});
  if (!profile.fullName || !profile.city || !profile.email) addTask('profile','تکمیل اطلاعات پایه','نام، شهر و راه ارتباطی حساب را بررسی کنید.',partnerHref('profile'),'high');
  if (!profile.customerType) addTask('buyer','تعیین نوع مشتری','نوع خرید خود را مشخص کنید تا خدمات متناسب نمایش داده شود.',partnerHref('profile'));
  else if (!profile.deliveryAddresses?.length) addTask('delivery-address','ثبت نشانی تحویل','برای خرید و دریافت سفارش، دست‌کم یک نشانی تحویل ثبت کنید.',partnerHref('profile'));
  if (profile.producerType) {
    if (!profile.productionActivity) addTask('production-activity','تکمیل شرح فعالیت تولیدی','نوع محصول یا فعالیت تولیدی خود را دقیق‌تر معرفی کنید.',partnerHref('profile'));
    if (profile.sellerStatus === 'pending') addTask('seller-review','تأیید نقش تولیدکننده','درخواست تولیدکنندگی در انتظار بررسی مدیریت است.',partnerHref('profile'));
    else if (profile.sellerStatus === 'rejected') addTask('seller-fix','اصلاح مدارک تولیدکننده','درخواست تولیدکنندگی نیازمند اصلاح یا تکمیل اطلاعات است.',partnerHref('profile'),'high');
    else if (profile.sellerStatus === 'approved') {
      if (!locations) addTask('location','ثبت محل تولید یا بارگیری','برای عرضه محصولات، باغ، مزرعه، دامداری یا انبار خود را ثبت کنید.',partnerHref('orchards'),'high');
      if (!offers) addTask('offer','ثبت اولین عرضه محصول','محصول، قیمت و موجودی قابل فروش خود را معرفی کنید.',partnerHref('products'));
      else if ((overviewData?.offers?.items || []).some(item => item.offer && !item.offer.locationTitle)) addTask('offer-location','تعیین محل بارگیری عرضه‌ها','برای عرضه‌های ثبت‌شده، محل بارگیری را مشخص کنید تا هماهنگی حمل دقیق‌تر انجام شود.',partnerHref('products'));
    }
  }
  const services = profile.serviceTypes || [];
  if (services.length) {
    if (!profile.serviceArea) addTask('service-area','تعیین محدوده فعالیت خدماتی','استان‌ها یا شهرهایی را که در آن خدمات ارائه می‌کنید ثبت کنید.',partnerHref('profile'));
    if (services.includes('driver')) {
      if (!overviewData?.vehicle?.vehicle) addTask('vehicle','ثبت مشخصات وسیله نقلیه','اطلاعات خودرو و مدارک رانندگی را تکمیل کنید.',partnerHref('profile'),'high');
      else if (profile.driverStatus === 'pending') addTask('driver-review','تأیید مدارک راننده','مدارک رانندگی در انتظار بررسی است.',partnerHref('profile'));
      else if (profile.driverStatus === 'rejected') addTask('driver-fix','اصلاح مدارک راننده','مدارک رانندگی نیازمند اصلاح است.',partnerHref('profile'),'high');
    }
    if (services.some(type => ['supervisor','quality'].includes(type))) {
      if (!profile.serviceCredential) addTask('specialist-credential','ثبت مدرک یا تخصص','مدرک یا توضیح صلاحیت تخصصی خود را تکمیل کنید.',partnerHref('profile'),'high');
      if (profile.specialistStatus === 'pending') addTask('specialist-review','تأیید صلاحیت تخصصی','مدارک ناظر یا کنترل کیفیت در انتظار بررسی است.',partnerHref('profile'));
      else if (profile.specialistStatus === 'rejected') addTask('specialist-fix','اصلاح مدارک تخصصی','اطلاعات صلاحیت تخصصی را بازبینی کنید.',partnerHref('profile'),'high');
    }
  }
  (orders.items || []).filter(order => order.status !== 'handed_over').slice(0,5).forEach(order => {
    const stage = sellerSteps.find(row=>row[0]===order.status);
    addTask('order-'+order.id, (stage?.[3] || 'پیگیری سفارش') + ' · ' + (order.orderNumber || order.id.slice(0,8)),
      (order.items || []).map(item=>item.name).slice(0,2).join('، '),partnerHref('fulfillment'),'high');
  });
  const roles = [
    profile.customerType && {label:({consumer:'مشتری نهایی',retailer:'خرده‌فروش',wholesaler:'خریدار عمده',other:'مشتری'})[profile.customerType] || 'مشتری',tone:'buyer'},
    profile.producerType && {label:producerLabels[profile.producerType] || 'تولیدکننده',tone:'producer'},
    ...services.map(type=>({label:serviceLabels[type] || type,tone:'service'})),
  ].filter(Boolean);
  const activeOrders = orders.counts?.active || 0;
  return <div className="partner-overview">
    <section className="partner-overview-hero">
      <div><span className="partner-overview-eyebrow">میز کار ساری‌چین</span><h2>{profile.fullName ? profile.fullName + '، خوش آمدید' : 'به پنل ساری‌چین خوش آمدید'}</h2>
        <p>وضعیت فعالیت‌ها، سفارش‌ها و کارهای بعدی شما در یک نگاه.</p>
        <div className="partner-role-chips">{roles.length ? roles.map((role,index)=><span key={index} className={'role-'+role.tone}>{role.label}</span>) : <span>حساب کاربری</span>}</div>
      </div>
      <Link href={partnerHref('profile')} className="partner-overview-edit">ویرایش پروفایل <FontAwesomeIcon icon={faArrowUpRightFromSquare}/></Link>
    </section>
    <section className="partner-overview-stats">
      <Link href={partnerHref('fulfillment')}><span>سفارش‌های در جریان</span><strong>{number.format(activeOrders)}</strong><small>نیازمند اقدام شما</small></Link>
      <Link href={partnerHref('fulfillment')}><span>در انتظار بررسی</span><strong>{number.format(orders.counts?.pending || 0)}</strong><small>سفارش جدید</small></Link>
      <Link href={partnerHref('fulfillment')}><span>در حال آماده‌سازی</span><strong>{number.format(orders.counts?.preparing || 0)}</strong><small>در حال انجام</small></Link>
      {profile.producerType ? <Link href={partnerHref('products')}><span>عرضه‌های فعال</span><strong>{number.format(offers)}</strong><small>محصولات ثبت‌شده</small></Link> : <Link href={partnerHref('profile')}><span>کارهای نیازمند پیگیری</span><strong>{number.format(tasks.length)}</strong><small>پیش‌نیازهای حساب</small></Link>}
    </section>
    <div className="partner-overview-columns">
      <section className="partner-task-panel"><header><div><h3>کارهای بعدی من</h3><p>اقدام‌هایی که برای تکمیل فعالیت یا پیشبرد سفارش لازم است</p></div><span>{number.format(tasks.length)} مورد</span></header>
        {!tasks.length ? <div className="partner-task-empty"><FontAwesomeIcon icon={faCircleCheck}/><strong>همه‌چیز مرتب است</strong><p>در حال حاضر اقدام ضروری ثبت نشده است.</p></div> :
          <ul>{tasks.map(task=><li key={task.id} className={task.priority==='high'?'priority-high':''}>
            <span className="partner-task-marker"><FontAwesomeIcon icon={faClipboardCheck}/></span>
            <div><strong>{task.title}</strong><p>{task.description}</p></div><Link href={task.href}>پیگیری <FontAwesomeIcon icon={faArrowLeft}/></Link>
          </li>)}</ul>}
      </section>
      <section className="partner-role-panel"><header><h3>وضعیت نقش‌ها و پیش‌نیازها</h3><Link href={partnerHref('profile')}>مشاهده پروفایل</Link></header>
        <div className="partner-role-status"><span>خریدار</span><strong>{profile.customerType ? 'فعال' : 'اطلاعات ناقص'}</strong></div>
        {profile.producerType && <div className="partner-role-status"><span>{producerLabels[profile.producerType] || 'تولیدکننده'}</span><strong>{reviewLabels[profile.sellerStatus] || 'در انتظار ثبت درخواست'}</strong></div>}
        {services.map(type=><div className="partner-role-status" key={type}><span>{serviceLabels[type] || type}</span><strong>{type==='driver' ? (reviewLabels[profile.driverStatus] || (overviewData?.vehicle?.vehicle ? 'در انتظار بررسی' : 'نیازمند ثبت وسیله')) : ['supervisor','quality'].includes(type) ? (reviewLabels[profile.specialistStatus] || 'در انتظار بررسی') : 'ثبت‌شده'}</strong></div>)}
        <div className="partner-role-status"><span>اطلاعات پایه</span><strong>{profile.fullName && profile.city ? 'تکمیل' : 'نیازمند تکمیل'}</strong></div>
        <div className="partner-role-status"><span>موقعیت‌های ثبت‌شده</span><strong>{number.format(locations)}</strong></div>
      </section>
    </div>
    <section className="partner-overview-latest"><header><h3>سفارش‌های نیازمند پیگیری</h3><Link href={partnerHref('fulfillment')}>مشاهده همه سفارش‌ها ←</Link></header>
      {orders.items?.length ? <div className="seller-order-grid">{orders.items.slice(0,2).map(order=><SellerOrderCard key={order.id} order={order} currencyPreference={profile.currencyPreference || 'KARSA'} rateTomanPerKarsha={profile.rateTomanPerKarsha}/>)}</div> :
        <div className="partner-task-empty"><p>سفارشی برای عرضه‌های شما ثبت نشده است.</p><Link href={partnerHref('products')}>مدیریت عرضه‌ها</Link></div>}
    </section>
  </div>;
}

function KarshaWallet({ wallet, currencyPreference = 'KARSA', rateTomanPerKarsha = null }) {
  const precise = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 8 });
  const transactionLabels = {
    credit: 'افزایش کارسا', migration: 'انتقال موجودی قبلی', onboarding: 'هدیه تکمیل مدارک', debit: 'کاهش کارسا',
    purchase: 'پرداخت خرید', purchase_refund: 'بازگشت وجه خرید', sale_income: 'درآمد فروش محصول', delivery_income: 'درآمد حمل سفارش', conversion: 'تبدیل به تومان', decay: 'کاهش ماهانه',
    admin_adjustment: 'اصلاح مدیریتی', admin_debit: 'کاهش مدیریتی',
  };
  const isRial = currencyPreference === 'IRR';
  const activeRate = Number(rateTomanPerKarsha ?? wallet?.rateTomanPerKarsha);
  const displayKarsa = value => isRial && activeRate > 0
    ? number.format(Math.ceil(Math.abs(Number(value || 0)) * activeRate * 10)) + ' ریال'
    : precise.format(Math.abs(Number(value || 0))) + ' کارسا';
  const signed = value => (Number(value) > 0 ? '+' : Number(value) < 0 ? '−' : '') + displayKarsa(value);
  return <div className="karsha-wallet">
    <section className="karsha-wallet-balance">
      <div><span>موجودی قابل استفاده</span><strong>{isRial ? activeRate > 0 ? number.format(Math.ceil(Number(wallet?.balance ?? 0) * activeRate * 10)) + ' ریال' : wallet?.equivalentRial == null ? 'نرخ تعیین نشده' : number.format(wallet.equivalentRial) + ' ریال' : precise.format(wallet?.balance ?? 0) + ' کارسا'}</strong></div>
      <div><span>{isRial ? 'مانده داخلی کیف پول' : 'معادل ریالی با نرخ ثبت‌شده'}</span><strong>{isRial ? precise.format(wallet?.balance ?? 0) + ' کارسا' : wallet?.equivalentRial == null ? 'نرخ تعیین نشده' : number.format(wallet.equivalentRial) + ' ریال'}</strong></div>
    </section>
    <section className="karsha-wallet-stats">
      <article><span>نرخ هر کارسا</span><strong>{activeRate > 0 ? number.format(Math.ceil(activeRate * 10)) + ' ریال' : 'تعیین نشده'}</strong></article>
      <article><span>کاهش سالانه</span><strong>{isRial ? 'اعمال نمی‌شود' : '۰٫۲٪'}</strong></article>
      <article><span>کاهش ماهانه مرکب</span><strong>{isRial ? 'اعمال نمی‌شود' : precise.format((wallet?.monthlyDecayRate ?? 0) * 100) + '٪'}</strong></article>
      <article><span>ماهگرد بعدی</span><strong>{wallet?.nextDecayAt ? dateTime.format(new Date(wallet.nextDecayAt)) : '—'}</strong></article>
    </section>
    <KarshaWalletActions />
    <section className="karsha-wallet-lots">
      <header><h3>واریزهای مصرف‌نشده</h3><small>مصرف به ترتیب قدیمی‌ترین واریز (FIFO)</small></header>
      {!wallet?.lots?.length ? <p className="partner-empty">هنوز سهمیه کارسای فعالی ثبت نشده است.</p> :
        <div className="karsha-lot-list">{wallet.lots.map(lot => <article key={String(lot.id)}>
          <div><strong>{lot.source === 'onboarding' ? 'هدیه تکمیل مدارک' : lot.source === 'legacy_migration' ? 'موجودی قبلی' : 'واریز کارسا'}</strong>
            <small>تاریخ واریز: {orderDateTime(lot.createdAt)}</small></div>
          <div><b>{displayKarsa(lot.remainingAmount)}</b><small>از {displayKarsa(lot.originalAmount)} · {isRial ? 'بدون کاهش ماهانه' : 'ماهگرد بعدی: ' + orderDateTime(lot.nextDecayAt)}</small></div>
        </article>)}</div>}
    </section>
    <section className="karsha-wallet-history">
      <header><h3>تاریخچه افزایش و کاهش کارسا</h3><small>آخرین ۲۰ تراکنش</small></header>
      {!wallet?.transactions?.length ? <p className="partner-empty">تراکنشی ثبت نشده است.</p> :
        <div className="karsha-transaction-list">{wallet.transactions.map(item => <article key={String(item._id)}>
          <div><strong>{transactionLabels[item.type] || item.type}</strong><small>{item.reason || '—'} · {orderDateTime(item.createdAt)}</small></div>
          <div className={Number(item.amount) >= 0 ? 'positive' : 'negative'}><b>{signed(item.amount)}</b><small>مانده: {displayKarsa(item.balanceAfter ?? 0)}</small></div>
        </article>)}</div>}
    </section>
    <p className="karsha-wallet-note">{isRial ? 'در حالت ریالی، کاهش ماهانه اعمال نمی‌شود؛ مانده داخلی و سوابق دفتر کل همچنان با کارسا نگهداری می‌شوند.' : 'کاهش ماهانه فقط از مانده مصرف‌نشده هر واریز و پس از ماهگرد همان واریز محاسبه می‌شود.'} نرخ تبدیل در زمان هر تراکنش ثبت می‌شود.</p>
  </div>;
}

export default function PartnerDashboard({ profile, section, result, data, dataError, unavailable, page, offerCatalogAvailable, producerCategories, producerProducts, producerBrands, locations, overviewData, activitiesData, sidebarCounts = {}, selectedStatus, selectedFulfillmentStatus, selectedOrder, orderDetail, sellerOrderDiagnostics, traceOrderNumber, children }) {
  const info = sections[section];
  const visibleSections = Object.entries(sections).filter(([key]) => key !== 'products' || profile.capabilities?.sell)
    .filter(([key]) => key !== 'bulletin');
  const message = result === 'updated' ? 'مرحله سفارش با موفقیت به‌روزرسانی شد.' : result === 'conflict' ? 'این مرحله هنوز قابل انجام نیست؛ وضعیت سفارش یا پرداخت را بررسی کنید.' : result === 'forbidden' ? 'دسترسی لازم برای این عملیات فعال نیست.' : result === 'saved' && ['bulletin', 'activities'].includes(section) ? 'درخواست حمل برای بررسی مدیریت ثبت شد.'
    : typeof result === 'string' && Object.hasOwn(feedback, result) ? feedback[result] : '';
  return <div className="catalog-page partners-page partner-dashboard" dir="rtl">
    <div className="catalog-wrap">
      <div className="partner-dash-shell">
        <aside className="partner-dash-sidebar">
          <div className="partner-dash-identity">
            <span className="partner-avatar" aria-hidden="true">{profile.fullName?.trim().slice(0, 1) || 'س'}</span>
            <div><strong>{profile.fullName || 'همکار ساری‌چین'}</strong><small>حساب ساری‌چین</small></div>
          </div>
          <div className="partner-kar-balance">
            <Link href={partnerHref('wallet')}><span>مانده کارسای مشتری</span></Link>
            <strong>{profile.currencyPreference === 'IRR' && profile.equivalentRial != null ? number.format(profile.equivalentRial) + ' ریال' : number.format(profile.karshaBalance ?? 0) + ' کارسا'}</strong>
            {profile.onboardingKarshaAwarded
              ? <small>هدیه تکمیل و تأیید مدارک به اعتبار شما افزوده شده است.</small>
              : <small>با تکمیل مدارک و تأیید اولین درخواست، ۱ کارسا هدیه دریافت می‌کنید.</small>}
            {!profile.onboardingKarshaAwarded && <Link href={partnerHref('profile')}>تکمیل مدارک و دریافت هدیه ←</Link>}
          </div>
          <nav aria-label="منوی اصلی پنل ساری‌چین">
            {visibleSections.map(([key, item]) => {
              const count = key === 'fulfillment' ? (sidebarCounts?.fulfillment ?? 0)
                : key === 'activities' ? (sidebarCounts?.activities ?? 0) : 0;
              return <Link key={key} href={partnerHref(key)}
                aria-current={key === section ? 'page' : undefined} prefetch={false}>
                <FontAwesomeIcon icon={icons[item.icon]} /><span>{item.label}</span>
                {count > 0 && <span className="partner-nav-count">{number.format(count)}</span>}
              </Link>;
            })}
          </nav>
          <form action={leaveWorkspace}><button className="partner-secondary">خروج از حساب</button></form>
        </aside>
        <section className="partner-dash-content" aria-labelledby="partner-section-title">
          <header className="partner-dash-heading">
            <div><h1 id="partner-section-title">{info.label}</h1>
              {section === 'overview' && <p>{profile.fullName ? `${profile.fullName}، خوش آمدید.` : 'به پنل همکاران خوش آمدید.'}</p>}
            </div>
            {section === 'products' && profile.capabilities?.sell && <PartnerOfferExcelActions importAction={importProductOffers} />}
          </header>
          {message && <p className="partner-dash-feedback" role={result === 'error' || result === 'invalid' ? 'alert' : 'status'}>{message}</p>}
          {section === 'overview' && <DashboardOverview profile={profile} overviewData={overviewData} />}
          {section === 'activities' && <ActivitiesWorkspace profile={profile} transportItems={activitiesData?.transportItems || []} transportError={activitiesData?.transportError || ''} marketplaceError={activitiesData?.marketplaceError || ''} logisticsOffers={activitiesData?.logisticsOffers || {}} logisticsError={activitiesData?.logisticsError || ''} />}
          {section === 'inspections' && <InspectionWorkspace />}
          {section === 'profile' && children}
          {section === 'wallet' && <KarshaWallet wallet={data} currencyPreference={profile.currencyPreference || 'KARSA'} rateTomanPerKarsha={profile.rateTomanPerKarsha} />}
          {section === 'fulfillment' && <SellerOrders data={data} selectedStatus={selectedFulfillmentStatus} diagnostics={sellerOrderDiagnostics} traceOrderNumber={traceOrderNumber} currencyPreference={profile.currencyPreference || 'KARSA'} rateTomanPerKarsha={profile.rateTomanPerKarsha} />}
          {unavailable && <div className="partner-empty" role="alert"><p>دریافت اطلاعات انجام نشد.</p>{dataError && <p>{dataError}</p>}<Link href={partnerHref(section)}>تلاش دوباره</Link></div>}
          {section === 'bulletin' ? <TransportBulletin items={data?.items || []} /> : data && !['wallet', 'fulfillment'].includes(section) && (section === 'orders' ? <Orders items={data.items} counts={data.counts} selectedStatus={selectedStatus || 'current'} selectedOrder={selectedOrder} orderDetail={orderDetail} currencyPreference={profile.currencyPreference || 'KARSA'} rateTomanPerKarsha={profile.rateTomanPerKarsha} /> :
            <WorkspaceEntries section={section} items={data.items} offerCatalogAvailable={offerCatalogAvailable}
              producerCategories={producerCategories} producerProducts={producerProducts} producerBrands={producerBrands}
              locations={locations} profile={profile} result={result} />)}
          {data && (page > 1 || page * data.limit < data.total) &&
            <nav className="partner-pagination" aria-label="صفحه‌بندی">
              {page > 1 && <Link href={partnerHref(section) + (section === 'orders' ? '&status=' + (selectedStatus || 'current') : section === 'fulfillment' ? '&fulfillmentStatus=' + (selectedFulfillmentStatus || 'active') : '') + '&page=' + (page - 1)}>صفحهٔ قبل</Link>}
              <span>{number.format(page)}</span>
              {page * data.limit < data.total && <Link href={partnerHref(section) + (section === 'orders' ? '&status=' + (selectedStatus || 'current') : '') + '&page=' + (page + 1)}>صفحهٔ بعد</Link>}
            </nav>}
        </section>
      </div>
    </div>
  </div>;
}
