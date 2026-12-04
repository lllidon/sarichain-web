'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBars, faBoxOpen, faBuilding, faGraduationCap,
  faHeadset, faLeaf, faStore, faTruckFast,
} from '@fortawesome/free-solid-svg-icons';
import OffcanvasMenu from './OffcanvasMenu';
import './MobileSiteMenu.css';

const groups = [
  {
    title: 'بازار ساری‌چین',
    links: [
      { label: 'بازار محصولات', href: '/categories', icon: faBoxOpen },
      { label: 'تولیدکنندگان', href: '/suppliers', icon: faStore },
      { label: 'راهکارهای کشاورزی', href: '/pilot', icon: faLeaf },
    ],
  },
  {
    title: 'خدمات و همراهی',
    links: [
      { label: 'راهنما و آموزش', href: '/pilot', icon: faGraduationCap },
      { label: 'پشتیبانی', href: '/support', icon: faHeadset },
      { label: 'همکاری با ساری‌چین', href: '/partners', icon: faBuilding },
    ],
  },
];

export default function MobileSiteMenu({ className = '', label = 'منو' }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return <>
    <button type="button" className={'shared-menu-trigger ' + className}
      aria-label="باز کردن منوی ساری‌چین" aria-haspopup="dialog" aria-expanded={open}
      onClick={() => setOpen(true)}>
      <FontAwesomeIcon icon={faBars} />
      {label && <span>{label}</span>}
    </button>
    <OffcanvasMenu open={open} onClose={close} title="منوی اصلی" eyebrow="بازار و خدمات ساری‌چین">
      <div className="shared-site-menu">
        {groups.map(group => <section className="shared-menu-section" key={group.title}>
          <h3>{group.title}</h3>
          <nav aria-label={group.title}>
            {group.links.map(item => <Link key={item.href + item.label}
              href={item.href} onClick={close}
              aria-current={pathname === item.href ? 'page' : undefined}>
              <span className="shared-menu-link-icon"><FontAwesomeIcon icon={item.icon} /></span>
              <span>{item.label}</span>
              <span className="shared-menu-link-arrow">←</span>
            </Link>)}
          </nav>
        </section>)}
        <div className="shared-menu-drawer-note">
          <FontAwesomeIcon icon={faTruckFast} />
          <span>از تولیدکننده تا مصرف‌کننده، همراه زنجیره تأمین ساری‌چین</span>
        </div>
      </div>
    </OffcanvasMenu>
  </>;
}
