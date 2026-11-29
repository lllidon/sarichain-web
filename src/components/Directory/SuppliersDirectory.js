'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faAddressBook, faLocationDot, faPhone, faBuilding, faBoxOpen,
  faGlobe, faEnvelope, faLeaf, faFilePdf,
} from '@fortawesome/free-solid-svg-icons';
import '../Products/CategoriesPage.css';
import './SuppliersDirectory.css';

const sessionKey = 'sarichain-directory-token';
const number = new Intl.NumberFormat('fa-IR');

async function request(resource, { token, query, body, signal } = {}) {
  const response = await fetch('/api/directory/' + resource + (query ? '?' + new URLSearchParams(query) : ''), {
    signal, cache: 'no-store',
    ...(body && { method: 'POST', body: JSON.stringify(body) }),
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: 'Bearer ' + token }),
    },
  });
  if (!response.ok) throw Object.assign(new Error('Request failed'), { status: response.status });
  return response.json();
}

function categoryName(categories, categoryId, subcategoryId) {
  const category = categories.find(item => item.id === categoryId);
  const subcategory = category?.subcategories.find(item => item.id === subcategoryId);
  return { category: category?.name || 'سایر تجهیزات', subcategory: subcategory?.name || '' };
}

function ProductCard({ product, categories }) {
  const labels = categoryName(categories, product.categoryId, product.subcategoryId);
  return (
    <article className="supplier-product-card">
      <div className="supplier-product-image">
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.title} loading="lazy" />
          : <div className="supplier-product-placeholder"><FontAwesomeIcon icon={faBoxOpen} /></div>}
      </div>
      <div className="supplier-product-content">
        <span className="supplier-product-category">{labels.category} / {labels.subcategory}</span>
        <h3>{product.title}</h3>
        {product.brand && <p className="supplier-product-brand">برند یا سازنده: {product.brand}</p>}
        {product.description && <p className="supplier-product-description">{product.description}</p>}
      </div>
      <span className="supplier-product-disclaimer">معرفی محصول · بدون قیمت‌گذاری</span>
    </article>
  );
}

function SupplierOfficialCatalog({ asset, token }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => { if (blobUrl) URL.revokeObjectURL(blobUrl); }, [blobUrl]);
  if (!asset?.url) return null;

  async function loadAsset() {
    const id = asset.url.split('/').pop();
    if (!/^[a-f0-9]{64}$/.test(id || '')) { setError('نشانی کاتالوگ معتبر نیست.'); return; }
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/directory/assets/' + id, {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store',
      });
      if (!response.ok) throw new Error(response.status === 401 ? 'برای مشاهده کاتالوگ دوباره وارد شوید.' : 'دریافت کاتالوگ انجام نشد.');
      const url = URL.createObjectURL(await response.blob());
      setBlobUrl(current => { if (current) URL.revokeObjectURL(current); return url; });
    } catch (failure) {
      setError(failure.message || 'دریافت کاتالوگ انجام نشد.');
    } finally { setLoading(false); }
  }

  return (
    <section className="supplier-official-catalog">
      <div><FontAwesomeIcon icon={faFilePdf} /><span><strong>کاتالوگ رسمی شرکت</strong><small>{asset.fileName}</small></span></div>
      {blobUrl ? (
        <div className="supplier-official-catalog-actions">
          <a href={blobUrl} target="_blank" rel="noreferrer">مشاهده کاتالوگ</a>
          <a href={blobUrl} download={asset.fileName}>دریافت فایل</a>
        </div>
      ) : <button type="button" disabled={loading} onClick={loadAsset}>{loading ? 'در حال دریافت…' : 'بارگذاری برای مشاهده'}</button>}
      {error && <small role="alert">{error}</small>}
      {blobUrl && asset.mimeType?.startsWith('image/') && <a href={blobUrl} target="_blank" rel="noreferrer" className="supplier-official-catalog-preview"><img src={blobUrl} alt="کاتالوگ رسمی شرکت" loading="lazy" /></a>}
    </section>
  );
}

