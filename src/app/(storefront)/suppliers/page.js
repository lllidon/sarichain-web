import SuppliersDirectory from '../../../components/Directory/SuppliersDirectory';

export const metadata = { title: 'بانک تأمین‌کنندگان مواد اولیه و تجهیزات کشاورزی', description: 'معرفی شرکت‌ها و فروشگاه‌های تأمین‌کننده نهاده‌ها و تجهیزات کشاورزی برای اعضای همکار ساری‌چین.', robots: { index: false, follow: true } };

export default function Page() {
  return <SuppliersDirectory />;
}
