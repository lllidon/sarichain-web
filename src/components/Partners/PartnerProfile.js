'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUp, faBasketShopping, faBuilding, faLocationDot, faUser, faWallet } from '@fortawesome/free-solid-svg-icons';
import '../Products/CategoriesPage.css';
import './PartnerProfile.css';
import AccountUpgradeCenter from './AccountUpgradeCenter';
import BusinessApplicationCenter from './BusinessApplicationCenter';
import LocationMap from './LocationMap';

const buyers = { consumer: 'خریدار نهایی', retailer: 'مغازه‌دار', wholesaler: 'خریدار عمده', other: 'سایر' };

async function request(path, options = {}) {
  const timeout = AbortSignal.timeout(12000);
  const result = await fetch('/web/' + path, {
    method: options.method,
    signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout,
    cache: 'no-store',
    ...(options.body && { body: JSON.stringify(options.body), headers: { 'Content-Type': 'application/json' } }),
  });
  const data = await result.json();
  if (!result.ok) throw Object.assign(new Error(typeof data.message === 'string' ? data.message : ''), { status: result.status });
  return data;
}

function CurrencyPreferenceCard({ onExpired, onChanged }) {
  const [snapshot, setSnapshot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const number = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 });
  const karsa = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 8 });

  useEffect(() => {
    const controller = new AbortController();
    request('currency-preference', { signal: controller.signal }).then(setSnapshot).catch(failure => {
      if (!controller.signal.aborted) {
        if (failure.status === 401) onExpired();
        else setError(failure.message || 'دریافت وضعیت واحد حساب انجام نشد.');
      }
    });
    return () => controller.abort();
  }, [onExpired]);

  async function change() {
    if (!snapshot?.canChange || busy) return;
    const target = snapshot.currencyPreference === 'IRR' ? 'KARSA' : 'IRR';
    setBusy(true); setError(''); setNotice('');
    try {
      const updated = await request('currency-preference', { method: 'POST', body: { currencyPreference: target } });
      setSnapshot(updated);
      onChanged?.(updated.currencyPreference);
      setNotice(target === 'IRR' ? 'واحد نمایش حساب به ریال تغییر کرد.' : 'واحد نمایش حساب به کارسا تغییر کرد.');
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message || 'تغییر واحد حساب انجام نشد.');
    } finally { setBusy(false); }
  }

  const isRial = snapshot?.currencyPreference === 'IRR';
  const displayBalance = isRial
    ? snapshot?.equivalentRial == null ? 'نرخ نامشخص' : number.format(snapshot.equivalentRial) + ' ریال'
    : karsa.format(snapshot?.balanceKarsa ?? 0) + ' کارسا';

  return <section className="partner-currency-preference">
    <header><div><h3>واحد نمایش حساب و خرید</h3><p>قیمت محصولات، سبد خرید و موجودی کیف پول با واحد انتخابی نمایش داده می‌شوند.</p></div>
      <span className={isRial ? 'partner-currency-badge rial' : 'partner-currency-badge'}>{isRial ? 'ریال' : 'کارسا'}</span>
    </header>
    <div className="partner-currency-balance"><span>موجودی فعلی کیف پول</span><strong>{displayBalance}</strong></div>
    <p className="partner-currency-rule">{isRial
      ? 'در حالت ریالی، موجودی داخلی با نرخ رسمی کارسا به ریال نمایش داده می‌شود و کاهش ماهانه کارسا برای این حساب اعمال نمی‌شود.'
      : 'در حالت کارسا، مبالغ با کارسا نمایش داده می‌شوند و سیاست فعلی کاهش ماهانه کارسا برقرار است.'}</p>
    {!snapshot ? <p className="partner-currency-muted">در حال دریافت وضعیت کیف پول…</p> : <>
      {!snapshot.canChange && <p className="partner-currency-warning">برای تغییر واحد حساب، موجودی قابل استفاده، موجودی رزروشده و سهمیه‌های فعال باید همگی صفر باشند. موجودی فعلی: {karsa.format(snapshot.balanceKarsa)} کارسا · رزروشده: {karsa.format(snapshot.reservedKarsa)} کارسا.</p>}
      <button type="button" className="partner-secondary" disabled={busy || !snapshot.canChange}
        onClick={change}>{busy ? 'در حال تغییر…' : isRial ? 'تغییر واحد حساب به کارسا' : 'تغییر واحد حساب به ریال'}</button>
    </>}
    {error && <p className="partner-message partner-error" role="alert">{error}</p>}
    {notice && <p className="partner-message" role="status">{notice}</p>}
  </section>;
}

