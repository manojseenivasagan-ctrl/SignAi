import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Hand,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/authContextInstance';
import { ConfirmModal } from '../common/ConfirmModal';

export function Navbar() {
  const { isAuthenticated, isDemoMode, user, logout, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleTryDemo = () => {
    enterDemoMode();
    setMenuOpen(false);
    navigate('/conversation');
  };

  const handleConfirmLogout = async () => {
    setLogoutModalOpen(false);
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
              to={isAuthenticated || isDemoMode ? '/dashboard' : '/'}
              className="d-flex align-items-center gap-2 text-decoration-none"
              onClick={() => setMenuOpen(false)}
            >
              <span className="sb-brand-badge" aria-hidden="true">
                <Hand size={20} />
              </span>
              <span className="sb-heading fw-bold fs-5 mb-0">SignBridge AI</span>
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
              {isAuthenticated || isDemoMode ? (
                <>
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
                    Conversation
                  </NavLink>
                  <NavLink
                    to="/preferences"
                    className={({ isActive }) =>
                      `btn sb-btn ${isActive ? 'btn-primary' : 'btn-light text-dark'}`
                    }
                  >
                    <SlidersHorizontal size={18} aria-hidden="true" />
                    Preferences
                  </NavLink>
                  {isAuthenticated ? (
                    <button
                      type="button"
                      className="btn btn-outline-danger sb-btn ms-1"
                      onClick={() => setLogoutModalOpen(true)}
                    >
                      <LogOut size={18} aria-hidden="true" />
                      Logout
                    </button>
                  ) : (
                    <Link to="/signup" className="btn btn-outline-primary sb-btn ms-1">
                      Create Account
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-outline-primary sb-btn"
                    onClick={handleTryDemo}
                  >
                    <Sparkles size={18} aria-hidden="true" />
                    Try Demo
                  </button>
                  <Link to="/login" className="btn btn-light sb-btn">
                    Login
                  </Link>
                  <Link to="/signup" className="btn btn-primary sb-btn">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Mobile Drawer */}
          {menuOpen && (
            <div className="d-lg-none pt-3 pb-2 border-top mt-2 d-flex flex-column gap-2">
              {isAuthenticated || isDemoMode ? (
                <>
                  {user && (
                    <div className="px-2 py-1 small text-muted fw-semibold">
                      Signed in as {user.fullName}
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
                    Conversation
                  </NavLink>
                  <NavLink
                    to="/preferences"
                    className="btn btn-light sb-btn justify-content-start"
                    onClick={() => setMenuOpen(false)}
                  >
                    <SlidersHorizontal size={18} aria-hidden="true" />
                    Preferences
                  </NavLink>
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
                    <Link
                      to="/signup"
                      className="btn btn-primary sb-btn"
                      onClick={() => setMenuOpen(false)}
                    >
                      Create Account
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-outline-primary sb-btn" onClick={handleTryDemo}>
                    <Sparkles size={18} aria-hidden="true" />
                    Try Demo Without Login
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
                    Sign Up
                  </Link>
                </>
              )}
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
