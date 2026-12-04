import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import PartnerProfile, { PartnerProfileEditor } from '../../../components/Partners/PartnerProfile';
import PartnerDashboard from '../../../components/Partners/PartnerDashboard';
import { sections } from '../../../components/Partners/workspaceSections';
import { loginMessages } from '../../../lib/loginMessages';
import { partnerBackend, partnerSessionCookie } from '../../../lib/partnerBackend';
import { readCatalog } from '../../../components/Products/catalog-data';

export const metadata = { title: 'فروشندگان و همکاران ساری‌چین', robots: { index: false, follow: true } };

export default async function PartnersPage({ searchParams }) {
  const { login, returnTo, section: selected, page: requestedPage, result: feedback, status: selectedStatus, fulfillmentStatus: requestedFulfillmentStatus, order: selectedOrder } = await searchParams;
  const returnToCart = returnTo === 'cart';
  const section = typeof selected === 'string' && Object.hasOwn(sections, selected) ? selected : 'overview';
  const page = typeof requestedPage === 'string' && /^[1-9]\d{0,3}$/.test(requestedPage) ? Number(requestedPage) : 1;
  const status = ['current', 'completed', 'returned', 'cancelled'].includes(selectedStatus) ? selectedStatus : 'current';
  const fulfillmentStatus = ['active', 'completed'].includes(requestedFulfillmentStatus) ? requestedFulfillmentStatus : 'active';
  const orderId = typeof selectedOrder === 'string' && /^[a-f0-9]{64}$/.test(selectedOrder) ? selectedOrder : '';
  if (typeof login === 'string' && Object.hasOwn(loginMessages, login)) {
    return <PartnerProfile returnToCart={returnToCart} initialMessage={loginMessages[login]} />;
  }
  const token = (await cookies()).get(partnerSessionCookie)?.value;
  if (!token) return <PartnerProfile returnToCart={returnToCart} />;

  let profile;
  try {
    const result = await partnerBackend('/web/profile', { token });
    if (result.status === 401) return <PartnerProfile returnToCart={returnToCart} initialMessage="نشست پایان یافته است. دوباره وارد شوید." />;
    if (result.ok) profile = await result.json();
  } catch {
    // The login form offers a way to retry when the backend is unavailable.
  }
  if (!profile) return <PartnerProfile returnToCart={returnToCart} initialMessage="دریافت پروفایل انجام نشد. دوباره تلاش کنید." />;
  const serviceTypes = Array.isArray(profile.serviceTypes) ? profile.serviceTypes : [];

  if (returnToCart) redirect('/cart');
  if (section === 'bulletin') redirect('/partners?section=activities');
  if (section === 'logistics' && !serviceTypes.includes('driver')) redirect('/partners?section=profile');

  let data;
  let dataError = '';
  let overviewData = null;
  let activitiesData = { transportItems: [], transportError: '' };
  let logisticsData = { marketplaceItems: [], marketplaceError: '', logisticsOffers: { singleOrders: [], pendingSingleOrders: [], consolidatedShipments: [], activeConsolidatedShipments: [], diagnostics: {} }, logisticsError: '' };
  const canOffer = section === 'products' && profile.capabilities?.sell === true;
  if (section === 'products' && !profile.capabilities?.sell) redirect('/partners?section=profile');
  const offerCatalog = canOffer ? await readCatalog() : null;
  const upgradeCatalog = section === 'profile' ? await readCatalog() : null;
  const upgradeCategories = upgradeCatalog ? Object.entries(upgradeCatalog.categories)
    .filter(([id]) => id !== 'uncategorized')
    .map(([id, category]) => ({
      _id: id, name: category.name,
      parentId: category.parentId ? String(category.parentId) : null,
      level: Number(category.level) || 1,
    })) : [];
  const allowedCategoryIds = new Set(profile.allowedProductCategoryIds || []);
  const producerCategories = offerCatalog ? Object.fromEntries(Object.entries(offerCatalog.categories)
    .filter(([id]) => allowedCategoryIds.has(id))) : {};
  const producerProducts = offerCatalog ? offerCatalog.catalog.flatMap(product => [product, ...product.variants])
    .filter(product => allowedCategoryIds.has(product.category))
    .map(({ id, name, code, brand, brandId, category, unit, producerPriceRange }) => ({ id, name, code, brand, brandId, category, unit, producerPriceRange })) : [];
  const producerBrandIds = new Set(producerProducts.map(product => product.brandId).filter(Boolean));
  const producerBrands = offerCatalog
    ? offerCatalog.brands.filter(brand => producerBrandIds.has(brand._id))
    : [];
  const locations = canOffer ? partnerBackend('/web/workspace/orchards/options', { token })
    .then(response => response.ok ? response.json() : null).catch(() => null) : null;
  const isList = section !== 'overview' && section !== 'profile' && section !== 'inspections' && section !== 'activities' && section !== 'logistics';
  if (isList) {
    try {
      const path = section === 'orders' ? '/web/orders' : section === 'bulletin' ? '/web/transport-orders' : section === 'wallet' ? '/web/karsha' : section === 'fulfillment' ? '/web/workspace/seller-orders' : '/web/workspace/' + section;
      const query = new URLSearchParams({ page, limit: 10, ...(section === 'orders' && { status }), ...(section === 'fulfillment' && { status: fulfillmentStatus }) });
      const result = await partnerBackend(path, { token, query: query.toString() });
      if (result.status === 401) return <PartnerProfile returnToCart={returnToCart} initialMessage="نشست پایان یافته است. دوباره وارد شوید." />;
      if (result.ok) {
        data = await result.json();
      } else {
        const problem = await result.json().catch(() => null);
        dataError = typeof problem?.message === 'string'
          ? problem.message
          : `دریافت اطلاعات از سرور ناموفق بود (HTTP ${result.status}).`;
      }

    } catch (failure) {
      console.error('[partners] Failed to load section:', section, failure);
      dataError = failure?.name === 'TimeoutError' || failure?.name === 'AbortError'
        ? 'پاسخ سرور بیش از زمان مجاز طول کشید. وضعیت اجرای بک‌اند را بررسی کنید.'
        : 'ارتباط با بک‌اند برقرار نشد. آدرس BACKEND_URL و روشن بودن سرویس بک‌اند را بررسی کنید.';
    }
  }
  if (section === 'activities' && serviceTypes.includes('driver')) {
    const transportResult = await partnerBackend('/web/transport-orders', {
      token, signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (transportResult?.status === 401) {
      return <PartnerProfile returnToCart={returnToCart} initialMessage="نشست پایان یافته است. دوباره وارد شوید." />;
    }
    if (transportResult?.ok) {
      const payload = await transportResult.json();
      activitiesData.transportItems = Array.isArray(payload.items) ? payload.items : [];
    } else {
      const problem = await transportResult?.json().catch(() => null);
      activitiesData.transportError = typeof problem?.message === 'string'
        ? problem.message : 'دریافت آگهی‌های حمل‌ونقل انجام نشد. دوباره تلاش کنید.';
    }
  }

  if (section === 'logistics' && serviceTypes.includes('driver') && profile.capabilities?.drive) {
    const [marketplaceResult, logisticsResult] = await Promise.all([
      partnerBackend('/web/workspace/driver/orders', { token, signal: AbortSignal.timeout(6500) }).catch(() => null),
      partnerBackend('/logistics/driver/offers', { token, signal: AbortSignal.timeout(8000) }).catch(() => null),
    ]);
    if (marketplaceResult?.status === 401 || logisticsResult?.status === 401) {
      return <PartnerProfile returnToCart={returnToCart} initialMessage="نشست پایان یافته است. دوباره وارد شوید." />;
    }
    if (marketplaceResult?.ok) {
      const payload = await marketplaceResult.json();
      logisticsData.marketplaceItems = Array.isArray(payload.items) ? payload.items : [];
    } else {
      const problem = await marketplaceResult?.json().catch(() => null);
      logisticsData.marketplaceError = typeof problem?.message === 'string'
        ? problem.message : 'دریافت سفارش‌های آماده حمل انجام نشد.';
    }
    if (logisticsResult?.ok) {
      const payload = await logisticsResult.json();
      logisticsData.logisticsOffers = {
        singleOrders: Array.isArray(payload.singleOrders) ? payload.singleOrders : [],
        pendingSingleOrders: Array.isArray(payload.pendingSingleOrders) ? payload.pendingSingleOrders : [],
        consolidatedShipments: Array.isArray(payload.consolidatedShipments) ? payload.consolidatedShipments : [],
        activeConsolidatedShipments: Array.isArray(payload.activeConsolidatedShipments) ? payload.activeConsolidatedShipments : [],
        diagnostics: payload.diagnostics && typeof payload.diagnostics === 'object' ? payload.diagnostics : {},
      };
    } else {
      const problem = await logisticsResult?.json().catch(() => null);
      logisticsData.logisticsError = typeof problem?.message === 'string'
        ? problem.message : 'دریافت پیشنهادهای موتور لجستیک انجام نشد.';
    }
  }
  if (section === 'overview') {
    const requests = [
      partnerBackend('/web/workspace/seller-orders', { token, query: 'page=1&limit=100&status=active' }),
      profile.producerType ? partnerBackend('/web/workspace/products', { token, query: 'page=1&limit=100' }) : Promise.resolve(null),
      profile.producerType ? partnerBackend('/web/workspace/orchards', { token, query: 'page=1&limit=100' }) : Promise.resolve(null),
      profile.serviceTypes?.includes('driver') ? partnerBackend('/web/workspace/transport/vehicle', { token }) : Promise.resolve(null),
    ];
    const [sellerResult, offersResult, locationsResult, vehicleResult] = await Promise.all(requests.map(p => p.catch(() => null)));
    overviewData = {
      sellerOrders: sellerResult?.ok ? await sellerResult.json() : { items: [], total: 0, counts: {} },
      offers: offersResult?.ok ? await offersResult.json() : null,
      locations: locationsResult?.ok ? await locationsResult.json() : null,
      vehicle: vehicleResult?.ok ? await vehicleResult.json() : null,
    };
  }
  let orderDetail;
  if (section === 'orders' && orderId) {
    try {
      const detail = await partnerBackend('/web/orders/' + orderId, { token });
      if (detail.ok) orderDetail = await detail.json();
    } catch {
      orderDetail = null;
    }
  }
  // Keep the actionable counts in sync with the same server-side feeds used by the workspace.
  const [sellerBadgeResult, transportBadgeResult, marketplaceBadgeResult, logisticsBadgeResult] = await Promise.all([
    profile.producerType || profile.capabilities?.sell
      ? (section === 'fulfillment' || section === 'overview'
          ? Promise.resolve(null)
          : partnerBackend('/web/workspace/seller-orders', { token, query: 'page=1&limit=1&status=active' }).catch(() => null))
      : Promise.resolve(null),
    serviceTypes.includes('driver') && section !== 'activities'
      ? partnerBackend('/web/transport-orders', { token }).catch(() => null)
      : Promise.resolve(null),
    serviceTypes.includes('driver') && section !== 'logistics'
      ? partnerBackend('/web/workspace/driver/orders', { token }).catch(() => null)
      : Promise.resolve(null),
    serviceTypes.includes('driver') && section !== 'logistics'
      ? partnerBackend('/logistics/driver/offers', { token }).catch(() => null)
      : Promise.resolve(null),
  ]);
  const [sellerOrdersForBadge, transportForBadge, marketplaceForBadge, logisticsForBadge] = await Promise.all([
    sellerBadgeResult?.ok ? sellerBadgeResult.json().catch(() => null) : Promise.resolve(null),
    transportBadgeResult?.ok ? transportBadgeResult.json().catch(() => null) : Promise.resolve(null),
    marketplaceBadgeResult?.ok ? marketplaceBadgeResult.json().catch(() => null) : Promise.resolve(null),
    logisticsBadgeResult?.ok ? logisticsBadgeResult.json().catch(() => null) : Promise.resolve(null),
  ]);
  const sellerBadgeData = section === 'fulfillment' ? data
    : section === 'overview' ? overviewData?.sellerOrders : sellerOrdersForBadge;
  const transportBadgeItems = section === 'activities' ? activitiesData.transportItems
    : (Array.isArray(transportForBadge?.items) ? transportForBadge.items : []);
  const logisticsBadgeItems = section === 'logistics'
    ? logisticsData.marketplaceItems
    : (Array.isArray(marketplaceForBadge?.items) ? marketplaceForBadge.items : []);
  const logisticsBadgeOffers = section === 'logistics' ? logisticsData.logisticsOffers : (logisticsForBadge || {});
  const logisticsCount = logisticsBadgeItems.filter(item => !item?.logistics?.shipmentId).length
    + (Array.isArray(logisticsBadgeOffers.pendingSingleOrders) ? logisticsBadgeOffers.pendingSingleOrders.length : 0)
    + (Array.isArray(logisticsBadgeOffers.consolidatedShipments) ? logisticsBadgeOffers.consolidatedShipments.length : 0)
    + (Array.isArray(logisticsBadgeOffers.activeConsolidatedShipments) ? logisticsBadgeOffers.activeConsolidatedShipments.length : 0);
  const sidebarCounts = {
    fulfillment: Math.max(0, Number(sellerBadgeData?.counts?.active ?? sellerBadgeData?.total ?? 0) || 0),
    activities: transportBadgeItems.filter(item => item?.kind === 'job' && item.status === 'approved').length,
    logistics: Math.max(0, Number(logisticsCount) || 0),
  };

  return <PartnerDashboard profile={profile} section={section} data={data} dataError={dataError} page={page} result={feedback}
    selectedStatus={status} selectedFulfillmentStatus={fulfillmentStatus} selectedOrder={orderId} orderDetail={orderDetail} offerCatalogAvailable={Boolean(offerCatalog && !offerCatalog.unavailable)} producerCategories={producerCategories}
    producerProducts={producerProducts} producerBrands={producerBrands} locations={await locations} overviewData={overviewData} activitiesData={activitiesData} logisticsData={logisticsData} sidebarCounts={sidebarCounts} unavailable={isList && !data}>
    {section === 'profile' && <PartnerProfileEditor initialProfile={profile} categories={upgradeCategories} />}
  </PartnerDashboard>;
}