function SelectOptions({ options }) {
  return Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>);
}

export function ProfileLocation({ profile, required = false, onCityChange }) {
  const [provinces, setProvinces] = useState([]);
  const [province, setProvince] = useState(profile.provinceCode || '');
  const [city, setCity] = useState(profile.cityCode || '');
  const [cities, setCities] = useState(null);
  const [edited, setEdited] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    request('provinces', { signal: controller.signal }).then(setProvinces).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!province) return;
    const controller = new AbortController();
    setCities(null);
    setError(false);
    void (async () => {
      try {
        const rows = [];
        let page = 1;
        while (!controller.signal.aborted) {
          const data = await request('cities?provinceCode=' + encodeURIComponent(province) + '&page=' + page + '&limit=100', { signal: controller.signal });
          rows.push(...data.items);
          if (!data.items.length || rows.length >= data.total) break;
          page++;
        }
        if (!controller.signal.aborted) setCities(rows);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    })();
    return () => controller.abort();
  }, [province]);

  useEffect(() => {
    if (!onCityChange) return;
    const selectedProvince = provinces.find(row => row.code === province);
    const selectedCity = cities?.find(row => row.code === city);
    if (city && selectedCity && Number.isFinite(selectedCity.latitude) && Number.isFinite(selectedCity.longitude)) {
      onCityChange({ latitude: selectedCity.latitude, longitude: selectedCity.longitude, zoom: 13 });
      return;
    }
    if (selectedProvince && Number.isFinite(selectedProvince.latitude) && Number.isFinite(selectedProvince.longitude)) {
      onCityChange({ latitude: selectedProvince.latitude, longitude: selectedProvince.longitude, zoom: city ? 10 : 8 });
      return;
    }
    onCityChange(null);
  }, [province, city, provinces, cities, onCityChange]);

  return (
    <>
      <label>استان<select aria-label="استان" value={province} required={required} onChange={event => {
        setProvince(event.target.value); setCity(''); setEdited(true);
      }}>
        <option value="">{profile.province && !profile.provinceCode ? profile.province + ' (ثبت قبلی)' : 'انتخاب استان'}</option>
        {provinces.map(row => <option value={row.code} key={row.code}>{row.name}</option>)}
      </select></label>
      <label>شهر<select aria-label="شهر" value={city} required={required} disabled={!province || !cities} onChange={event => { setCity(event.target.value); setEdited(true); }}>
        <option value="">{profile.city && !profile.cityCode && !edited ? profile.city + ' (ثبت قبلی)'
          : province && !cities && !error ? 'در حال دریافت…' : 'انتخاب شهر'}</option>
        {cities?.map(row => <option key={row.code} value={row.code}>{row.name}</option>)}
      </select></label>
      {(required || edited) && <><input type="hidden" name="provinceCode" value={province} /><input type="hidden" name="cityCode" value={city} /></>}
      {error && <p className="partner-wide" role="status">دریافت فهرست موقعیت انجام نشد.</p>}
    </>
  );
}