function SupplierCard({ supplier, categories, token, expanded, onToggle }) {
  const products = supplier.products || [];
  const visibleProducts = expanded ? products : products.slice(0, 4);
  return (
    <article className="supplier-company-card">
      <header className="supplier-company-heading">
        <div className="supplier-company-mark"><FontAwesomeIcon icon={faBuilding} /></div>
        <div className="supplier-company-identity">
          <h2>{supplier.name}</h2>
          <p><FontAwesomeIcon icon={faLocationDot} /> {supplier.city}، {supplier.province}</p>
          {supplier.description && <p className="supplier-company-description">{supplier.description}</p>}
        </div>
        <span className="supplier-company-count">{number.format(products.length)} محصول</span>
      </header>

      {supplier.catalogAsset && <SupplierOfficialCatalog asset={supplier.catalogAsset} token={token} />}

      {products.length ? (
        <div className="supplier-products-grid">
          {visibleProducts.map(product => <ProductCard key={product._id} product={product} categories={categories} />)}
        </div>
      ) : (
        <div className="supplier-no-products"><FontAwesomeIcon icon={faLeaf} /> اطلاعات محصولات این مجموعه در حال تکمیل است.</div>
      )}

      {products.length > 4 && (
        <button type="button" className="supplier-show-more" onClick={onToggle}>
          {expanded ? 'نمایش کمتر' : 'مشاهده همه محصولات'}
          <span>{number.format(products.length)}</span>
        </button>
      )}

      <footer className="supplier-company-footer">
        <div className="supplier-company-contact">
          {supplier.contactName && <span>رابط تماس: <strong>{supplier.contactName}</strong></span>}
          <span><FontAwesomeIcon icon={faLocationDot} /> {supplier.city}، {supplier.province}</span>
          {supplier.hours && <span>ساعت پاسخ‌گویی: {supplier.hours}</span>}
        </div>
        <div className="supplier-company-actions">
          <a className="supplier-contact-button" href={'tel:' + supplier.phone}>
            <FontAwesomeIcon icon={faPhone} /> تماس با مجموعه <bdi>{supplier.phone}</bdi>
          </a>
          {supplier.website && <a className="supplier-external-link" href={supplier.website} target="_blank" rel="noreferrer" aria-label="وب‌سایت مجموعه"><FontAwesomeIcon icon={faGlobe} /></a>}
          {supplier.email && <a className="supplier-external-link" href={'mailto:' + supplier.email} aria-label="ایمیل مجموعه"><FontAwesomeIcon icon={faEnvelope} /></a>}
        </div>
      </footer>
    </article>
  );
}

