import React from 'react';
import { Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Home01Icon,
  SourceCodeIcon,
  ReloadIcon,
  Settings01Icon,
  File01Icon,
  GithubIcon,
} from '@hugeicons/core-free-icons';
import hookpalLogo from '../assets/hookpal-logo.png';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({
  activeNav = 'Dashboard',
  setActiveNav,
  mobileOpen = false,
  onCloseMobile,
}) {
  const { user } = useAuth();

  const navItems = [
    { name: 'Dashboard', icon: Home01Icon },
    { name: 'Webhooks', icon: SourceCodeIcon },
    { name: 'Replays', icon: ReloadIcon },
    { name: 'API Key', icon: Settings01Icon },
  ];

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const displayName = user?.name || 'Guest User';
  const displayEmail = user?.email || 'Sign in to sync';

  return (
    <>
      {mobileOpen && (
        <div
          className="mobile-sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-top">
          {/* Brand Header with Transparent Logo */}
          <div className="brand-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img src={hookpalLogo} alt="" className="brand-logo-icon" />
              <span className="brand-logo-text">HookPal</span>
            </div>
            {onCloseMobile && (
              <button
                type="button"
                className="mobile-sidebar-close"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
              >
                ✕
              </button>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="sidebar-nav">
            {navItems.map((item) => {
              const isActive = activeNav === item.name;
              return (
                <button
                  key={item.name}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setActiveNav && setActiveNav(item.name);
                    onCloseMobile?.();
                  }}
                >
                  <HugeiconsIcon icon={item.icon} size={18} strokeWidth={2} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

      {/* Sidebar Footer */}
      <div className="sidebar-bottom">
        {/* Need Help Card */}
        <div className="help-card">
          <div className="help-title">Need help?</div>
          <div className="help-links">
            <Link
              to="/docs"
              className="help-link"
            >
              <HugeiconsIcon icon={File01Icon} size={15} strokeWidth={2} />
              <span>Documentation</span>
            </Link>
            <a
              href="https://github.com/Sa7yaC/Webhook-Replay-Engine"
              target="_blank"
              rel="noopener noreferrer"
              className="help-link"
            >
              <HugeiconsIcon icon={GithubIcon} size={15} strokeWidth={2} />
              <span>GitHub</span>
            </a>
          </div>
        </div>

        {/* User Profile */}
        <div className="user-profile">
          <div className="user-info-wrapper">
            <div className="user-avatar">{getInitials(displayName)}</div>
            <div className="user-details">
              <span className="user-name">{displayName}</span>
              <span className="user-email">{displayEmail}</span>
            </div>
          </div>
        </div>
      </div>
      </aside>
    </>
  );
}