function DeliveryAddresses({ initialAddresses = [], onExpired }) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [draft, setDraft] = useState(null);
  const pickPoint = useCallback(point => setDraft(current => ({ ...current, ...point })), []);

  function startNew() {
    setError(''); setMessage('');
    setEditing('new');
    setDraft({ id: crypto.randomUUID(), title: '', recipientName: '', phone: '', address: '', province: '', city: '', postalCode: '', latitude: '', longitude: '' });
  }
  function startEdit(address) {
    setError(''); setMessage('');
    setEditing(address.id);
    setDraft({ ...address, latitude: address.latitude ?? '', longitude: address.longitude ?? '' });
  }
  function change(key, value) { setDraft(current => ({ ...current, [key]: value })); }

  async function save(event) {
    event.preventDefault();
    if (!draft) return;
    if (!draft.latitude || !draft.longitude) {
      setError('برای ذخیره نشانی تحویل، موقعیت جغرافیایی آن را روی نقشه مشخص کنید.');
      return;
    }
    setBusy(true); setError(''); setMessage('');
    const next = editing === 'new' ? [...addresses, draft] : addresses.map(item => item.id === editing ? draft : item);
    try {
      const updated = await request('profile', { method: 'PATCH', body: { deliveryAddresses: next } });
      setAddresses(updated.deliveryAddresses ?? next);
      setEditing(null); setDraft(null); setMessage('نشانی تحویل ذخیره شد.');
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message || 'ذخیره نشانی انجام نشد.');
    } finally { setBusy(false); }
  }

  async function remove(id) {
    setBusy(true); setError(''); setMessage('');
    try {
      const updated = await request('profile', { method: 'PATCH', body: { deliveryAddresses: addresses.filter(item => item.id !== id) } });
      setAddresses(updated.deliveryAddresses ?? addresses.filter(item => item.id !== id));
      if (editing === id) { setEditing(null); setDraft(null); }
      setMessage('نشانی حذف شد.');
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message || 'حذف نشانی انجام نشد.');
    } finally { setBusy(false); }
  }

  return <section className="customer-address-book">
    <header><div><h3>نشانی‌های تحویل</h3><p>چند نشانی ذخیره کنید تا هنگام خرید فقط مقصد موردنظر را انتخاب کنید.</p></div>
      <button type="button" className="partner-secondary" disabled={busy || addresses.length >= 20} onClick={startNew}>افزودن نشانی</button>
    </header>
    {message && <p className="partner-message" role="status">{message}</p>}
    {error && <p className="partner-message partner-error" role="alert">{error}</p>}
    {!addresses.length && !draft && <p className="customer-address-empty">هنوز نشانی تحویلی ثبت نشده است.</p>}
    <div className="customer-address-list">
      {addresses.map(address => <article key={address.id} className="customer-address-card">
        <div><strong>{address.title}</strong><span>{address.recipientName}{address.phone ? ' · ' + address.phone : ''}</span>
          <p>{[address.province, address.city, address.address, address.postalCode].filter(Boolean).join('، ')}</p>
          <small>{address.latitude != null && address.longitude != null ? 'موقعیت روی نقشه ثبت شده' : 'موقعیت جغرافیایی ثبت نشده'}</small>
        </div>
        <div className="customer-address-actions">
          <button type="button" className="partner-secondary" disabled={busy} onClick={() => startEdit(address)}>ویرایش و موقعیت</button>
          <button type="button" className="partner-secondary" disabled={busy} onClick={() => remove(address.id)}>حذف</button>
        </div>
      </article>)}
    </div>
    {draft && <form className="customer-address-editor" onSubmit={save}>
      <h4>{editing === 'new' ? 'نشانی جدید' : 'ویرایش نشانی'}</h4>
      <div className="customer-address-fields">
        <label>عنوان نشانی<input value={draft.title} onChange={e => change('title', e.target.value)} required maxLength={80} placeholder="مثلاً منزل، محل کار" /></label>
        <label>نام تحویل‌گیرنده<input value={draft.recipientName} onChange={e => change('recipientName', e.target.value)} required maxLength={160} /></label>
        <label>شماره تماس تحویل‌گیرنده<input dir="ltr" value={draft.phone} onChange={e => change('phone', e.target.value)} maxLength={32} /></label>
        <label>استان<input value={draft.province} onChange={e => change('province', e.target.value)} maxLength={100} /></label>
        <label>شهر<input value={draft.city} onChange={e => change('city', e.target.value)} maxLength={100} /></label>
        <label>کد پستی<input value={draft.postalCode} onChange={e => change('postalCode', e.target.value)} maxLength={20} /></label>
        <label className="customer-address-wide">نشانی کامل و پلاک<input value={draft.address} onChange={e => change('address', e.target.value)} required maxLength={500} /></label>
      </div>
      <div className="customer-address-map">
        <strong>موقعیت جغرافیایی تحویل</strong>
        <p>نقطه دقیق تحویل این نشانی را روی نقشه انتخاب کنید. بدون ثبت موقعیت، این نشانی برای ارسال قابل انتخاب نخواهد بود.</p>
        <LocationMap point={draft} onPick={pickPoint} />
        <div className="customer-address-coordinates">
          <label>عرض جغرافیایی<input value={draft.latitude} readOnly /></label>
          <label>طول جغرافیایی<input value={draft.longitude} readOnly /></label>
        </div>
      </div>
      <div className="customer-address-actions">
        <button type="submit" className="partner-primary" disabled={busy}>{busy ? 'در حال ذخیره…' : 'ذخیره نشانی'}</button>
        <button type="button" className="partner-secondary" disabled={busy} onClick={() => { setEditing(null); setDraft(null); }}>انصراف</button>
      </div>
    </form>}
  </section>;
}


