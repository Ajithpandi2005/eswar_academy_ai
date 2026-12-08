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
  const innerRef = useRef(null);
  const menuRef = useRef(null);
  const collapsedWidthRef = useRef(0);
  const isWideRef = useRef(true);
  const userInteractedMenuRef = useRef(false);
  const autoCloseTimerRef = useRef(null);

  const [isWide, setIsWide] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState(() =>
    typeof window !== 'undefined' ? window.location.hash || '#top' : '#top'
  );

  const supportsPopover =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

  const openMenu = useCallback(() => {
    const menuEl = menuRef.current;
    if (!menuEl || isWideRef.current) return;
    if (supportsPopover) {
      if (!menuEl.matches(':popover-open')) {
        try {
          menuEl.showPopover();
        } catch {
          // Ignore if already open or detached
        }
      }
    } else {
      menuEl.setAttribute('data-open', 'true');
      setMenuOpen(true);
    }
  }, [supportsPopover]);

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
    const innerEl = innerRef.current;
    const menuEl = menuRef.current;
    if (!headerEl || !innerEl || !menuEl) return;

    const wasOpen = supportsPopover
      ? menuEl.matches(':popover-open')
      : menuEl.hasAttribute('data-open');

    headerEl.classList.add('is-measuring', 'is-wide');
    if (supportsPopover) {
      menuEl.removeAttribute('popover');
    } else {
      menuEl.removeAttribute('data-open');
    }

    const fitsInline = innerEl.scrollWidth <= innerEl.clientWidth + 1;

    if (fitsInline) {
      isWideRef.current = true;
      collapsedWidthRef.current = 0;
      setIsWide(true);
      setMenuOpen(false);
    } else {
      isWideRef.current = false;
      collapsedWidthRef.current = headerEl.clientWidth;
      headerEl.classList.remove('is-wide');
      if (supportsPopover) {
        menuEl.setAttribute('popover', 'auto');
        if (wasOpen) {
          try {
            menuEl.showPopover();
          } catch {
            // Ignore if already open or detached
          }
        }
      } else if (wasOpen) {
        menuEl.setAttribute('data-open', 'true');
      }
      setIsWide(false);
      setMenuOpen(wasOpen);
    }

    requestAnimationFrame(() => {
      headerEl.classList.remove('is-measuring');
    });
  }, [supportsPopover]);

  useLayoutEffect(() => {
    collapsedWidthRef.current = 0;
    measureLayout();
  }, [language, academyName, measureLayout]);

  useEffect(() => {
    const headerEl = headerRef.current;
    const menuEl = menuRef.current;
    if (!headerEl || !menuEl || typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(() => {
      const currentWidth = headerEl.clientWidth;
      if (isWideRef.current || currentWidth > collapsedWidthRef.current) {
        measureLayout();
      }
    });

    observer.observe(headerEl);
    observer.observe(menuEl);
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

  // Automatically open Menu bar 3s after page open, then close 5s later so visitors notice it
  useEffect(() => {
    const openTimer = window.setTimeout(() => {
      if (userInteractedMenuRef.current || isWideRef.current) return;
      openMenu();
      autoCloseTimerRef.current = window.setTimeout(() => {
        if (!userInteractedMenuRef.current) {
          closeMenu();
        }
      }, 5000);
    }, 3000);

    return () => {
      window.clearTimeout(openTimer);
      if (autoCloseTimerRef.current) {
        window.clearTimeout(autoCloseTimerRef.current);
      }
    };
  }, [openMenu, closeMenu]);

  function markManualMenuInteraction() {
    userInteractedMenuRef.current = true;
    if (autoCloseTimerRef.current) {
      window.clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  }

  function handleFallbackToggle() {
    markManualMenuInteraction();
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
    markManualMenuInteraction();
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

  const navItems = [
    { href: '#announcements', label: t.navAnnouncements },
    { href: '#pillars', label: t.navPillars },
    { href: '#courses', label: t.navCourses },
    { href: '#location', label: t.navLocation },
    { href: '#/about-coach', label: t.navAboutCoach },
    { href: '#/enquiry', label: t.navEnquiry },
  ];

  return (
    <header ref={headerRef} className={`site-header${isWide ? ' is-wide' : ''}`}>
      <div className="header-ribbon" aria-hidden="true" />
      <div ref={innerRef} className="container header-inner">
        <a href="#top" className="brand" onClick={(e) => handleNavClick(e, '#top')}>
          <img
            src="/eswar-logo.png"
            alt="Eswar Army Academy Logo"
            width="48"
            height="48"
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
              onClick={supportsPopover ? markManualMenuInteraction : handleFallbackToggle}
            >
              {menuOpen ? (
                <X size={17} aria-hidden="true" />
              ) : (
                <Menu size={17} aria-hidden="true" />
              )}
              <span>{t.navMenuLabel || 'Menu'}</span>
            </button>

            <ul id="site-menu" ref={menuRef} className="site-menu">
              {navItems.map((item) => {
                const isCurrent =
                  item.href === '#/enquiry'
                    ? currentView === 'enquiry'
                    : item.href === '#/about-coach'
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
              <li className="menu-admin-item">
                <button
                  type="button"
                  className="btn btn-primary btn-sm menu-admin-btn"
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

            <button
              type="button"
              className="btn btn-primary btn-sm btn-nav-admin"
              onClick={onOpenAdmin}
            >
              <Lock size={15} aria-hidden="true" />
              <span>{t.navAdmin}</span>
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
