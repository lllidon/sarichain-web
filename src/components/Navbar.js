'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import './Navbar.css';
import SearchModal from './modals/SearchModal';
import ProductMegaMenu from './Products/ProductMegaMenu';
import SolutionsMegaMenu from './SolutionsMegaMenu';
import NavQuickActions from './NavQuickActions';
import MobileSiteMenu from './MobileSiteMenu';

const Navbar = ({ session, profile = null, wallet = null, productImages = {} }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
    <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="nav-container">
        {/* Logo */}
        <div className="logo">
          <a href="/">
            <img src="/img/sarichain-logo.svg" alt="ساری‌چین" width="142" height="48" />
          </a>
        </div>

        <MobileSiteMenu className="nav-mobile-menu" label="" />

        {/* Navigation Menu */}
        <ul className="nav-menu">
          <ProductMegaMenu />
          <SolutionsMegaMenu />
          <li className="nav-item"><Link href="/categories" className="nav-link">بازار محصولات</Link></li>
          <li className="nav-item"><Link href="/suppliers" className="nav-link">تولیدکنندگان</Link></li>
          <li className="nav-item"><Link href="/pilot" className="nav-link">راهنما و آموزش</Link></li>
          <li className="nav-item"><Link href="/support" className="nav-link">پشتیبانی</Link></li>
        </ul>

                  {/* Right side buttons */}
          <div className="nav-buttons">
            <button className="search-btn" onClick={() => setIsSearchOpen(true)}>
              <FontAwesomeIcon icon={faMagnifyingGlass} />
            </button>
            <NavQuickActions session={session} profile={profile} wallet={wallet} productImages={productImages} />
          </div>
        </div>
      </nav>

      {/* Modals */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
};

export default Navbar;