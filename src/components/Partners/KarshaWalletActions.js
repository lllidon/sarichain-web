'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import './KarshaWalletActions.css';

const fmt = new Intl.NumberFormat('fa-IR');
const precise = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 8 });

const KARSA_SCALE = 100000000n;
const RATE_SCALE = 100n;

function previewDepositConversion(value, unit, rateValue) {
  const rateMinor = BigInt(Math.round(Number(rateValue) * Number(RATE_SCALE)));
  if (rateMinor <= 0n || !value) return null;
  if (unit === 'TOMAN') {
    if (!/^[0-9]+$/.test(value)) return null;
    const toman = BigInt(value);
    if (toman <= 0n) return null;
    const atoms = (toman * KARSA_SCALE * RATE_SCALE) / rateMinor;
    if (atoms <= 0n) return null;
    return { amountToman: Number(toman), amountRial: Number(toman) * 10, amountKarsa: Number(atoms) / Number(KARSA_SCALE) };
  }
  if (!/^[0-9]+(?:[.][0-9]{1,8})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const atoms = BigInt(whole) * KARSA_SCALE + BigInt((fraction + '00000000').slice(0, 8));
  if (atoms <= 0n) return null;
  const denominator = KARSA_SCALE * RATE_SCALE;
  const toman = (atoms * rateMinor + denominator / 2n) / denominator;
  if (toman <= 0n) return null;
  return { amountToman: Number(toman), amountRial: Number(toman) * 10, amountKarsa: Number(atoms) / Number(KARSA_SCALE) };
}
const labels = {
  pending: 'در انتظار بررسی', paid: 'پرداخت شده', approved: 'تأیید شده',
  rejected: 'رد شده', cancelled: 'لغو شده', expired: 'منقضی شده',
  payout_pending: 'در انتظار تسویه',
};

async function get(op) {
  const response = await fetch('/api/account-financial?op=' + op, { cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'دریافت اطلاعات مالی ناموفق بود.');
  return data;
}

export default function KarshaWalletActions() {
  const router = useRouter();
  const [summary, setSummary] = useState(null);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [instructions, setInstructions] = useState(null);
  const [method, setMethod] = useState('test_gateway');
  const [amountUnit, setAmountUnit] = useState('TOMAN');
  const [amount, setAmount] = useState('');
  const [payer, setPayer] = useState('');
  const [tracking, setTracking] = useState('');
  const [amountKarsa, setAmountKarsa] = useState('');
  const [iban, setIban] = useState('');
  const [holder, setHolder] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let alive = true;
    Promise.all([get('summary'), get('deposits'), get('withdrawals'), get('instructions')])
      .then(([walletSummary, depositRows, withdrawalRows, depositInfo]) => {
        if (alive) {
          setSummary(walletSummary);
          setDeposits(depositRows.items || []);
          setWithdrawals(withdrawalRows.items || []);
          setInstructions(depositInfo);
        }
      })
      .catch(e => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, [revision]);

  async function send(kind, body) {
    const response = await fetch('/api/account-financial?op=' + kind, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'عملیات مالی ناموفق بود.');
    return data;
  }

  const enteredAmount = amount.trim() === '' ? NaN : Number(amount);
  const rate = Number(summary?.rateTomanPerKarsha || 0);
  const depositPreview = previewDepositConversion(amount, amountUnit, rate);
  const isRial = summary?.currencyPreference === 'IRR';

  async function deposit(event) {
    event.preventDefault();
    setBusy('deposit');
    setError('');
    setNotice('');
    try {
      if (!Number.isFinite(enteredAmount) || enteredAmount <= 0) {
        throw new Error('مبلغ شارژ را به‌صورت عدد مثبت وارد کنید.');
      }
      if (amountUnit === 'TOMAN' && !Number.isSafeInteger(enteredAmount)) {
        throw new Error('مبلغ تومان باید عدد صحیح باشد.');
      }
      if (amountUnit === 'KARSA' && (enteredAmount > 1000000000 || Math.round(enteredAmount * 100000000) / 100000000 !== enteredAmount)) {
        throw new Error('مقدار کارسا باید حداکثر با ۸ رقم اعشار وارد شود.');
      }
      if (method === 'bank_transfer' && (!payer.trim() || !tracking.trim())) {
        throw new Error('نام واریزکننده و کد پیگیری الزامی است.');
      }
      const payload = {
        amountUnit,
        ...(amountUnit === 'TOMAN' ? { amountToman: enteredAmount } : { amountKarsa: enteredAmount }),
        method,
        trackingCode: tracking,
        payerName: payer,
      };
      const data = await send('deposit', payload);
      setAmount('');
      setPayer('');
      setTracking('');
      if (method === 'test_gateway' && data.paymentUrl) {
        window.location.assign(data.paymentUrl);
        return;
      }
      setNotice('درخواست انتقال بانکی ثبت شد. مبلغ درگاه به ریال و معادل کارسای آن با نرخ ثبت‌شده در زمان درخواست محاسبه می‌شود.');
      setRevision(value => value + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  async function withdraw(event) {
    event.preventDefault();
    setBusy('withdrawal');
    setError('');
    setNotice('');
    try {
      const value = Number(amountKarsa);
      if (!Number.isFinite(value) || value <= 0) throw new Error('مقدار کارسا را معتبر وارد کنید.');
      if (!/^IR[0-9]{24}$/i.test(iban.replace(/\s/g, ''))) throw new Error('شماره شبای معتبر وارد کنید.');
      if (!holder.trim()) throw new Error('نام صاحب حساب الزامی است.');
      await send('withdrawal', { amountKarsa: value, iban, accountHolder: holder });
      setAmountKarsa('');
      setNotice('درخواست نقد کردن ثبت شد و کارسا تا تعیین تکلیف رزرو می‌شود.');
      setRevision(value => value + 1);
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="karsha-wallet-actions">
      <div className="karsha-financial-action-grid">
        <form className="karsha-financial-card" onSubmit={deposit}>
          <header>
            <span className="karsha-financial-icon">＋</span>
            <div><h3>شارژ کیف پول</h3><p>پرداخت درگاه و مبلغ واریز همواره به ریال نمایش داده می‌شود.</p></div>
          </header>

          <label>
            واحد شارژ
            <select value={amountUnit} onChange={event => { setAmountUnit(event.target.value); setAmount(''); }}>
              <option value="TOMAN">تومان</option>
              <option value="KARSA">کارسا</option>
            </select>
          </label>
          <label>
            {amountUnit === 'TOMAN' ? 'مبلغ به تومان' : 'مقدار کارسا'}
            <input
              type="number"
              min={amountUnit === 'TOMAN' ? '1' : '0.00000001'}
              max={amountUnit === 'KARSA' ? '1000000000' : undefined}
              step={amountUnit === 'TOMAN' ? '1' : '0.00000001'}
              value={amount}
              onChange={event => setAmount(event.target.value)}
              required
              placeholder={amountUnit === 'TOMAN' ? 'مثلاً ۵۰۰۰۰۰' : 'مثلاً ۵'}
            />
          </label>

          {depositPreview && (
            <div className="karsha-deposit-preview" aria-live="polite">
              <span>معادل بر اساس نرخ فعلی</span>
              <strong>{fmt.format(depositPreview.amountRial ?? depositPreview.amountToman * 10)} ریال</strong>
              <small>{precise.format(depositPreview.amountKarsa)} کارسا</small>
              <small>نرخ نهایی و مبلغ قابل پرداخت هنگام ثبت درخواست در سرور محاسبه و ثابت می‌شود.</small>
            </div>
          )}

          <label>
            روش شارژ
            <select value={method} onChange={event => setMethod(event.target.value)}>
              <option value="test_gateway">درگاه آزمایشی دهات</option>
              <option value="bank_transfer">کارت‌به‌کارت / انتقال بانکی</option>
            </select>
          </label>

          {method === 'bank_transfer' && (
            <>
              <div className="karsha-bank-instructions">
                <strong>واریز به حساب دهات</strong>
                {instructions?.configured ? (
                  <>
                    <span>{instructions.bankName} · {instructions.accountHolder}</span>
                    {instructions.cardNumber && <span>شماره کارت: <bdi>{instructions.cardNumber}</bdi></span>}
                    {instructions.iban && <span>شبا: <bdi>{instructions.iban}</bdi></span>}
                    {instructions.accountNumber && <span>شماره حساب: <bdi>{instructions.accountNumber}</bdi></span>}
                    {depositPreview && <span>مبلغ قابل واریز: <b>{fmt.format(depositPreview.amountRial ?? depositPreview.amountToman * 10)} ریال</b></span>}
                  </>
                ) : <span>اطلاعات حساب مقصد هنوز توسط مدیریت مالی پیکربندی نشده است.</span>}
              </div>
              <label>نام واریزکننده<input value={payer} onChange={event => setPayer(event.target.value)} maxLength={120} required /></label>
              <label>کد پیگیری بانکی<input value={tracking} onChange={event => setTracking(event.target.value)} maxLength={100} required /></label>
            </>
          )}

          <button className="partner-primary" disabled={Boolean(busy)}>
            {busy === 'deposit' ? 'در حال ثبت…' : method === 'test_gateway' ? 'ادامه به درگاه آزمایشی' : 'ثبت واریز برای بررسی'}
          </button>
          {method === 'test_gateway' && <small className="karsha-financial-hint">این محیط به بانک متصل نیست و فقط جریان آزمایشی پرداخت را اجرا می‌کند.</small>}
        </form>

        <form className="karsha-financial-card" onSubmit={withdraw}>
          <header>
            <span className="karsha-financial-icon">↗</span>
            <div><h3>نقد کردن کارسا</h3><p>درخواست واریز معادل تومانی به حساب بانکی</p></div>
          </header>
          <label>مقدار کارسا<input type="number" min="1" step="0.00000001" max={summary?.availableKarsa || undefined} value={amountKarsa} onChange={event => setAmountKarsa(event.target.value)} required placeholder="حداقل ۱ کارسا" /></label>
          <label>شماره شبا<input dir="ltr" value={iban} onChange={event => setIban(event.target.value.toUpperCase())} maxLength={26} required placeholder="IR000000000000000000000000" /></label>
          <label>نام صاحب حساب<input value={holder} onChange={event => setHolder(event.target.value)} maxLength={120} required /></label>
          <button className="partner-primary" disabled={Boolean(busy)}>{busy === 'withdrawal' ? 'در حال ثبت…' : 'ثبت درخواست نقد کردن'}</button>
          <small className="karsha-financial-hint">مبلغ با نرخ لحظه درخواست محاسبه و کارسا تا تعیین تکلیف رزرو می‌شود.{isRial && rate > 0 && amountKarsa ? ' معادل ریالی: ' + fmt.format(Math.ceil(Number(amountKarsa) * rate * 10)) + ' ریال.' : ''}</small>
        </form>
      </div>

      {error && <p className="partner-dash-feedback" role="alert">{error}</p>}
      {notice && <p className="partner-dash-feedback" role="status">{notice}</p>}

      {summary && (
        <div className="karsha-financial-balance-note">
          <span>موجودی آزاد: <strong>{isRial && summary.equivalentRial != null ? fmt.format(summary.equivalentRial) + ' ریال' : precise.format(summary.availableKarsa) + ' کارسا'}</strong></span>
          <span>رزروشده: <strong>{isRial && rate > 0 ? fmt.format(Math.ceil(summary.reservedKarsa * rate * 10)) + ' ریال' : precise.format(summary.reservedKarsa) + ' کارسا'}</strong></span>
          {summary.rateTomanPerKarsha != null && <span>نرخ: <strong>{fmt.format(Math.ceil(summary.rateTomanPerKarsha * 10))} ریال / کارسا</strong></span>}
        </div>
      )}

      <div className="karsha-financial-history-grid">
        <section>
          <h3>درخواست‌های شارژ</h3>
          {!deposits.length ? <p>درخواستی ثبت نشده است.</p> : deposits.map(item => (
            <article key={item._id}>
              <div>
                <strong>{fmt.format(Number(item.amountToman || 0) * 10)} ریال</strong>
                <small>{precise.format(item.amountKarsa)} کارسا · {item.method === 'test_gateway' ? 'درگاه آزمایشی' : 'انتقال بانکی'} · {new Date(item.createdAt).toLocaleDateString('fa-IR')}</small>
              </div>
              <b>{labels[item.status] || item.status}</b>
            </article>
          ))}
        </section>
        <section>
          <h3>درخواست‌های نقد کردن</h3>
          {!withdrawals.length ? <p>درخواستی ثبت نشده است.</p> : withdrawals.map(item => (
            <article key={item._id}>
              <div>
                <strong>{isRial ? fmt.format(Number(item.amountToman || 0) * 10) + ' ریال' : precise.format(item.amountKarsa) + ' کارسا'}</strong>
                <small>{precise.format(item.amountKarsa)} کارسا · {fmt.format(Number(item.amountToman || 0) * 10)} ریال · {new Date(item.createdAt).toLocaleDateString('fa-IR')}</small>
              </div>
              <b>{labels[item.status] || item.status}</b>
            </article>
          ))}
        </section>
      </div>
    </section>
  );
}
