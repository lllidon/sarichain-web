'use client';

import { useCallback, useEffect, useState } from 'react';
import './BusinessApplicationCenter.css';

const statusLabels = {
  submitted: 'ارسال‌شده و در انتظار بررسی', under_review: 'در حال بررسی',
  needs_information: 'نیازمند اطلاعات تکمیلی', rejected: 'رد شده',
  provisioning: 'در حال ایجاد فضای کسب‌وکار', provisioning_failed: 'ایجاد فضای کسب‌وکار ناموفق بود',
  active: 'کسب‌وکار فعال شد',
};
const pendingStatuses = ['submitted', 'under_review', 'provisioning', 'provisioning_failed'];
const documentFields = [
  { kind: 'ownerIdentity', label: 'تصویر کارت ملی صاحب کسب‌وکار / مدیرعامل', required: true },
  { kind: 'businessLicense', label: 'پروانه کسب، مجوز فعالیت یا مدرک معتبر فعالیت', required: true },
  { kind: 'registrationNotice', label: 'آگهی تأسیس / مدرک ثبت شرکت یا تعاونی', legalOnly: true },
  { kind: 'latestChanges', label: 'آخرین آگهی تغییرات (در صورت وجود)', optional: true },
  { kind: 'taxCertificate', label: 'گواهی ثبت‌نام مالیاتی یا مدرک کد اقتصادی (در صورت وجود)', optional: true },
];

