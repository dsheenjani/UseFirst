import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ChefHat, CircleUserRound, CookingPot, House, LogOut, Menu, Package, ShoppingBasket, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import styles from './AppShell.module.css';

const primaryLinks = [
  { to: '/', label: 'Home', Icon: House, end: true },
  { to: '/pantry', label: 'Pantry', Icon: Package },
  { to: '/cook', label: 'Cook', Icon: CookingPot },
  { to: '/recipes', label: 'Recipes', Icon: ChefHat },
  { to: '/shopping', label: 'Shopping', Icon: ShoppingBasket },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const accountButtonRef = useRef(null);

  useEffect(() => {
    if (menuOpen) menuRef.current?.querySelector('[role="menuitem"]:not(:disabled)')?.focus();
  }, [menuOpen]);

  async function handleLogout() {
    try {
      await logout.mutateAsync();
      navigate('/login', { replace: true });
    } catch {
      // The mutation preserves its error state; remain on the protected shell.
    }
  }

  return (
    <div className={styles.app}>
      <a className={styles.skip} href="#main-content">Skip to main content</a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <NavLink to="/" className={styles.brand} aria-label="UseFirst home"><span className={styles.brandMark}><ChefHat size={20} /></span>UseFirst</NavLink>
          <nav className={styles.desktopNav} aria-label="Main navigation">
            {primaryLinks.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? styles.active : ''}>{label}</NavLink>)}
            <NavLink to="/waste" className={({ isActive }) => isActive ? styles.active : ''}>Waste</NavLink>
          </nav>
          <div className={styles.account}>
            <button ref={accountButtonRef} type="button" className={styles.accountButton} aria-expanded={menuOpen} aria-controls="account-menu" aria-haspopup="menu" onClick={() => setMenuOpen(!menuOpen)}>
              <CircleUserRound size={20} /><span>{user?.name ?? 'Account'}</span><Menu size={17} />
            </button>
            {menuOpen && <div
              ref={menuRef}
              id="account-menu"
              className={styles.menu}
              role="menu"
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setMenuOpen(false);
                  accountButtonRef.current?.focus();
                }
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
                  const current = items.indexOf(document.activeElement);
                  const direction = event.key === 'ArrowDown' ? 1 : -1;
                  items[(current + direction + items.length) % items.length]?.focus();
                }
              }}
            >
              <span className={styles.greeting}>Signed in as {user?.email}</span>
              <NavLink to="/waste" role="menuitem" onClick={() => setMenuOpen(false)}>Waste insights</NavLink>
              <button type="button" role="menuitem" onClick={handleLogout} disabled={logout.isPending}><LogOut size={16} />{logout.isPending ? 'Logging out…' : 'Log out'}</button>
              <button type="button" className={styles.closeMenu} aria-label="Close account menu" onClick={() => setMenuOpen(false)}><X size={16} /></button>
            </div>}
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex="-1" className={styles.main}><Outlet /></main>
      <nav className={styles.bottomNav} aria-label="Main navigation">
        {primaryLinks.map(({ to, label, Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? styles.bottomActive : ''}><Icon size={21} /><span>{label}</span></NavLink>)}
      </nav>
    </div>
  );
}
