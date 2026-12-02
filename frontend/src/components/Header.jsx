import React, { useState, useRef, useEffect } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Calendar01Icon,
  ChevronDownIcon,
  Add01Icon,
  CheckIcon
} from '@hugeicons/core-free-icons';
import UserMenu from './UserMenu';

export default function Header({ 
  title = 'Dashboard', 
  subtitle = 'Monitor and replay your webhooks', 
  dateRange = '7 Days', 
  onDateRangeChange, 
  onNewWebhookClick,
  showDateFilter = true,
  darkMode = true,
  onToggleTheme,
  onOpenMobileMenu,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const ranges = ['1 Day', '7 Days', '30 Days'];

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDropdown]);

  return (
    <header className="main-header">
      <div className="header-title-group">
        {onOpenMobileMenu && (
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        )}
        <div>
          <h1 className="header-title">{title}</h1>
          <p className="header-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="header-actions">
        {/* Date Filter Dropdown matching reference image */}
        {showDateFilter && (
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button 
              className="btn-secondary" 
              onClick={() => setShowDropdown(!showDropdown)}
              title="Filter by date range"
              type="button"
            >
              <HugeiconsIcon icon={Calendar01Icon} size={15} color="#8E8E93" strokeWidth={2} />
              <span>{dateRange}</span>
              <HugeiconsIcon icon={ChevronDownIcon} size={14} color="#8E8E93" strokeWidth={2} style={{ transform: showDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
            </button>

          {showDropdown && (
            <div 
              style={{
                position: 'absolute',
                right: 0,
                top: '100%',
                marginTop: '6px',
                background: '#FFFFFF',
                border: '1px solid #E6E6E6',
                borderRadius: '8px',
                boxShadow: '0 12px 28px rgba(0, 0, 0, 0.25)',
                zIndex: 50,
                width: '155px',
                padding: '4px'
              }}
            >
              {ranges.map(range => {
                const isSelected = dateRange === range;
                return (
                  <button
                    key={range}
                    type="button"
                    className={`dropdown-item ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      onDateRangeChange?.(range);
                      setShowDropdown(false);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontWeight: isSelected ? 600 : 400,
                      color: isSelected
                        ? (darkMode ? '#C084FC' : '#4B0082')
                        : (darkMode ? '#E4E4E7' : '#111111'),
                      backgroundColor: isSelected
                        ? (darkMode ? 'rgba(192, 132, 252, 0.14)' : 'rgba(75, 0, 130, 0.08)')
                        : 'transparent',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12.5px',
                      transition: 'background 0.15s ease'
                    }}
                  >
                    <span>{range}</span>
                    {isSelected && <HugeiconsIcon icon={CheckIcon} size={14} color={darkMode ? '#C084FC' : '#4B0082'} strokeWidth={2.5} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

        {/* Theme Toggle Button */}
        {onToggleTheme && (
          <button
            type="button"
            className="btn-theme-toggle"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        )}

        {/* New Webhook ID Trigger */}
        <button 
          className="btn-primary" 
          onClick={onNewWebhookClick}
          title="Create or test a new Webhook ID"
        >
          <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={2.5} />
          <span>New Webhook ID</span>
        </button>

        {/* User Account Menu */}
        <UserMenu />
      </div>
    </header>
  );
}
