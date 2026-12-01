'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import './PaymentLanding.css';

const money = new Intl.NumberFormat('fa-IR');
const precise = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 8 });
const date = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran' });

export default function PaymentLandingClient({ token: initialToken }) {
  const params = useParams();
  const token = initialToken || params?.token;
  const [payment,setPayment]=useState(null);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const [result,setResult]=useState('');
  const [remaining,setRemaining]=useState('');

  const load=useCallback(async()=>{
    if(!token)return;
    try{
      const response=await fetch('/api/karsa-test-payment/'+encodeURIComponent(token),{cache:'no-store'});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.message||'درخواست پرداخت پیدا نشد.');
      setPayment(data);
      setError('');
    }catch(e){setError(e instanceof Error?e.message:'دریافت اطلاعات پرداخت انجام نشد.');}
  },[token]);

  useEffect(()=>{load();},[load]);
  useEffect(()=>{
    if(!payment?.expiresAt||payment.status!=='pending')return;
    const update=()=>{
      const seconds=Math.max(0,Math.floor((new Date(payment.expiresAt).getTime()-Date.now())/1000));
      setRemaining(Math.floor(seconds/60)+' دقیقه و '+(seconds%60)+' ثانیه');
    };
    update();
    const id=setInterval(update,1000);
    return()=>clearInterval(id);
  },[payment]);

  async function resolve(action){
    setBusy(action);setError('');setResult('');
    try{
      const response=await fetch('/api/karsa-test-payment/'+encodeURIComponent(token),{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action}),
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.message||'ثبت نتیجه پرداخت ناموفق بود.');
      setPayment(current=>({...current,status:data.status}));
      setResult(data.status==='confirmed'?'پرداخت آزمایشی با موفقیت تأیید شد. هیچ وجه واقعی جابه‌جا نشده است.':data.status==='cancelled'?'پرداخت لغو شد.':'مهلت پرداخت پایان یافته است.');
    }catch(e){setError(e instanceof Error?e.message:'ارتباط با درگاه برقرار نشد.');}
    finally{setBusy('');}
  }

  const pending=payment?.status==='pending'&&remaining!=='0 دقیقه و 0 ثانیه';
  return <main className="test-payment-page">
    <div className="test-payment-backdrop" aria-hidden="true"><span/><span/><span/></div>
    <section className="test-payment-shell">
      <header className="test-payment-brand">
        <Link href="/" className="test-payment-logo"><span className="test-payment-mark">د</span><span><strong>دهات</strong><small>از تولید تا سفره</small></span></Link>
        <span className="test-payment-mode">محیط آزمایشی</span>
      </header>
      <div className="test-payment-content">
        <div className="test-payment-icon" aria-hidden="true"><span>↗</span></div>
        <p className="test-payment-eyebrow">درگاه پرداخت امن دهات</p>
        <h1>در حال انتقال به درگاه پرداخت</h1>
        <p className="test-payment-subtitle">این صفحه شبیه‌ساز درگاه پرداخت است. برای آزمایش جریان شارژ کیف پول، نتیجه پرداخت را انتخاب کنید.</p>
        {error&&<div className="test-payment-alert error" role="alert">{error}</div>}
        {!payment&&!error&&<div className="test-payment-loading">در حال دریافت اطلاعات درخواست…</div>}
        {payment&&<>
          <div className="test-payment-amount">
            <span>مبلغ قابل پرداخت</span>
            <strong>{money.format(payment.amountToman)} <small>تومان</small></strong>
            <div>معادل {precise.format(payment.amountKarsa)} کارسا</div>
          </div>
          <dl className="test-payment-details">
            <div><dt>پذیرنده</dt><dd>{payment.merchant||'دهات | کیف پول کارسا'}</dd></div>
            <div><dt>شرح</dt><dd>{payment.description||'شارژ کیف پول کارسا'}</dd></div>
            <div><dt>نرخ تبدیل</dt><dd>{money.format(payment.rateTomanPerKarsha)} تومان برای هر کارسا</dd></div>
            <div><dt>اعتبار درخواست</dt><dd>{payment.expiresAt?date.format(new Date(payment.expiresAt)):'—'}</dd></div>
            {payment.status==='pending'&&<div><dt>زمان باقی‌مانده</dt><dd>{remaining||'در حال محاسبه…'}</dd></div>}
          </dl>
          {payment.testMode&&<div className="test-payment-disclaimer"><strong>پرداخت آزمایشی</strong><span>این محیط به بانک یا شبکه شتاب متصل نیست. تأیید پرداخت فقط برای آزمایش ثبت شارژ در سامانه است.</span></div>}
          {result&&<div className={'test-payment-alert '+(payment.status==='confirmed'?'success':'neutral')} role="status">{result}</div>}
          {payment.status==='pending'&&!pending&&<div className="test-payment-alert neutral" role="status">مهلت این درخواست به پایان رسیده است؛ برای شارژ مجدد به کیف پول برگردید.</div>}
          {payment.status==='pending'&&<div className="test-payment-actions">
            <button type="button" className="test-payment-confirm" disabled={Boolean(busy)||!pending} onClick={()=>resolve('confirm')}>{busy==='confirm'?'در حال تأیید…':'پرداخت آزمایشی'}</button>
            <button type="button" className="test-payment-cancel" disabled={Boolean(busy)||!pending} onClick={()=>resolve('cancel')}>{busy==='cancel'?'در حال لغو…':'انصراف و لغو پرداخت'}</button>
          </div>}
          {payment.status==='confirmed'&&<div className="test-payment-complete"><span>✓</span><strong>پرداخت آزمایشی تأیید شد</strong><Link href="/partners?section=wallet">بازگشت به کیف پول</Link></div>}
          {['cancelled','expired'].includes(payment.status)&&<div className="test-payment-complete cancelled"><span>×</span><strong>{payment.status==='cancelled'?'پرداخت لغو شده است':'مهلت پرداخت به پایان رسیده است'}</strong><Link href="/partners?section=wallet">بازگشت به کیف پول</Link></div>}
        </>}
      </div>
      <footer className="test-payment-footer"><span>دهات · سامانه زنجیره تأمین محصولات کشاورزی</span><span>درگاه آزمایشی نسخه ۱</span></footer>
    </section>
  </main>;
}