function ProfileDetailsForm({ profile, onSaved, onExpired }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);
    const value = key => String(fields.get(key) ?? '').trim();
    const data = {
      ...Object.fromEntries(['fullName', 'email', 'organization', 'address']
        .filter(key => fields.has(key)).map(key => [key, value(key)])),
      ...(fields.has('provinceCode') && { provinceCode: value('provinceCode'), cityCode: value('cityCode') }),
    };
    try {
      onSaved(await request('profile', { method: 'PATCH', body: data }));
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message || 'ذخیره اطلاعات پروفایل انجام نشد.');
    } finally { setBusy(false); }
  }

  return <form className="partner-form partner-profile-form" onSubmit={submit}>
    <fieldset disabled={busy} className="partner-fields">
      <legend><FontAwesomeIcon icon={faUser} /> اطلاعات فردی و تماس</legend>
      <label>نام و نام خانوادگی / نام مجموعه<input name="fullName" defaultValue={profile.fullName} required maxLength={160} /></label>
      <label>شماره موبایل<input dir="ltr" value={profile.phone} readOnly /></label>
      <label>ایمیل<input type="email" dir="ltr" name="email" defaultValue={profile.email} maxLength={254} /></label>
      <label>نام کسب‌وکار<input name="organization" defaultValue={profile.organization} maxLength={160} /></label>
      <ProfileLocation profile={profile} />
      <label className="partner-wide">نشانی اصلی<textarea name="address" rows={3} defaultValue={profile.address} maxLength={500} /></label>
    </fieldset>
    {error && <p className="partner-message partner-error" role="alert">{error}</p>}
    <div className="partner-profile-form-actions">
      <button className="partner-primary" disabled={busy} type="submit">{busy ? 'در حال ذخیره…' : 'ذخیره اطلاعات فردی'}</button>
    </div>
  </form>;
}

