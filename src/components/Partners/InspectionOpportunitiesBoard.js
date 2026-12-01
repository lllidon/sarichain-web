'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import './InspectionOpportunitiesBoard.css';

const number = new Intl.NumberFormat('fa-IR');
const dateTime = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' });

function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '—' : dateTime.format(parsed);
}

async function inspectionApi(path, options = {}) {
  const response = await fetch('/api/inspections/' + path, {
    method: options.method || 'GET',
    cache: 'no-store',
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = response.headers.get('content-type')?.includes('application/json')
    ? await response.json().catch(() => ({})) : {};
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'درخواست انجام نشد.');
  return data;
}

function DetailRow({ label, value }) {
  if (value == null || value === '') return null;
  return <div className="inspection-opportunity-detail-row"><span>{label}</span><strong>{value}</strong></div>;
}

function InspectionDetails({ request, busy, error, onClose, onVolunteer }) {
  const location = request.location && typeof request.location === 'object' ? request.location : {};
  const coordinatesAvailable = location.latitude != null && location.longitude != null;
  const area = [location.city, location.province].filter(Boolean).join('، ');
  return <div className="inspection-opportunity-modal-backdrop">
    <section className="inspection-opportunity-modal" role="dialog" aria-modal="true" aria-labelledby="inspection-opportunity-modal-title">
      <header>
        <div><span>جزئیات مأموریت نظارت</span><h2 id="inspection-opportunity-modal-title">{request.locationTitle || 'محل تولید'}</h2></div>
        <button type="button" className="inspection-opportunity-close" onClick={onClose} aria-label="بستن پنجره">×</button>
      </header>
      <div className="inspection-opportunity-modal-content">
        <div className="inspection-opportunity-detail-grid">
          <DetailRow label="نوع محصول" value={request.cropType || request.inspectionType || 'محصول کشاورزی'}/>
          <DetailRow label="مساحت" value={request.acreage ? number.format(request.acreage) + ' هکتار' : 'ثبت نشده'}/>
          <DetailRow label="فاصله تا شما" value={request.distanceKm != null ? number.format(request.distanceKm) + ' کیلومتر' : null}/>
          <DetailRow label="پاداش نظارت" value={number.format(request.rewardKarsha || 0) + ' کارسا'}/>
          <DetailRow label="تولید برآوردی امسال" value={request.expectedProductionKg ? number.format(request.expectedProductionKg) + ' کیلوگرم' : null}/>
          <DetailRow label="تولید سال قبل" value={request.previousProductionKg ? number.format(request.previousProductionKg) + ' کیلوگرم' : null}/>
          <DetailRow label="رقم یا گونه محصول" value={request.varieties}/>
          <DetailRow label="تولیدکننده" value={request.producer?.fullName || 'عضو ساری‌چین'}/>
          <DetailRow label="محدوده" value={area || null}/>
          <DetailRow label="زمان ثبت درخواست" value={formatDate(request.createdAt)}/>
        </div>
        {Array.isArray(request.availability) && request.availability.length > 0 && <section className="inspection-opportunity-detail-section">
          <h3>زمان‌های پیشنهادی بازدید</h3>
          <div className="inspection-opportunity-detail-slots">
            {request.availability.map((slot, index) => <span key={index}>{slot.date} · {slot.startTime} تا {slot.endTime}</span>)}
          </div>
        </section>}
        {request.pesticideNotes && <section className="inspection-opportunity-detail-section"><h3>سابقه مصرف سم و آفت‌کش</h3><p>{request.pesticideNotes}</p></section>}
        {request.fertilizerNotes && <section className="inspection-opportunity-detail-section"><h3>سابقه مصرف کود و تغذیه</h3><p>{request.fertilizerNotes}</p></section>}
        {request.notes && <section className="inspection-opportunity-detail-section"><h3>توضیحات تکمیلی تولیدکننده</h3><p>{request.notes}</p></section>}
        {coordinatesAvailable && <a className="inspection-opportunity-map-link"
          href={'https://www.openstreetmap.org/?mlat=' + location.latitude + '&mlon=' + location.longitude + '#map=15/' + location.latitude + '/' + location.longitude}
          target="_blank" rel="noopener noreferrer">مشاهده موقعیت محل تولید روی نقشه ←</a>}
      </div>
      {error && <p className="inspection-opportunity-error" role="alert">{error}</p>}
      <footer>
        <button type="button" className="inspection-opportunity-secondary" onClick={onClose}>بستن</button>
        <button type="button" className="inspection-opportunity-primary" disabled={busy} onClick={onVolunteer}>
          {busy ? 'در حال ثبت آمادگی…' : 'اعلام آمادگی برای انجام نظارت'}
        </button>
      </footer>
    </section>
  </div>;
}

export default function InspectionOpportunitiesBoard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch('/api/inspections', { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || 'دریافت فرصت‌های نظارت انجام نشد.');
        return result;
      })
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message || 'ارتباط با سرور برقرار نشد.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!selected) return;
    const closeOnEscape = event => { if (event.key === 'Escape' && !busy) setSelected(null); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selected, busy]);

  async function volunteer() {
    if (!selected) return;
    setBusy(true);
    setActionError('');
    setMessage('');
    try {
      await inspectionApi('requests/' + selected.id + '/volunteer', { method: 'POST', body: {} });
      setSelected(null);
      setMessage('اعلام آمادگی شما برای انجام نظارت ثبت شد.');
      setRevision(value => value + 1);
    } catch (failure) {
      setActionError(failure.message || 'ثبت اعلام آمادگی انجام نشد.');
    } finally {
      setBusy(false);
    }
  }

  const profile = data?.inspectorProfile;
  const requests = Array.isArray(data?.availableRequests) ? data.availableRequests : [];

  return <section className="inspection-opportunities">
    <header className="inspection-opportunities-heading">
      <div><span>تابلوی مأموریت‌ها</span><h2>نظارت‌های قابل اجرا در محدوده شما</h2>
        <p>درخواست‌های سایر تولیدکنندگان که با تخصص و شعاع فعالیت شما متناسب‌اند؛ جزئیات هر مأموریت در پنجره جداگانه نمایش داده می‌شود.</p></div>
      {!loading && !error && profile?.status === 'approved' && <span className="inspection-opportunities-count">{number.format(requests.length)} فرصت</span>}
    </header>
    {message && <p className="inspection-opportunity-success" role="status">{message}</p>}
    {loading ? <div className="inspection-opportunities-empty">در حال دریافت مأموریت‌ها…</div>
      : error ? <div className="inspection-opportunities-empty" role="alert"><p>{error}</p><button type="button" onClick={() => setRevision(value => value + 1)}>تلاش دوباره</button></div>
      : profile?.status !== 'approved' ? <div className="inspection-opportunities-empty">
          <p>{profile?.status === 'pending'
            ? 'درخواست فعالیت شما به‌عنوان ناظر در انتظار بررسی مدیریت است.'
            : profile?.status === 'rejected'
              ? 'درخواست ناظر شدن شما نیازمند اصلاح است. ابتدا وضعیت آن را بررسی کنید.'
              : 'برای مشاهده و پذیرش مأموریت‌های نظارت، ابتدا درخواست فعالیت به‌عنوان ناظر را ثبت کنید.'}</p>
          <Link href="/partners?section=inspections">رفتن به بخش نظارت و بازرسی</Link>
        </div>
      : !requests.length ? <div className="inspection-opportunities-empty">در حال حاضر درخواست باز دیگری از سایر تولیدکنندگان در محدوده و تخصص شما وجود ندارد. درخواست‌هایی که خودتان ثبت کرده‌اید، در بخش «نظارت و بازرسی» و سوابق درخواست‌های شما باقی می‌مانند.</div>
      : <div className="inspection-opportunities-grid">
          {requests.map(request => <article className="inspection-opportunity-compact-card" key={request.id}>
            <div className="inspection-opportunity-card-main">
              <strong>{request.locationTitle || 'محل تولید'}</strong>
              <span>{request.cropType || request.inspectionType || 'محصول کشاورزی'}{request.acreage ? ' · ' + number.format(request.acreage) + ' هکتار' : ''}</span>
            </div>
            <div className="inspection-opportunity-card-meta">
              <span>{request.distanceKm != null ? number.format(request.distanceKm) + ' کیلومتر' : 'فاصله نامشخص'}</span>
              <b>{number.format(request.rewardKarsha || 0)} کارسا</b>
            </div>
            <button type="button" className="inspection-opportunity-details-button" onClick={() => {
              setSelected(request);
              setActionError('');
            }}>مشاهده جزئیات</button>
          </article>)}
        </div>}
    {selected && <InspectionDetails request={selected} busy={busy} error={actionError}
      onClose={() => { if (!busy) setSelected(null); }} onVolunteer={volunteer}/>}
  </section>;
}
