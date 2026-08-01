/**
 * Right-click context menu for the pet.
 *
 * Shows quick options: toggle walking, settings, quit.
 * This is a custom HTML/CSS menu drawn inside the pet window.
 * Left-click still opens the chat.
 */

import { useState, useEffect, useRef, useCallback } from 'react';

export interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  type?: 'item' | 'separator' | 'toggle';
  checked?: boolean;
  disabled?: boolean;
}

interface ContextMenuProps {
  items: MenuItem[];
  x: number;
  y: number;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export default function ContextMenu({ items, x, y, onSelect, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on click outside or escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    // Delay to avoid the same right-click that opened the menu from closing it
    const timer = setTimeout(() => {
      document.addEventListener('click', handleClickOutside);
      document.addEventListener('contextmenu', handleClickOutside);
    }, 0);

    document.addEventListener('keydown', handleEscape);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('contextmenu', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  return (
    <>
      {/* Invisible backdrop to catch outside clicks */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 99998,
        }}
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      <div
        ref={menuRef}
        style={{
          ...menuStyle,
          left: `${x}px`,
          top: `${y}px`,
        }}
      >
        {items.map((item, i) => {
          if (item.type === 'separator') {
            return <div key={`sep-${i}`} style={separatorStyle} />;
          }
          return (
            <button
              key={item.id}
              style={{
                ...itemStyle,
                ...(item.disabled ? disabledStyle : {}),
              }}
              disabled={item.disabled}
              onClick={() => {
                if (!item.disabled) {
                  onSelect(item.id);
                  onClose();
                }
              }}
            >
              {item.icon && <span style={{ width: '18px', textAlign: 'center' }}>{item.icon}</span>}
              <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>
              {item.type === 'toggle' && (
                <span style={{ color: item.checked ? '#34d399' : '#475569' }}>
                  {item.checked ? '●' : '○'}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

// ── Styles ────────────────────────────────────────────────────────

const menuStyle: React.CSSProperties = {
  position: 'fixed',
  zIndex: 99999,
  minWidth: '180px',
  background: 'rgba(15, 23, 42, 0.97)',
  backdropFilter: 'blur(12px)',
  borderRadius: '10px',
  border: '1px solid rgba(255,255,255,0.1)',
  boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
  padding: '6px',
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  userSelect: 'none',
  animation: 'menu-appear 0.12s ease-out',
};

const itemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '7px 12px',
  background: 'none',
  border: 'none',
  borderRadius: '6px',
  color: '#e2e8f0',
  fontSize: '13px',
  cursor: 'pointer',
  fontFamily: 'inherit',
  width: '100%',
};

const disabledStyle: React.CSSProperties = {
  opacity: 0.4,
  cursor: 'default',
};

const separatorStyle: React.CSSProperties = {
  height: '1px',
  background: 'rgba(255,255,255,0.08)',
  margin: '4px 8px',
};