function PurchasePreferencesForm({ profile, onSaved, onExpired }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    const fields = new FormData(event.currentTarget);
    const customerType = String(fields.get('customerType') ?? '').trim();
    try {
      const updated = await request('profile', {
        method: 'PATCH',
        body: customerType ? { customerType } : {},
      });
      onSaved(updated);
      setNotice('تنظیمات خرید ذخیره شد.');
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message || 'ذخیره تنظیمات خرید انجام نشد.');
    } finally { setBusy(false); }
  }

  return <form className="partner-profile-purchase-form" onSubmit={submit}>
    <div className="partner-profile-subheading">
      <div><h3><FontAwesomeIcon icon={faBasketShopping} /> ترجیحات خرید</h3><p>نوع خرید خود را مشخص کنید تا پیشنهادها و تجربه خرید متناسب‌تری دریافت کنید.</p></div>
    </div>
    <div className="partner-profile-purchase-row">
      <label>نوع خرید
        <select name="customerType" defaultValue={profile.customerType || ''}>
          <option value="">انتخاب نوع خرید</option>
          <SelectOptions options={buyers} />
        </select>
      </label>
      <Link href="/categories" className="partner-secondary partner-profile-products-link">مشاهده محصولات</Link>
    </div>
    {error && <p className="partner-message partner-error" role="alert">{error}</p>}
    {notice && <p className="partner-message" role="status">{notice}</p>}
    <button className="partner-primary" disabled={busy} type="submit">{busy ? 'در حال ذخیره…' : 'ذخیره ترجیحات خرید'}</button>
  </form>;
}

function ProfileForm({ profile, categories = [], onSaved, onExpired, onCurrencyChanged }) {
  const [activeTab, setActiveTab] = useState('details');
  const tabs = [
    { id: 'details', label: 'اطلاعات فردی', hint: 'مشخصات و راه‌های تماس', icon: faUser },
    { id: 'purchase', label: 'حساب و خرید', hint: 'واحد پول و ترجیحات خرید', icon: faWallet },
    { id: 'addresses', label: 'نشانی‌ها', hint: 'مقصدهای تحویل سفارش', icon: faLocationDot },
    { id: 'upgrade', label: 'ارتقای حساب', hint: 'افزودن امکانات و دسترسی‌ها', icon: faArrowUp },
    { id: 'business', label: 'ایجاد کسب‌وکار', hint: 'درخواست حساب تجاری', icon: faBuilding },
  ];

  return <div className="partner-profile-editor">
    <header className="partner-profile-titlebar">
      <div><h2><FontAwesomeIcon icon={faUser} /> پروفایل من</h2><p>اطلاعات حساب و تنظیمات خود را از بخش‌های زیر مدیریت کنید.</p></div>
      <span className="partner-profile-active-label">{tabs.find(tab => tab.id === activeTab)?.label}</span>
    </header>

    <nav className="partner-profile-tabs" role="tablist" aria-label="بخش‌های پروفایل">
      {tabs.map(tab => <button
        key={tab.id}
        id={'profile-tab-' + tab.id}
        type="button"
        role="tab"
        aria-selected={activeTab === tab.id}
        aria-controls={'profile-panel-' + tab.id}
        tabIndex={activeTab === tab.id ? 0 : -1}
        className={activeTab === tab.id ? 'is-active' : ''}
        onClick={() => setActiveTab(tab.id)}
      >
        <span className="partner-profile-tab-icon"><FontAwesomeIcon icon={tab.icon} /></span>
        <span className="partner-profile-tab-copy"><strong>{tab.label}</strong><small>{tab.hint}</small></span>
      </button>)}
    </nav>

    <div className="partner-profile-panels">
      <section id="profile-panel-details" role="tabpanel" aria-labelledby="profile-tab-details"
        hidden={activeTab !== 'details'} className={'partner-profile-panel' + (activeTab === 'details' ? ' is-active' : '')}>
        <div className="partner-profile-panel-heading"><h3>اطلاعات فردی</h3><p>مشخصات اصلی حساب و اطلاعات تماس خود را مدیریت کنید.</p></div>
        <ProfileDetailsForm profile={profile} onSaved={onSaved} onExpired={onExpired} />
      </section>

      <section id="profile-panel-purchase" role="tabpanel" aria-labelledby="profile-tab-purchase"
        hidden={activeTab !== 'purchase'} className={'partner-profile-panel' + (activeTab === 'purchase' ? ' is-active' : '')}>
        <div className="partner-profile-panel-heading"><h3>حساب و خرید</h3><p>واحد نمایش مبالغ و ترجیحات خرید حساب را تنظیم کنید.</p></div>
        <PurchasePreferencesForm profile={profile} onSaved={onSaved} onExpired={onExpired} />
        <CurrencyPreferenceCard onExpired={onExpired} onChanged={onCurrencyChanged} />
      </section>

      <section id="profile-panel-addresses" role="tabpanel" aria-labelledby="profile-tab-addresses"
        hidden={activeTab !== 'addresses'} className={'partner-profile-panel' + (activeTab === 'addresses' ? ' is-active' : '')}>
        <div className="partner-profile-panel-heading"><h3>نشانی‌های تحویل</h3><p>نشانی‌های پرتکرار را ذخیره کنید تا هنگام ثبت سفارش سریع‌تر انتخاب شوند.</p></div>
        <DeliveryAddresses initialAddresses={profile.deliveryAddresses ?? []} onExpired={onExpired} />
      </section>

      <section id="profile-panel-upgrade" role="tabpanel" aria-labelledby="profile-tab-upgrade"
        hidden={activeTab !== 'upgrade'} className={'partner-profile-panel' + (activeTab === 'upgrade' ? ' is-active' : '')}>
        <div className="partner-profile-panel-heading"><h3>ارتقای سطح حساب</h3><p>برای فعال‌سازی قابلیت‌های بیشتر، درخواست خود را ثبت و مدارک لازم را تکمیل کنید.</p></div>
        <AccountUpgradeCenter profile={profile} categories={categories} />
      </section>

      <section id="profile-panel-business" role="tabpanel" aria-labelledby="profile-tab-business"
        hidden={activeTab !== 'business'} className={'partner-profile-panel' + (activeTab === 'business' ? ' is-active' : '')}>
        <div className="partner-profile-panel-heading"><h3>درخواست ایجاد کسب‌وکار</h3><p>اطلاعات و مدارک لازم برای ایجاد حساب کسب‌وکار را تکمیل کنید.</p></div>
        <BusinessApplicationCenter profile={profile} />
      </section>
    </div>
  </div>;
}