export default function SuppliersDirectory() {
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({});
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [retry, setRetry] = useState(0);
  const [expanded, setExpanded] = useState({});
  const lastPage = data ? Math.min(10000, Math.max(1, Math.ceil(data.total / data.limit))) : 1;
  const activeCategory = categories.find(item => item.id === categoryId);

  useEffect(() => {
    try { setToken(sessionStorage.getItem(sessionKey)); }
    finally { setReady(true); }
  }, []);

  function signOut() {
    sessionStorage.removeItem(sessionKey);
    setToken(null);
    setNotice('');
    setData(null);
    setCategories([]);
    setCategoryId('');
    setSubcategoryId('');
    setPage(1);
    setFilters({});
    setExpanded({});
  }

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    request('categories', { token, signal: controller.signal })
      .then(body => { if (!controller.signal.aborted) setCategories(body); })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) signOut();
        else setNotice('دسته‌بندی‌های دفترچه دریافت نشدند.');
      });
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setNotice('');
    setData(null);
    const query = {
      ...filters,
      ...(categoryId && { categoryId }),
      ...(subcategoryId && { subcategoryId }),
      page, limit: 12,
    };
    request('suppliers', { token, query, signal: controller.signal })
      .then(body => { if (!controller.signal.aborted) setData(body); })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) signOut();
        else setNotice('فهرست تأمین‌کنندگان دریافت نشد.');
      });
    return () => controller.abort();
  }, [token, filters, categoryId, subcategoryId, page, retry]);

  function login(event) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    const values = new FormData(event.currentTarget);
    const identifier = String(values.get('identifier')).trim();
    const identity = /^[a-z]/i.test(identifier) ? { username: identifier } : { phone: identifier };
    request('login', { body: { ...identity, password: values.get('password') } })
      .then(({ accessToken }) => {
        sessionStorage.setItem(sessionKey, accessToken);
        setToken(accessToken);
      })
      .catch(error => setNotice(error.status === 401 || error.status === 400 ? 'شناسه ورود یا رمز عبور صحیح نیست.'
        : error.status === 429 ? 'تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره امتحان کنید.' : 'ارتباط با سامانه ورود برقرار نشد.'))
      .finally(() => setBusy(false));
  }

  function search(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setPage(1);
    setFilters(Object.fromEntries([...values]
      .map(([key, value]) => [key, String(value).trim()]).filter(([, value]) => value)));
  }

  function selectCategory(next) {
    setCategoryId(next);
    setSubcategoryId('');
    setPage(1);
    setExpanded({});
  }

  return (
    <div className="catalog-page directory-page">
      <div className="catalog-wrap">
        <nav className="catalog-breadcrumb" aria-label="مسیر صفحه"><Link href="/">صفحه اصلی</Link><span aria-hidden="true">/</span><span aria-current="page">بانک تأمین‌کنندگان</span></nav>
        <header className="directory-hero">
          <div className="directory-hero-icon"><FontAwesomeIcon icon={faAddressBook} /></div>
          <div><span>راهنمای خرید نهاده و تجهیزات</span><h1>بانک تأمین‌کنندگان کشاورزی</h1>
            <p>شرکت‌ها و فروشگاه‌های تخصصی مواد اولیه و تجهیزات را پیدا کنید و برای دریافت اطلاعات، مستقیم با آن‌ها تماس بگیرید.</p></div>
          <div className="directory-hero-note">معرفی و ارتباط مستقیم؛ بدون فروش و قیمت‌گذاری در ساری‌چین</div>
        </header>

        {!ready ? null : !token ? (
          <form className="directory-login" onSubmit={login}>
            <h2>ورود اعضای همکار</h2>
            <p>اطلاعات تماس تأمین‌کنندگان برای اعضای واردشده نمایش داده می‌شود.</p>
            <label>نام کاربری یا شماره موبایل<input name="identifier" dir="ltr" autoComplete="username" required /></label>
            <label>رمز عبور<input name="password" type="password" dir="ltr" autoComplete="current-password" required /></label>
            {notice && <p role="alert">{notice}</p>}
            <button type="submit" disabled={busy}>{busy ? 'در حال ورود…' : 'ورود و مشاهده کاتالوگ'}</button>
          </form>
        ) : (
          <>
            <div className="directory-session-bar"><span>دفترچه تماس ویژه اعضای همکار</span><button type="button" onClick={signOut}>خروج از دفترچه</button></div>
            <form className="directory-search" onSubmit={search}>
              <label>جستجوی مجموعه یا محصول<input name="search" type="search" maxLength={100} placeholder="مثلاً کود پتاس، لوله پلی‌اتیلن، سمپاش…" /></label>
              <label>استان<input name="province" maxLength={100} placeholder="همه استان‌ها" /></label>
              <label>شهر<input name="city" maxLength={100} placeholder="همه شهرها" /></label>
              <button type="submit">جستجو</button>
            </form>

            <section className="directory-category-panel" aria-label="دسته‌بندی تأمین‌کنندگان">
              <div className="directory-category-heading"><div><strong>دسته‌بندی تجهیزات و نهاده‌ها</strong><span>برای محدود کردن فهرست، یک گروه را انتخاب کنید.</span></div>
                {(categoryId || subcategoryId) && <button type="button" onClick={() => selectCategory('')}>حذف فیلتر</button>}</div>
              <div className="directory-category-list">
                <button type="button" className={!categoryId ? 'active' : ''} onClick={() => selectCategory('')}>همه گروه‌ها</button>
                {categories.map(category => <button type="button" key={category.id} className={categoryId === category.id ? 'active' : ''}
                  onClick={() => selectCategory(category.id)}>{category.name}</button>)}
              </div>
              {activeCategory?.subcategories?.length > 0 && <label className="directory-subcategory">زیر‌دسته
                <select value={subcategoryId} onChange={event => { setSubcategoryId(event.target.value); setPage(1); }}>
                  <option value="">همه زیر‌دسته‌های {activeCategory.name}</option>
                  {activeCategory.subcategories.map(sub => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                </select>
              </label>}
            </section>

            {notice ? <p className="directory-state" role="alert">{notice} <button type="button" onClick={() => setRetry(value => value + 1)}>تلاش دوباره</button></p>
              : !data ? <p className="directory-state" role="status">در حال دریافت فهرست…</p>
              : !data.items.length ? <p className="directory-state">مجموعه‌ای با این مشخصات پیدا نشد.</p>
              : (
                <>
                  <div className="directory-results-heading"><strong>{number.format(data.total)} مجموعه</strong><span>اطلاعات و شماره تماس برای اعضای همکار</span></div>
                  <div className="directory-suppliers-list">
                    {data.items.map(item => <SupplierCard key={item._id} supplier={item} categories={categories} token={token}
                      expanded={Boolean(expanded[item._id])} onToggle={() => setExpanded(current => ({ ...current, [item._id]: !current[item._id] }))} />)}
                  </div>
                </>
              )}
            {lastPage > 1 && <nav className="catalog-pagination" aria-label="صفحه‌بندی">
              <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1}>قبلی</button>
              <span>{number.format(page)} از {number.format(lastPage)}</span>
              <button type="button" onClick={() => setPage(page + 1)} disabled={page >= lastPage}>بعدی</button>
            </nav>}
            <p className="directory-footer-note">ساری‌چین صرفاً معرف مجموعه‌ها و محصولات آن‌هاست. قیمت، موجودی، شرایط فروش و معامله مستقیماً از تأمین‌کننده استعلام می‌شود.</p>
          </>
        )}
      </div>
    </div>
  );
}
