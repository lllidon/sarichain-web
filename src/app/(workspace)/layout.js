import Image from 'next/image';
import Link from 'next/link';
import '../../components/Partners/PartnerDashboard.css';

export default function WorkspaceLayout({ children }) {
  return <div className="partner-workspace">
    <header className="partner-workspace-header">
      <Link href="/partners" className="partner-workspace-brand">
        <Image src="/img/sarichain-logo.svg" width={116} height={39} alt="" unoptimized />
        <span>میز کار ساری‌چین</span>
      </Link>
      <nav className="partner-workspace-site-nav" aria-label="منوی اصلی ساری‌چین">
        <Link href="/categories">محصولات</Link>
        <Link href="/pilot">راهکارها</Link>
        <Link href="/categories">بازار محصولات</Link>
        <Link href="/suppliers">تولیدکنندگان</Link>
        <Link href="/pilot">راهنما و آموزش</Link>
        <Link href="/support">پشتیبانی</Link>
      </nav>
      <div className="partner-workspace-links"><Link href="/">بازگشت به سایت</Link></div>
    </header>
    <main>{children}</main>
  </div>;
}
