'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import './WeeklyBasketSubscriptionPanel.css';

const number = new Intl.NumberFormat('fa-IR');
const dates = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', dateStyle: 'medium', timeStyle: 'short' });
const days = [
  { value: 6, label: 'شنبه' }, { value: 7, label: 'یکشنبه' },
  { value: 1, label: 'دوشنبه' }, { value: 2, label: 'سه‌شنبه' },
  { value: 3, label: 'چهارشنبه' }, { value: 4, label: 'پنجشنبه' },
  { value: 5, label: 'جمعه' },
];
const statusLabels = {
  scheduled: 'برنامه‌ریزی‌شده', processing: 'در حال پردازش', order_created: 'سفارش ثبت‌شده',
  cancelled: 'لغوشده', skipped: 'ردشده', blocked: 'نیازمند بررسی', failed: 'ناموفق',
};

async function api(method, operation, body) {
  const response = await fetch('/api/account-weekly-basket' + (operation ? '?op=' + operation : ''), {
    method, cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.message === 'string' ? result.message : 'عملیات انجام نشد.');
  return result;
}

export default function WeeklyBasketSubscriptionPanel({ enabled }) {
  const [snapshot, setSnapshot] = useState(null);
  const [frequency, setFrequency] = useState('weekly');
  const [weekdays, setWeekdays] = useState([6]);
  const [deliveryTime, setDeliveryTime] = useState('09:00');
  const [addressId, setAddressId] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('standard');
  const [deliverySlot, setDeliverySlot] = useState('morning');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [countdown, setCountdown] = useState('');

  const load = useCallback(async () => {
    const data = await api('GET', 'subscription');
    setSnapshot(data);
    const subscription = data.subscription;
    if (subscription) {
      setFrequency(subscription.schedule.frequency);
      setWeekdays(subscription.schedule.weekdays || []);
      setDeliveryTime(subscription.schedule.deliveryTime || '09:00');
      setAddressId(subscription.delivery.addressId || '');
      setDeliveryMethod(subscription.delivery.method || 'standard');
      setDeliverySlot(subscription.delivery.slot || 'morning');
    } else if (data.addresses?.length) {
      setAddressId(data.addresses[0].id);
    }
  }, []);

  useEffect(() => {
    if (enabled) void load().catch(failure => setError(failure.message));
  }, [enabled, load]);

  const subscription = snapshot?.subscription;
  const upcoming = useMemo(() => (snapshot?.occurrences || []).filter(item =>
    ['scheduled', 'processing', 'order_created', 'blocked', 'failed'].includes(item.status)), [snapshot]);
  const addressOptions = snapshot?.addresses || [];

  useEffect(() => {
    if (!subscription?.nextDeliveryAt) { setCountdown(''); return; }
    const updateCountdown = () => {
      const remaining = new Date(subscription.nextDeliveryAt).getTime() - Date.now();
      if (remaining <= 0) { setCountdown('در حال آماده‌سازی نوبت'); return; }
      const totalMinutes = Math.floor(remaining / 60000);
      const daysLeft = Math.floor(totalMinutes / 1440);
      const hoursLeft = Math.floor((totalMinutes % 1440) / 60);
      const minutesLeft = totalMinutes % 60;
      setCountdown([daysLeft ? number.format(daysLeft) + ' روز' : '', number.format(hoursLeft) + ' ساعت', number.format(minutesLeft) + ' دقیقه'].filter(Boolean).join(' و '));
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 60000);
    return () => clearInterval(timer);
  }, [subscription?.nextDeliveryAt]);

  function toggleDay(day) {
    setWeekdays(current => current.includes(day) ? current.filter(value => value !== day) : [...current, day].sort((a, b) => a - b));
  }

  async function submit(event) {
    event.preventDefault();
    if (subscription?.status === 'paused') { setError('برای ویرایش برنامه ابتدا اشتراک را ادامه دهید.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const body = { frequency, weekdays: frequency === 'daily' ? [] : weekdays, deliveryTime, addressId, deliveryMethod, deliverySlot };
      await api(subscription?.status === 'active' ? 'PATCH' : 'POST', 'subscription', body);
      await load();
      setNotice(subscription ? 'برنامه اشتراک به‌روزرسانی شد.' : 'اشتراک سبد هفتگی فعال شد.');
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function action(operation, success) {
    setBusy(true); setError(''); setNotice('');
    try { await api('POST', operation); await load(); setNotice(success); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function cancelOccurrence(id) {
    setBusy(true); setError(''); setNotice('');
    try {
      await api('POST', 'occurrence-cancel&id=' + encodeURIComponent(id));
      await load();
      setNotice('نوبت تحویل لغو شد.');
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  if (!enabled) return null;

  return (
    <section className="weekly-subscription-panel" aria-labelledby="weekly-subscription-title">
      <div className="weekly-subscription-heading">
        <div>
          <span>تحویل برنامه‌ریزی‌شده</span>
          <h2 id="weekly-subscription-title">اشتراک سبد هفتگی</h2>
          <p>سفارش در موعد مقرر به‌صورت خودکار ثبت می‌شود. اولین نوبت بدون تخفیف و نوبت‌های بعدی مشمول ۱۰٪ تخفیف محصولات هستند.</p>
        </div>
        {subscription && <span className={'weekly-subscription-status ' + subscription.status}>
          {subscription.status === 'active' ? 'فعال' : subscription.status === 'paused' ? 'متوقف' : 'لغوشده'}
        </span>}
      </div>

      <p className="weekly-subscription-alert" role="note">نسخه اولیه: این بخش برنامه و نوبت‌های تحویل را ثبت می‌کند. اتصال پردازشگر ثبت خودکار سفارش به موتور سفارش در مرحله بعد انجام می‌شود؛ فعلاً سفارش واقعی به‌صورت خودکار ساخته نمی‌شود.</p>
      {error && <p className="weekly-subscription-alert error" role="alert">{error}</p>}
      {notice && <p className="weekly-subscription-alert success" role="status">{notice}</p>}

      {subscription?.status === 'active' && subscription.nextDeliveryAt && (
        <div className="weekly-subscription-next">
          <span>تحویل بعدی</span>
          <strong>{dates.format(new Date(subscription.nextDeliveryAt))}</strong>
          <small>مانده تا تحویل: {countdown}</small>
          <small>مهلت لغو تا ۲۴ ساعت قبل از تحویل</small>
        </div>
      )}

      <form className="weekly-subscription-form" onSubmit={submit}>
        <label>تناوب تحویل
          <select value={frequency} onChange={event => setFrequency(event.target.value)}>
            <option value="daily">هر روز</option>
            <option value="weekly">هفته‌ای یک‌بار</option>
            <option value="twice_weekly">هفته‌ای دو بار</option>
          </select>
        </label>

        {frequency !== 'daily' && <fieldset className="weekly-subscription-days">
          <legend>{frequency === 'weekly' ? 'روز تحویل' : 'دو روز تحویل'}</legend>
          {days.map(day => <label key={day.value}>
            <input type="checkbox" checked={weekdays.includes(day.value)} onChange={() => toggleDay(day.value)} />
            {day.label}
          </label>)}
        </fieldset>}

        <label>ساعت تحویل
          <input type="time" value={deliveryTime} onChange={event => setDeliveryTime(event.target.value)} required />
        </label>
        <label>نشانی تحویل
          <select value={addressId} onChange={event => setAddressId(event.target.value)} required>
            <option value="">انتخاب نشانی</option>
            {addressOptions.map(address => <option key={address.id} value={address.id}>{address.title} — {address.address}</option>)}
          </select>
        </label>
        <label>روش ارسال
          <select value={deliveryMethod} onChange={event => setDeliveryMethod(event.target.value)}>
            <option value="economy">اقتصادی</option><option value="standard">عادی</option>
            <option value="express">سریع</option><option value="urgent">فوری</option>
          </select>
        </label>
        <label>بازه تحویل
          <select value={deliverySlot} onChange={event => setDeliverySlot(event.target.value)}>
            <option value="morning">۹ تا ۱۲</option><option value="afternoon">۱۲ تا ۱۵</option><option value="evening">۱۵ تا ۱۸</option>
          </select>
        </label>
        <div className="weekly-subscription-actions">
          <button type="submit" disabled={busy || subscription?.status === 'paused' || !addressId || (frequency === 'weekly' && weekdays.length !== 1) || (frequency === 'twice_weekly' && weekdays.length !== 2)}>
            {busy ? 'در حال ثبت…' : subscription?.status === 'paused' ? 'ابتدا اشتراک را ادامه دهید' : subscription?.status === 'active' ? 'ذخیره برنامه' : 'فعال‌سازی اشتراک'}
          </button>
          {subscription?.status === 'active' && <button type="button" className="secondary" disabled={busy}
            onClick={() => action('pause', 'اشتراک موقتاً متوقف شد.')}>توقف موقت</button>}
          {subscription?.status === 'paused' && <button type="button" className="secondary" disabled={busy}
            onClick={() => action('resume', 'اشتراک دوباره فعال شد.')}>ادامه اشتراک</button>}
          {subscription && subscription.status !== 'cancelled' && <button type="button" className="danger" disabled={busy}
            onClick={() => action('cancel', 'اشتراک لغو شد.')}>لغو اشتراک</button>}
        </div>
      </form>

      {addressOptions.length === 0 && <p className="weekly-subscription-hint">برای فعال‌سازی، ابتدا یک نشانی تحویل در حساب کاربری ثبت کنید.</p>}

      {upcoming.length > 0 && <div className="weekly-subscription-occurrences">
        <h3>نوبت‌های پیش‌رو</h3>
        {upcoming.slice(0, 6).map(item => {
          const canCancel = item.status === 'scheduled' && Date.now() < new Date(item.cancellationDeadline).getTime();
          return <div className="weekly-subscription-occurrence" key={item._id}>
            <div><strong>{dates.format(new Date(item.deliveryAt))}</strong><small>{statusLabels[item.status] || item.status}</small></div>
            {canCancel && <button type="button" disabled={busy} onClick={() => cancelOccurrence(item._id)}>لغو این نوبت</button>}
          </div>;
        })}
      </div>}

      <p className="weekly-subscription-footnote">برای اولین تحویل حداقل ۴۸ ساعت فاصله لازم است. لغو نوبت تا پیش از ورود به بازه ۲۴ ساعت پایانی امکان‌پذیر است؛ توقف یا لغو اشتراک نیز نوبت‌های واردشده به این بازه را تغییر نمی‌دهد. ثبت سفارش خودکار به معنی برداشت خودکار وجه نیست.</p>
    </section>
  );
}
