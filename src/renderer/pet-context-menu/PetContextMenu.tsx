import React, { useRef } from 'react';
import { Icon } from '@iconify/react';
import { APP_DISPLAY_NAME } from '../../shared/app-branding';

type MenuAction = 'explain' | 'assistant' | 'quit';

interface MenuItem {
  action: MenuAction;
  label: string;
  icon: string;
}

const MENU_ITEMS: MenuItem[] = [
  { action: 'explain', label: 'Explain Screen', icon: 'solar:magnifer-zoom-in-linear' },
  { action: 'assistant', label: 'Assistant', icon: 'solar:settings-linear' },
];

export const PetContextMenu: React.FC = () => {
  const hasDispatchedCommandRef = useRef(false);

  const handleClick = (action: MenuAction) => {
    if (hasDispatchedCommandRef.current) return;
    hasDispatchedCommandRef.current = true;
    window.ayati.petContextMenuAction(action);
  };

  return (
    <div className="menu-shell" onContextMenu={(event) => event.preventDefault()}>
      <div className="menu-card">
        {MENU_ITEMS.map((item) => (
          <button
            key={item.action}
            type="button"
            className="menu-item"
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => handleClick(item.action)}
          >
            <Icon icon={item.icon} width="16" height="16" />
            <span>{item.label}</span>
          </button>
        ))}
        <div className="menu-divider" />
        <button
          type="button"
          className="menu-item menu-item-quit"
          tabIndex={-1}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => handleClick('quit')}
        >
          <Icon icon="solar:power-linear" width="16" height="16" />
          <span>Quit {APP_DISPLAY_NAME}</span>
        </button>
      </div>
    </div>
  );
};
