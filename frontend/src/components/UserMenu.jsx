import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Logout01Icon,
  UserIcon,
  ChevronDownIcon,
  CheckmarkCircle02Icon
} from '@hugeicons/core-free-icons';

export default function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
      setOpen(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const displayName = user?.name || 'User';
  const displayEmail = user?.email || '';

  return (
    <div style={{ position: 'relative' }} ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="user-menu-trigger"
        title="Account Menu"
      >
        {/* Avatar Circle */}
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '8px',
            backgroundColor: '#4B0082',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 600,
            fontSize: '12px',
            letterSpacing: '0.02em',
          }}
        >
          {getInitials(displayName)}
        </div>

        <span
          style={{
            fontSize: '13px',
            fontWeight: 500,
            maxWidth: '120px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {displayName}
        </span>

        <HugeiconsIcon
          icon={ChevronDownIcon}
          size={14}
          color="#8E8E93"
          style={{
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s ease',
          }}
        />
      </button>

      {/* Dropdown Card */}
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '240px',
            backgroundColor: '#1E1E1E',
            border: '1px solid #2F2F2F',
            borderRadius: '16px',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.45)',
            padding: '12px',
            zIndex: 100,
            animation: 'fadeIn 0.15s ease',
          }}
        >
          <style>{`
            @keyframes fadeIn {
              from { opacity: 0; transform: translateY(-4px); }
              to { opacity: 1; transform: translateY(0); }
            }
          `}</style>

          {/* User Info Header */}
          <div
            style={{
              padding: '8px 10px 12px',
              borderBottom: '1px solid #2A2A2A',
              marginBottom: '8px',
            }}
          >
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#FFFFFF' }}>
              {displayName}
            </div>
            <div
              style={{
                fontSize: '12px',
                color: '#8E8E93',
                marginTop: '2px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {displayEmail}
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                color: '#19A463',
                backgroundColor: 'rgba(25, 164, 99, 0.12)',
                padding: '2px 7px',
                borderRadius: '6px',
                marginTop: '8px',
              }}
            >
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={11} color="#19A463" />
              <span>Active Session</span>
            </div>
          </div>

          {/* Menu Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '8px 10px',
                backgroundColor: 'transparent',
                border: 'none',
                borderRadius: '10px',
                color: '#E53935',
                fontSize: '13px',
                fontWeight: 500,
                cursor: loggingOut ? 'not-allowed' : 'pointer',
                textAlign: 'left',
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!loggingOut) e.currentTarget.style.backgroundColor = 'rgba(229, 57, 53, 0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <HugeiconsIcon icon={Logout01Icon} size={15} color="#E53935" />
              <span>{loggingOut ? 'Signing out...' : 'Log out'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
