'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Menu, X, Moon, Sun, ArrowUpRight } from 'lucide-react';
import { navigation } from '@/config/site';
import { Button } from '@/components/ui/button';
const subscribeTheme = (callback: () => void) => {
  window.addEventListener('portfolio-theme-change', callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener('portfolio-theme-change', callback);
    window.removeEventListener('storage', callback);
  };
};
export function Header() {
  const [active, setActive] = useState('home');
  const [open, setOpen] = useState(false);
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme === 'dark',
    () => true,
  );
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const update = () => {
      const point = window.scrollY + 180;
      let current = 'home';
      for (const label of navigation) {
        const el = document.getElementById(label.toLowerCase());
        if (el && el.offsetTop <= point) current = el.id;
      }
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 10
      )
        current = 'contact';
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('hashchange', update);
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    };
    const resize = () => {
      if (window.innerWidth >= 768) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('hashchange', update);
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', resize);
    };
  }, []);
  function toggleTheme() {
    const next = !dark;
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    window.dispatchEvent(new Event('portfolio-theme-change'));
    try {
      localStorage.setItem('portfolio-theme', next ? 'dark' : 'light');
    } catch {
      /* Storage can be disabled. */
    }
  }
  function links(mobile = false) {
    return navigation.map((label) => (
      <a
        key={label}
        href={`#${label.toLowerCase()}`}
        className={active === label.toLowerCase() ? 'active' : ''}
        aria-current={active === label.toLowerCase() ? 'location' : undefined}
        onClick={() => {
          setOpen(false);
          if (mobile)
            document
              .getElementById(label.toLowerCase())
              ?.focus({ preventScroll: true });
        }}
      >
        {label}
        {mobile && <ArrowUpRight size={17} />}
      </a>
    ));
  }
  return (
    <header
      ref={header}
      className="site-header"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <div className="container header-inner">
        <a
          className="wordmark"
          href="#home"
          aria-label="Tohid Pourjalali, home"
        >
          Tohid Pourjalali<span>.</span>
        </a>
        <div className="header-actions">
          <nav className="desktop-nav" aria-label="Main navigation">
            {links()}
          </nav>
          <div className="theme-divider" />
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={dark}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </Button>
          <Button
            ref={menuButton}
            variant="ghost"
            size="icon"
            className="menu-toggle"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </Button>
        </div>
      </div>
      <nav
        id="mobile-navigation"
        className="mobile-nav container"
        hidden={!open}
        aria-label="Mobile navigation"
      >
        {links(true)}
      </nav>
    </header>
  );
}