export function PartnerProfileEditor({ initialProfile, categories = [] }) {
  const [profile, setProfile] = useState(initialProfile);
  const [message, setMessage] = useState('');
  return <>
    {message && <p className="partner-message" role="status">{message}</p>}
    {profile ? <ProfileForm profile={profile} categories={categories}
      onCurrencyChanged={currencyPreference => setProfile(current => ({ ...current, currencyPreference }))}
      onExpired={() => {
        setProfile(null);
        setMessage('نشست پایان یافته است. دوباره وارد شوید.');
      }}
      onSaved={updated => {
        setProfile(updated);
        setMessage('اطلاعات با موفقیت ذخیره شد.');
      }}
    /> : <Link href="/partners">ورود دوباره</Link>}
  </>;
}

export default function PartnerProfile({ initialMessage = '', returnToCart = false }) {
  return (
    <div className="catalog-page partners-page" dir="rtl">
      <div className="catalog-wrap">
        <nav className="catalog-breadcrumb" aria-label="مسیر صفحه"><Link href="/">صفحه اصلی</Link><span aria-hidden="true">/</span><span aria-current="page">همکاران</span></nav>
        <header className="partner-header"><h1>پنل مشتریان و همکاران ساری‌چین</h1></header>
        <form className="partner-login" action="/web/login" method="post">
          <h2>ورود به حساب مشتری و همکار</h2>
          {returnToCart && <input type="hidden" name="returnTo" value="cart" />}
          <label>شماره موبایل<input name="phone" type="tel" dir="ltr" autoComplete="username" maxLength={32} required /></label>
          <label>رمز ورود<input name="password" type="password" dir="ltr" autoComplete="current-password" maxLength={128} required /></label>
          <p>برای دریافت رمز ورود اولیه، با شعبه ساری‌چین هماهنگ کنید.</p>
          {initialMessage && <p className="partner-error" role="alert">{initialMessage}</p>}
          <button className="partner-primary" type="submit">ورود به پنل</button>
        </form>
      </div>
    </div>
  );
}
