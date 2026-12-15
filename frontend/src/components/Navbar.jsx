import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Globe, Lock, Menu, X } from 'lucide-react';

export default function Navbar({
  academyName,
  language,
  onToggleLanguage,
  t,
  currentView = 'public',
  onOpenAdmin,
  onOpenEnquiry,
  onOpenAboutCoach,
  onNavigateSection,
}) {
  const headerRef = useRef(null);
  const menuRef = useRef(null);

  const [isWide, setIsWide] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState(() =>
    typeof window !== 'undefined' ? window.location.hash || '#top' : '#top'
  );

  const supportsPopover =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

  const closeMenu = useCallback(() => {
    const menuEl = menuRef.current;
    if (!menuEl) return;
    if (supportsPopover) {
      if (menuEl.matches(':popover-open')) {
        menuEl.hidePopover();
      }
    } else {
      menuEl.removeAttribute('data-open');
      setMenuOpen(false);
    }
  }, [supportsPopover]);

  const measureLayout = useCallback(() => {
    const headerEl = headerRef.current;
    const menuEl = menuRef.current;
    if (!headerEl || !menuEl) return;

    const viewportWide =
      (headerEl.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280)) >=
      960;

    if (viewportWide) {
      if (supportsPopover) {
        if (menuEl.matches(':popover-open')) {
          try {
            menuEl.hidePopover();
          } catch {
            // Ignore
          }
        }
        menuEl.removeAttribute('popover');
      } else {
        menuEl.removeAttribute('data-open');
      }
      setIsWide(true);
      setMenuOpen(false);
    } else {
      if (supportsPopover) {
        menuEl.setAttribute('popover', 'auto');
      }
      setIsWide(false);
    }
  }, [supportsPopover]);

  useLayoutEffect(() => {
    measureLayout();
  }, [language, academyName, measureLayout]);

  useEffect(() => {
    const headerEl = headerRef.current;
    if (!headerEl || typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(() => {
      measureLayout();
    });

    observer.observe(headerEl);
    return () => observer.disconnect();
  }, [measureLayout]);

  useEffect(() => {
    const menuEl = menuRef.current;
    if (!menuEl || !supportsPopover) return undefined;

    function handleToggle(event) {
      setMenuOpen(event.newState === 'open');
    }

    menuEl.addEventListener('toggle', handleToggle);
    return () => menuEl.removeEventListener('toggle', handleToggle);
  }, [supportsPopover]);

  useEffect(() => {
    function handleHashChange() {
      setActiveHash(window.location.hash || '#top');
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function handleFallbackToggle() {
    if (supportsPopover) return;
    const menuEl = menuRef.current;
    if (!menuEl) return;
    if (menuEl.hasAttribute('data-open')) {
      menuEl.removeAttribute('data-open');
      setMenuOpen(false);
    } else {
      menuEl.setAttribute('data-open', 'true');
      setMenuOpen(true);
    }
  }

  function handleNavClick(e, href) {
    if (href === '#/enquiry') {
      e.preventDefault();
      setActiveHash('#/enquiry');
      if (!isWide) closeMenu();
      onOpenEnquiry?.();
      return;
    }

    if (href === '#/about-coach') {
      e.preventDefault();
      setActiveHash('#/about-coach');
      if (!isWide) closeMenu();
      onOpenAboutCoach?.();
      return;
    }

    setActiveHash(href);
    if (!isWide) {
      closeMenu();
    }

    if (currentView !== 'public' && onNavigateSection) {
      e.preventDefault();
      onNavigateSection(href);
    }
  }

  const isTamil = language === 'Tamil';

  const navItems = [
    { href: '#courses', label: t.navCourses },
    { href: '#pillars', label: isTamil ? 'சிறப்பம்சங்கள்' : 'Why Us' },
    { href: '#facilities', label: isTamil ? 'பயிற்சி வசதிகள்' : 'Facilities' },
    { href: '#location', label: isTamil ? 'முகவரி' : 'Location' },
    { href: '#/about-coach', label: t.navAboutCoach },
  ];

  const mobileExtraItems = [
    { href: '#announcements', label: t.navAnnouncements },
    { href: '#/enquiry', label: t.navEnquiry },
  ];

  return (
    <header ref={headerRef} className={`site-header${isWide ? ' is-wide' : ''}`}>
      <div className="tricolour-hairline" aria-hidden="true" />
      <div className="container header-inner">
        <a href="#top" className="brand" onClick={(e) => handleNavClick(e, '#top')}>
          <img
            src="/eswar-logo.png"
            alt="Eswar Army Academy Logo"
            width="44"
            height="44"
            className="academy-logo academy-logo-nav"
          />
          <span className="brand-text">
            <span className="brand-title">{academyName}</span>
            <span className="brand-subtitle">{t.brandSubtitle}</span>
          </span>
        </a>

        <div className="header-controls">
          <nav className="site-nav" aria-label="Main Navigation">
            <button
              type="button"
              className="btn btn-nav-menu btn-sm menu-button"
              popovertarget={supportsPopover ? 'site-menu' : undefined}
              popovertargetaction={supportsPopover ? 'toggle' : undefined}
              aria-controls="site-menu"
              aria-expanded={menuOpen}
              onClick={supportsPopover ? undefined : handleFallbackToggle}
            >
              {menuOpen ? (
                <X size={18} aria-hidden="true" />
              ) : (
                <Menu size={18} aria-hidden="true" />
              )}
              <span>{t.navMenuLabel || 'Menu'}</span>
            </button>

            <ul id="site-menu" ref={menuRef} className="site-menu">
              {navItems.map((item) => {
                const isCurrent =
                  item.href === '#/about-coach'
                    ? currentView === 'about-coach'
                    : currentView === 'public' && activeHash === item.href;
                return (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="nav-link"
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={(e) => handleNavClick(e, item.href)}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
              {mobileExtraItems.map((item) => {
                const isCurrent =
                  item.href === '#/enquiry'
                    ? currentView === 'enquiry'
                    : currentView === 'public' && activeHash === item.href;
                return (
                  <li key={item.href} className="menu-mobile-only">
                    <a
                      href={item.href}
                      className="nav-link"
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={(e) => handleNavClick(e, item.href)}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
              <li className="menu-admin-item">
                <button
                  type="button"
                  className="btn btn-primary btn-sm menu-admin-btn"
                  onClick={() => {
                    closeMenu();
                    onOpenEnquiry?.();
                  }}
                >
                  <span>{t.navEnquiry}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm menu-admin-btn"
                  onClick={() => {
                    closeMenu();
                    onOpenAdmin();
                  }}
                >
                  <Lock size={15} aria-hidden="true" />
                  <span>{t.navAdmin}</span>
                </button>
              </li>
            </ul>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="btn btn-nav-lang btn-sm"
              onClick={onToggleLanguage}
              aria-label={`Switch language to ${language === 'English' ? 'Tamil' : 'English'}`}
            >
              <Globe size={15} aria-hidden="true" />
              <span>{t.langSwitchLabel}</span>
            </button>

            <a
              href="#/enquiry"
              className="btn btn-primary btn-sm btn-nav-enquire"
              aria-current={currentView === 'enquiry' ? 'page' : undefined}
              onClick={(e) => handleNavClick(e, '#/enquiry')}
            >
              {t.navEnquiry}
            </a>

            <button
              type="button"
              className="btn-nav-admin-icon"
              onClick={onOpenAdmin}
              aria-label={t.navAdmin}
              title={t.navAdmin}
            >
              <Lock size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <div className="scroll-progress-track" aria-hidden="true">
        <div className="scroll-progress-bar" />
      </div>
    </header>
  );
}