async function api(path, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const response = await fetch('/web/' + path, {
    method: options.method || 'GET',
    cache: 'no-store',
    headers: options.body && !isFormData ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? (isFormData ? options.body : JSON.stringify(options.body)) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(data.message) ? data.message.join('، ') : data.message;
    throw new Error(typeof message === 'string' ? message : 'درخواست انجام نشد.');
  }
  return data;
}

function formFromItem(item) {
  return {
    companyType: item.companyType || 'individual',
    legalName: item.legalName || '',
    tradeName: item.tradeName || '',
    preferredCode: item.preferredCode || item.tenantCode || '',
    nationalId: item.nationalId || '',
    registrationNumber: item.registrationNumber || '',
    economicCode: item.economicCode || '',
    establishedAt: item.establishedAt ? String(item.establishedAt).slice(0, 10) : '',
    managerName: item.managerName || '',
    managerNationalId: item.managerNationalId || '',
    managerPosition: item.managerPosition || '',
    contactPhone: item.contactPhone || '',
    email: item.email || '',
    province: item.province || '',
    provinceCode: item.provinceCode || '',
    city: item.city || '',
    cityCode: item.cityCode || '',
    address: item.address || '',
    postalCode: item.postalCode || '',
    landline: item.landline || '',
    website: item.website || '',
    activityCategories: (item.activityCategories || []).join('، '),
    salesChannels: item.salesChannels?.length ? item.salesChannels : ['retail'],
    activityDescription: item.activityDescription || '',
  };
}

export default function BusinessApplicationCenter({ profile }) {
  const [items, setItems] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [locationsError, setLocationsError] = useState('');
  const [form, setForm] = useState({
    companyType: 'individual',
    legalName: profile.organization || profile.fullName || '',
    tradeName: profile.organization || '',
    preferredCode: '',
    nationalId: '',
    registrationNumber: '',
    economicCode: '',
    establishedAt: '',
    managerName: profile.fullName || '',
    managerNationalId: '',
    managerPosition: 'مالک',
    contactPhone: profile.phone || '',
    email: profile.email || '',
    province: profile.province || '',
    provinceCode: profile.provinceCode || '',
    city: profile.city || '',
    cityCode: profile.cityCode || '',
    address: profile.address || '',
    postalCode: '',
    landline: '',
    website: '',
    activityCategories: '',
    salesChannels: ['retail'],
    activityDescription: '',
  });
  const [editingItem, setEditingItem] = useState(null);
  const [, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api('business-applications');
      setItems(result.items || []);
      setError('');
    } catch (failure) {
      setError(failure.message || 'دریافت درخواست‌های کسب‌وکار انجام نشد.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let active = true;
    api('provinces').then(result => {
      if (active) setProvinces(Array.isArray(result) ? result : []);
    }).catch(failure => {
      if (active) setLocationsError(failure.message || 'دریافت فهرست استان‌ها انجام نشد.');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!form.provinceCode) {
      setCities([]);
      setLocationsLoading(false);
      return () => { active = false; };
    }
    setLocationsLoading(true);
    setLocationsError('');
    api('cities?provinceCode=' + encodeURIComponent(form.provinceCode) + '&page=1&limit=100')
      .then(async first => {
        const rows = [...(first.items || [])];
        let page = 2;
        while (rows.length < (first.total || 0) && page <= 100) {
          const next = await api('cities?provinceCode=' + encodeURIComponent(form.provinceCode) + '&page=' + page + '&limit=100');
          if (!next.items?.length) break;
          rows.push(...next.items);
          page += 1;
        }
        if (active) setCities(rows);
      })
      .catch(failure => {
        if (active) setLocationsError(failure.message || 'دریافت فهرست شهرها انجام نشد.');
      })
      .finally(() => { if (active) setLocationsLoading(false); });
    return () => { active = false; };
  }, [form.provinceCode]);

  function update(key, value) { setForm(current => ({ ...current, [key]: value })); }
  function toggleChannel(channel, checked) {
    setForm(current => ({
      ...current,
      salesChannels: checked ? Array.from(new Set([...current.salesChannels, channel])) : current.salesChannels.filter(item => item !== channel),
    }));
  }
  function editApplication(item) {
    setEditingItem(item);
    setForm(formFromItem(item));
    setError('');
    setMessage('');
  }
  function selectProvince(code) {
    const selected = provinces.find(item => item.code === code);
    setForm(current => ({
      ...current,
      provinceCode: code,
      province: selected?.name || '',
      cityCode: '',
      city: '',
    }));
  }
  function selectCity(code) {
    const selected = cities.find(item => item.code === code);
    setForm(current => ({ ...current, cityCode: code, city: selected?.name || '' }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError(''); setMessage('');
    const formElement = event.currentTarget;
    const payload = {
      ...form,
      preferredCode: form.preferredCode.trim().toUpperCase(),
      activityCategories: form.activityCategories.split(/[,،\n]/).map(value => value.trim()).filter(Boolean),
      salesChannels: form.salesChannels,
    };
    if (!/^[A-Z]{3}$/.test(payload.preferredCode)) {
      setError('کد پیشنهادی باید دقیقاً سه حرف انگلیسی باشد؛ مانند MVC.');
      setSaving(false);
      return;
    }
    if (!payload.provinceCode || !payload.cityCode) {
      setError('استان و شهر را از فهرست انتخاب کنید.');
      setSaving(false);
      return;
    }
    if (form.establishedAt) payload.establishedAt = new Date(form.establishedAt + 'T12:00:00').toISOString();
    else delete payload.establishedAt;
    if (!payload.email) delete payload.email;

    const body = new FormData();
    for (const [key, value] of Object.entries(payload)) {
      if (value === undefined || value === null) continue;
      body.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value));
    }
    for (const field of documentFields) {
      const input = formElement.elements.namedItem(field.kind);
      const file = input?.files?.[0];
      if (!file) continue;
      if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type) || file.size > 2 * 1024 * 1024) {
        setError('هر مدرک باید PDF، JPG، PNG یا WEBP و حداکثر ۲ مگابایت باشد.');
        setSaving(false);
        return;
      }
      body.append(field.kind, file, file.name);
    }

    try {
      if (editingItem) await api('business-applications/' + editingItem.id, { method: 'PATCH', body });
      else await api('business-applications', { method: 'POST', body });
      setEditingItem(null);
      setMessage(editingItem ? 'اطلاعات و مدارک تکمیلی ارسال شد.' : 'درخواست کسب‌وکار ثبت شد و برای بررسی مدیریت دهات ارسال گردید.');
      await load();
    } catch (failure) {
      setError(failure.message || 'ثبت درخواست انجام نشد.');
    } finally { setSaving(false); }
  }

  const activeItems = items.filter(item => item.status === 'active');
  const needsInfo = items.find(item => item.status === 'needs_information');
  const pending = items.find(item => pendingStatuses.includes(item.status) || (item.status === 'needs_information' && !editingItem));

  return (
    <section className="business-application-center">
      <header className="business-application-heading">
        <div><h3>درخواست ایجاد پنل کسب‌وکار</h3><p>با ثبت و تأیید اطلاعات مجموعه، فضای مدیریتی مستقل، کد اختصاصی و امکان تعریف کارکنان برای شما فعال می‌شود.</p></div>
        <span className="business-application-mark">BUSINESS</span>
      </header>
      {activeItems.map(item => (
        <article className="business-application-active" key={item.id}>
          <div><strong>{item.tradeName || item.legalName}</strong><span>پنل کسب‌وکار فعال است</span></div>
          <div className="business-application-code"><small>کد ورود کسب‌وکار</small><b>{item.tenantCode}</b></div>
          <div className="business-application-db"><small>دیتابیس اختصاصی</small><b dir="ltr">{item.databaseName}</b></div>
        </article>
      ))}
      {items.length > 0 && <div className="business-application-history">
        <strong>وضعیت درخواست‌ها</strong>
        {items.map(item => (
          <article key={item.id}>
            <div><b>{item.tradeName || item.legalName}</b><small>{new Date(item.createdAt || item.submittedAt).toLocaleDateString('fa-IR')}</small></div>
            <span className={'business-application-status status-' + item.status}>{statusLabels[item.status] || item.status}</span>
            {item.preferredCode && <small>کد پیشنهادی: <bdi>{item.preferredCode}</bdi></small>}
            {item.reviewNote && <p>{item.reviewNote}</p>}
            {item.provisioningError && <p className="business-application-error">{item.provisioningError}</p>}
            {item.status === 'needs_information' && <button type="button" className="business-application-edit" onClick={() => editApplication(item)}>تکمیل اطلاعات درخواستی</button>}
          </article>
        ))}
      </div>}
      {pending ? (
        <div className="business-application-pending">
          <strong>{needsInfo && pending.status === 'needs_information' ? 'مدیریت برای درخواست شما اطلاعات تکمیلی خواسته است.' : 'درخواست شما در حال پیگیری است.'}</strong>
          <p>برای ادامه فرآیند، وضعیت درخواست را در فهرست بالا بررسی کنید.</p>
        </div>
      ) : (
        <form className="business-application-form" onSubmit={submit}>
          <div className="business-application-section-title"><strong>۱. مشخصات ثبتی و حقوقی</strong><span>اطلاعات رسمی مجموعه یا فعالیت</span></div>
          <div className="business-application-fields">
            <label>نوع شخصیت<select value={form.companyType} onChange={event => update('companyType', event.target.value)}>
              <option value="individual">حقیقی</option><option value="company">حقوقی / شرکت</option><option value="cooperative">تعاونی</option><option value="other">سایر</option>
            </select></label>
            <label>نام کامل قانونی / نام صاحب فعالیت<input value={form.legalName} onChange={event => update('legalName', event.target.value)} required maxLength={180} /></label>
            <label>نام تجاری<input value={form.tradeName} onChange={event => update('tradeName', event.target.value)} maxLength={180} /></label>
            <label>کد پیشنهادی سه‌حرفی کسب‌وکار
              <input dir="ltr" value={form.preferredCode} onChange={event => update('preferredCode', event.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))} required minLength={3} maxLength={3} pattern="[A-Z]{3}" placeholder="MVC" />
              <small>کدی متناسب با نام کسب‌وکار انتخاب کنید؛ در صورت تکراری بودن باید کد دیگری انتخاب شود.</small>
            </label>
            <label>شناسه ملی / کد ملی<input value={form.nationalId} onChange={event => update('nationalId', event.target.value)} maxLength={20} /></label>
            {form.companyType !== 'individual' && <>
              <label>شماره ثبت<input value={form.registrationNumber} onChange={event => update('registrationNumber', event.target.value)} maxLength={30} /></label>
              <label>کد اقتصادی<input value={form.economicCode} onChange={event => update('economicCode', event.target.value)} maxLength={30} /></label>
            </>}
            <label>تاریخ تأسیس / شروع فعالیت<input type="date" value={form.establishedAt} onChange={event => update('establishedAt', event.target.value)} /></label>
          </div>
          <div className="business-application-section-title"><strong>۲. مسئول و اطلاعات تماس</strong><span>مسئول اصلی پاسخ‌گوی مجموعه</span></div>
          <div className="business-application-fields">
            <label>نام و نام خانوادگی مسئول<input value={form.managerName} onChange={event => update('managerName', event.target.value)} required maxLength={160} /></label>
            <label>کد ملی مسئول<input value={form.managerNationalId} onChange={event => update('managerNationalId', event.target.value)} maxLength={20} /></label>
            <label>سمت در مجموعه<input value={form.managerPosition} onChange={event => update('managerPosition', event.target.value)} maxLength={80} /></label>
            <label>شماره موبایل تماس<input dir="ltr" value={form.contactPhone} onChange={event => update('contactPhone', event.target.value)} required maxLength={24} /></label>
            <label>ایمیل<input type="email" dir="ltr" value={form.email} onChange={event => update('email', event.target.value)} maxLength={254} /></label>
            <label>تلفن ثابت<input dir="ltr" value={form.landline} onChange={event => update('landline', event.target.value)} maxLength={32} /></label>
          </div>
          <div className="business-application-section-title"><strong>۳. نشانی و محدوده فعالیت</strong><span>موقعیت دفتر، فروشگاه یا محل تولید</span></div>
          <div className="business-application-fields">
            <label>استان
              <select value={form.provinceCode} required onChange={event => selectProvince(event.target.value)}>
                <option value="">انتخاب استان</option>
                {provinces.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            </label>
            <label>شهر
              <select value={form.cityCode} required disabled={!form.provinceCode || locationsLoading || !cities.length} onChange={event => selectCity(event.target.value)}>
                <option value="">{locationsLoading ? 'در حال دریافت شهرها…' : 'انتخاب شهر'}</option>
                {cities.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            </label>
            {locationsError && <p className="business-application-location-error" role="alert">{locationsError}</p>}
            <label>کد پستی<input value={form.postalCode} onChange={event => update('postalCode', event.target.value)} maxLength={20} /></label>
            <label>وب‌سایت<input dir="ltr" value={form.website} onChange={event => update('website', event.target.value)} maxLength={254} placeholder="https://" /></label>
            <label className="business-application-wide">نشانی کامل<textarea value={form.address} onChange={event => update('address', event.target.value)} required maxLength={500} rows={2} /></label>
          </div>
          <div className="business-application-section-title"><strong>۴. حوزه و مدل فعالیت</strong><span>برای آماده‌سازی ساختار اولیه پنل</span></div>
          <div className="business-application-fields">
            <label className="business-application-wide">دسته‌بندی محصولات و خدمات<input value={form.activityCategories} onChange={event => update('activityCategories', event.target.value)} placeholder="مثلاً میوه، سبزی، لبنیات، برنج" /></label>
            <fieldset className="business-application-channel">
              <legend>کانال فروش</legend>
              <label><input type="checkbox" checked={form.salesChannels.includes('retail')} onChange={event => toggleChannel('retail', event.target.checked)} /> خرده‌فروشی</label>
              <label><input type="checkbox" checked={form.salesChannels.includes('wholesale')} onChange={event => toggleChannel('wholesale', event.target.checked)} /> عمده‌فروشی</label>
            </fieldset>
            <label className="business-application-wide">شرح فعالیت<textarea value={form.activityDescription} onChange={event => update('activityDescription', event.target.value)} rows={3} maxLength={2000} placeholder="نوع محصولات، ظرفیت فعالیت و توضیحات تکمیلی" /></label>
          </div>
          <div className="business-application-section-title"><strong>۵. مدارک احراز هویت و مجوز فعالیت</strong><span>فایل‌ها محرمانه و فقط برای بررسی مدیران مجاز هستند</span></div>
          <div className="business-application-documents">
            {documentFields.filter(field => !field.legalOnly || form.companyType !== 'individual').map(field => {
              const existing = (editingItem?.documents || []).find(document => document.kind === field.kind);
              const required = field.required || (field.legalOnly && form.companyType !== 'individual');
              return <label className="business-application-document-field" key={field.kind}>
                <span>{field.label}{required && !existing ? ' *' : ''}</span>
                {existing && <small className="business-application-existing-file">مدرک قبلی: {existing.fileName}</small>}
                <input type="file" name={field.kind} accept="image/jpeg,image/png,image/webp,application/pdf" required={Boolean(required && !existing)} />
                <small>{field.optional ? 'اختیاری' : 'PDF، JPG، PNG یا WEBP · حداکثر ۲ مگابایت'}</small>
              </label>;
            })}
          </div>
          <p className="business-application-disclaimer">مدارک بر اساس نوع شخصیت حقوقی بررسی می‌شوند. بارگذاری مدارک به معنی تأیید یا صدور مجوز قانونی نیست و فعال‌سازی پنل پس از بررسی مدیریت انجام می‌شود.</p>
          {error && <p className="partner-error" role="alert">{error}</p>}
          {message && <p className="partner-message" role="status">{message}</p>}
          <button type="submit" className="partner-primary" disabled={saving}>{saving ? 'در حال ثبت درخواست…' : editingItem ? 'ارسال اطلاعات و مدارک تکمیلی' : 'ثبت درخواست ایجاد کسب‌وکار'}</button>
        </form>
      )}
    </section>
  );
}
