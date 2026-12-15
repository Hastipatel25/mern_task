import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { resolveAssetUrl } from '../utils/api';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', badge: 'Home', end: true },
  { to: '/notes', label: 'Notes App', badge: 'Task 1' },
  { to: '/contacts', label: 'Contact Manager', badge: 'Task 2' },
  { to: '/profile', label: 'User Profile', badge: 'Task 3' },
  { to: '/students', label: 'Student Records', badge: 'Task 4' },
  { to: '/chat', label: 'Live Chat', badge: 'Task 5' },
  { to: '/library', label: 'Library Manager', badge: 'Task 6' },
  { to: '/feedback', label: 'Feedback & Rating', badge: 'Task 7' },
  { to: '/events', label: 'Event Registration', badge: 'Task 8' },
  { to: '/quiz', label: 'Quiz App', badge: 'Task 9' },
  { to: '/jobs', label: 'Job Tracker', badge: 'Task 10' },
];

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentItem =
    NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || NAV_ITEMS[0];

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const avatarUrl = resolveAssetUrl(user?.avatar);
  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="layout">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${sidebarOpen ? 'is-open' : ''}`}
        aria-label="Application navigation"
      >
        <div className="sidebar__brand">
          <Link
            to="/"
            className="brand-link"
            onClick={() => setSidebarOpen(false)}
          >
            <span className="brand-mark">M</span>
            <div>
              <strong className="brand-name">MERN Workspace</strong>
              <span className="brand-sub">10 Practical Modules</span>
            </div>
          </Link>
        </div>

        <nav className="sidebar__nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `sidebar__link ${isActive ? 'is-active' : ''}`
              }
            >
              <span className="sidebar__label">{item.label}</span>
              <span className="sidebar__badge">{item.badge}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__role-box">
            <span className="muted-xs">Signed in as</span>
            <strong>{user?.name}</strong>
            <span className={`role-chip role-chip--${user?.role || 'user'}`}>
              {user?.role === 'admin' ? 'Admin' : 'User'}
            </span>
          </div>
        </div>
      </aside>

      <div className="layout__content">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="btn btn--ghost btn--sm mobile-menu-btn"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label="Toggle navigation menu"
            >
              Menu
            </button>
            <div>
              <h2 className="topbar__title">{currentItem.label}</h2>
              <span className="topbar__crumb">{currentItem.badge}</span>
            </div>
          </div>

          <div className="topbar__right">
            <Link to="/profile" className="user-pill" title="Open profile">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={user?.name}
                  className="user-pill__avatar"
                />
              ) : (
                <span className="user-pill__initials">{initials}</span>
              )}
              <span className="user-pill__meta">
                <span className="user-pill__name">{user?.name}</span>
                <span className="user-pill__role">{user?.role}</span>
              </span>
            </Link>

            <Link to="/profile" className="btn btn--ghost btn--sm">
              Profile
            </Link>
            <button
              type="button"
              className="btn btn--danger btn--sm"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <main className="page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
