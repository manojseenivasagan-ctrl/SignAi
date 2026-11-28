import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { APP_INFO } from '../../constants/appInfo';
import { useAuth } from '../../context/authContextInstance';
import { BrandLogo } from '../common/BrandLogo';
import { ConfirmModal } from '../common/ConfirmModal';

export function Navbar() {
  const { isAuthenticated, isDemoMode, user, logout, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    if (!profileOpen) return undefined;

    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  const handleTryDemo = () => {
    enterDemoMode();
    setMenuOpen(false);
    navigate('/conversation');
  };

  const handleConfirmLogout = async () => {
    setLogoutModalOpen(false);
    setProfileOpen(false);
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <>
      <header className="sb-navbar sticky-top">
        <nav className="container py-2" aria-label="Primary navigation">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <Link
              to={isAuthenticated ? '/dashboard' : '/'}
              className="text-decoration-none"
              onClick={() => {
                setMenuOpen(false);
                setProfileOpen(false);
              }}
            >
              <BrandLogo />
            </Link>

            <div className="d-flex align-items-center gap-2">
              {isDemoMode && !isAuthenticated && (
                <span className="sb-pill-badge d-none d-sm-inline-flex">
                  <Sparkles size={14} aria-hidden="true" />
                  Demo Mode
                </span>
              )}

              <button
                type="button"
                className="btn btn-outline-primary d-lg-none"
                style={{ minHeight: '44px', minWidth: '44px' }}
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-label="Toggle navigation menu"
              >
                {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
              </button>
            </div>

            <div className="d-none d-lg-flex align-items-center gap-2">
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `btn sb-btn ${isActive ? 'btn-primary' : 'btn-light text-dark'}`
                }
              >
                <LayoutDashboard size={18} aria-hidden="true" />
                Dashboard
              </NavLink>
              <NavLink
                to="/conversation"
                className={({ isActive }) =>
                  `btn sb-btn ${isActive ? 'btn-primary' : 'btn-light text-dark'}`
                }
              >
                <MessageSquare size={18} aria-hidden="true" />
                Translate
              </NavLink>

              {isAuthenticated ? (
                <div className="position-relative ms-1" ref={profileMenuRef}>
                  <button
                    type="button"
                    className="btn btn-outline-primary sb-btn rounded-pill px-3"
                    onClick={() => setProfileOpen((prev) => !prev)}
                    aria-expanded={profileOpen}
                    aria-haspopup="menu"
                    aria-label="Open profile menu"
                  >
                    <User size={18} aria-hidden="true" />
                    <span>{user?.fullName?.split(' ')[0] || 'Profile'}</span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>

                  {profileOpen && (
                    <div
                      className="sb-card position-absolute end-0 mt-2 p-3 shadow-lg"
                      style={{ width: '260px', zIndex: 1050 }}
                      role="menu"
                    >
                      <div className="pb-2 mb-2 border-bottom">
                        <div className="fw-bold">{user?.fullName}</div>
                        <div className="small text-muted text-truncate">{user?.email}</div>
                        <span className="badge text-bg-light border mt-1">
                          {user?.userType} · {user?.preferredLanguage}
                        </span>
                      </div>

                      <Link
                        to="/preferences"
                        className="btn btn-light sb-btn w-100 justify-content-start mb-2"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                      >
                        <User size={16} aria-hidden="true" />
                        Profile
                      </Link>

                      <button
                        type="button"
                        className="btn btn-outline-danger sb-btn w-100 justify-content-start mb-2"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          setLogoutModalOpen(true);
                        }}
                      >
                        <LogOut size={16} aria-hidden="true" />
                        Logout
                      </button>

                      <div className="pt-2 border-top d-flex justify-content-between align-items-center small text-muted">
                        <span>{APP_INFO.name}</span>
                        <span className="fw-semibold">v{APP_INFO.version}</span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link to="/login" className="btn btn-light sb-btn ms-1">
                    Login
                  </Link>
                  <Link to="/signup" className="btn btn-primary sb-btn">
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Mobile Drawer */}
          {menuOpen && (
            <div className="d-lg-none pt-3 pb-2 border-top mt-2 d-flex flex-column gap-2">
              {isAuthenticated && (
                <div className="p-3 rounded-4 border mb-1" style={{ backgroundColor: 'var(--sb-surface-muted)' }}>
                  <div className="d-flex align-items-center gap-2 fw-bold">
                    <User size={16} aria-hidden="true" />
                    <span>{user?.fullName}</span>
                  </div>
                  <div className="small text-muted">{user?.email}</div>
                </div>
              )}

              <NavLink
                to="/dashboard"
                className="btn btn-light sb-btn justify-content-start"
                onClick={() => setMenuOpen(false)}
              >
                <LayoutDashboard size={18} aria-hidden="true" />
                Dashboard
              </NavLink>
              <NavLink
                to="/conversation"
                className="btn btn-light sb-btn justify-content-start"
                onClick={() => setMenuOpen(false)}
              >
                <MessageSquare size={18} aria-hidden="true" />
                Translate (Sign ⇄ Speech)
              </NavLink>
              {isAuthenticated && (
                <NavLink
                  to="/preferences"
                  className="btn btn-light sb-btn justify-content-start"
                  onClick={() => setMenuOpen(false)}
                >
                  <User size={18} aria-hidden="true" />
                  Profile
                </NavLink>
              )}

              {isAuthenticated ? (
                <button
                  type="button"
                  className="btn btn-outline-danger sb-btn justify-content-start"
                  onClick={() => setLogoutModalOpen(true)}
                >
                  <LogOut size={18} aria-hidden="true" />
                  Logout
                </button>
              ) : (
                <>
                  <button type="button" className="btn btn-outline-primary sb-btn" onClick={handleTryDemo}>
                    <Sparkles size={18} aria-hidden="true" />
                    Try Demo
                  </button>
                  <Link
                    to="/login"
                    className="btn btn-light sb-btn"
                    onClick={() => setMenuOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="btn btn-primary sb-btn"
                    onClick={() => setMenuOpen(false)}
                  >
                    Create Account
                  </Link>
                </>
              )}

              <div className="px-2 pt-2 border-top d-flex justify-content-between small text-muted">
                <span>{APP_INFO.name}</span>
                <span>v{APP_INFO.version}</span>
              </div>
            </div>
          )}
        </nav>
      </header>

      <ConfirmModal
        isOpen={logoutModalOpen}
        title="Sign out of SignBridge AI?"
        description="Your accessibility preferences and conversation history remain safely saved for your next sign-in."
        confirmLabel="Yes, Log Out"
        confirmVariant="danger"
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutModalOpen(false)}
      />
    </>
  );
}
