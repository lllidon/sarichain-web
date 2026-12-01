'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import './KarshaWalletActions.css';
const fmt=new Intl.NumberFormat('fa-IR');
const precise=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:8});
const labels={pending:'در انتظار بررسی',paid:'پرداخت شده',approved:'تأیید شده',rejected:'رد شده',cancelled:'لغو شده',expired:'منقضی شده',payout_pending:'در انتظار تسویه'};
async function get(op){const r=await fetch('/api/account-financial?op='+op,{cache:'no-store'});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.message||'دریافت اطلاعات مالی ناموفق بود.');return d;}
export default function KarshaWalletActions(){
 const router=useRouter();const [summary,setSummary]=useState(null);const [deposits,setDeposits]=useState([]);const [withdrawals,setWithdrawals]=useState([]);const [instructions,setInstructions]=useState(null);
 const [method,setMethod]=useState('test_gateway');const [amount,setAmount]=useState('');const [payer,setPayer]=useState('');const [tracking,setTracking]=useState('');
 const [amountKarsa,setAmountKarsa]=useState('');const [iban,setIban]=useState('');const [holder,setHolder]=useState('');
 const [busy,setBusy]=useState('');const [error,setError]=useState('');const [notice,setNotice]=useState('');const [revision,setRevision]=useState(0);
 useEffect(()=>{let alive=true;Promise.all([get('summary'),get('deposits'),get('withdrawals'),get('instructions')]).then(([s,d,w,i])=>{if(alive){setSummary(s);setDeposits(d.items||[]);setWithdrawals(w.items||[]);setInstructions(i);}}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[revision]);
 async function send(kind,body){const r=await fetch('/api/account-financial?op='+kind,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.message||'عملیات مالی ناموفق بود.');return d;}
 async function deposit(e){e.preventDefault();setBusy('deposit');setError('');setNotice('');try{const n=Number(amount);if(!Number.isSafeInteger(n)||n<=0)throw new Error('مبلغ شارژ باید عدد صحیح و مثبت به تومان باشد.');if(method==='bank_transfer'&&(!payer.trim()||!tracking.trim()))throw new Error('نام واریزکننده و کد پیگیری الزامی است.');const d=await send('deposit',{amountToman:n,method,trackingCode:tracking,payerName:payer});setAmount('');setPayer('');setTracking('');if(method==='test_gateway'&&d.paymentUrl){window.location.assign(d.paymentUrl);return;}setNotice('درخواست انتقال بانکی ثبت شد و پس از بررسی به کیف پول افزوده می‌شود.');setRevision(v=>v+1);}catch(e){setError(e.message);}finally{setBusy('');}}
 async function withdraw(e){e.preventDefault();setBusy('withdrawal');setError('');setNotice('');try{const n=Number(amountKarsa);if(!Number.isFinite(n)||n<=0)throw new Error('مقدار کارسا را معتبر وارد کنید.');if(!/^IR[0-9]{24}$/i.test(iban.replace(/\s/g,'')))throw new Error('شماره شبای معتبر وارد کنید.');if(!holder.trim())throw new Error('نام صاحب حساب الزامی است.');await send('withdrawal',{amountKarsa:n,iban,accountHolder:holder});setAmountKarsa('');setNotice('درخواست نقد کردن ثبت شد و کارسا تا تعیین تکلیف رزرو می‌شود.');setRevision(v=>v+1);router.refresh();}catch(e){setError(e.message);}finally{setBusy('');}}
 return <section className="karsha-wallet-actions">
  <div className="karsha-financial-action-grid">
   <form className="karsha-financial-card" onSubmit={deposit}><header><span className="karsha-financial-icon">＋</span><div><h3>شارژ کیف پول</h3><p>درگاه آزمایشی یا انتقال بانکی</p></div></header>
    <label>مبلغ به تومان<input type="number" min="1" step="1" value={amount} onChange={e=>setAmount(e.target.value)} required placeholder="مثلاً ۵۰۰۰۰۰"/></label>
    <label>روش شارژ<select value={method} onChange={e=>setMethod(e.target.value)}><option value="test_gateway">درگاه آزمایشی دهات</option><option value="bank_transfer">کارت‌به‌کارت / انتقال بانکی</option></select></label>
    {method==='bank_transfer'&&<><div className="karsha-bank-instructions"><strong>واریز به حساب دهات</strong>{instructions?.configured?<><span>{instructions.bankName} · {instructions.accountHolder}</span>{instructions.cardNumber&&<span>شماره کارت: <bdi>{instructions.cardNumber}</bdi></span>}{instructions.iban&&<span>شبا: <bdi>{instructions.iban}</bdi></span>}{instructions.accountNumber&&<span>شماره حساب: <bdi>{instructions.accountNumber}</bdi></span>}</>:<span>اطلاعات حساب مقصد هنوز توسط مدیریت مالی پیکربندی نشده است.</span>}</div><label>نام واریزکننده<input value={payer} onChange={e=>setPayer(e.target.value)} maxLength={120} required/></label><label>کد پیگیری بانکی<input value={tracking} onChange={e=>setTracking(e.target.value)} maxLength={100} required/></label></>}
    <button className="partner-primary" disabled={Boolean(busy)}>{busy==='deposit'?'در حال ثبت…':method==='test_gateway'?'ادامه به درگاه آزمایشی':'ثبت واریز برای بررسی'}</button>
    {method==='test_gateway'&&<small className="karsha-financial-hint">این محیط به بانک متصل نیست و فقط جریان آزمایشی پرداخت را اجرا می‌کند.</small>}
   </form>
   <form className="karsha-financial-card" onSubmit={withdraw}><header><span className="karsha-financial-icon">↗</span><div><h3>نقد کردن کارسا</h3><p>درخواست واریز معادل تومانی به حساب بانکی</p></div></header>
    <label>مقدار کارسا<input type="number" min="1" step="0.00000001" max={summary?.availableKarsa||undefined} value={amountKarsa} onChange={e=>setAmountKarsa(e.target.value)} required placeholder="حداقل ۱ کارسا"/></label>
    <label>شماره شبا<input dir="ltr" value={iban} onChange={e=>setIban(e.target.value.toUpperCase())} maxLength={26} required placeholder="IR000000000000000000000000"/></label>
    <label>نام صاحب حساب<input value={holder} onChange={e=>setHolder(e.target.value)} maxLength={120} required/></label>
    <button className="partner-primary" disabled={Boolean(busy)}>{busy==='withdrawal'?'در حال ثبت…':'ثبت درخواست نقد کردن'}</button>
    <small className="karsha-financial-hint">مبلغ با نرخ لحظه درخواست محاسبه و کارسا تا تعیین تکلیف رزرو می‌شود.</small>
   </form>
  </div>
  {error&&<p className="partner-dash-feedback" role="alert">{error}</p>}{notice&&<p className="partner-dash-feedback" role="status">{notice}</p>}
  {summary&&<div className="karsha-financial-balance-note"><span>موجودی آزاد: <strong>{precise.format(summary.availableKarsa)} کارسا</strong></span><span>رزروشده: <strong>{precise.format(summary.reservedKarsa)} کارسا</strong></span>{summary.rateTomanPerKarsha!=null&&<span>نرخ: <strong>{fmt.format(summary.rateTomanPerKarsha)} تومان</strong></span>}</div>}
  <div className="karsha-financial-history-grid">
   <section><h3>درخواست‌های شارژ</h3>{!deposits.length?<p>درخواستی ثبت نشده است.</p>:deposits.map(x=><article key={x._id}><div><strong>{fmt.format(x.amountToman)} تومان</strong><small>{x.method==='test_gateway'?'درگاه آزمایشی':'انتقال بانکی'} · {new Date(x.createdAt).toLocaleDateString('fa-IR')}</small></div><b>{labels[x.status]||x.status}</b></article>)}</section>
   <section><h3>درخواست‌های نقد کردن</h3>{!withdrawals.length?<p>درخواستی ثبت نشده است.</p>:withdrawals.map(x=><article key={x._id}><div><strong>{precise.format(x.amountKarsa)} کارسا</strong><small>{fmt.format(x.amountToman)} تومان · {new Date(x.createdAt).toLocaleDateString('fa-IR')}</small></div><b>{labels[x.status]||x.status}</b></article>)}</section>
  </div>
 </section>;
}
