import React, { useEffect, useRef, useState } from 'react';
import { Gavel, Heart, Home, Plus, User } from 'lucide-react';
import { ScreenId } from '../types';

export type NavTabId = 'home' | 'favorites' | 'publish' | 'bids' | 'profile';

interface BottomNavProps {
  activeScreen: ScreenId;
  onSelectTab: (tab: NavTabId) => void;
}

const NON_KEYBOARD_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'file',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'hidden',
]);

function isTextEditableElement(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type?.toLowerCase() || 'text';
    return !NON_KEYBOARD_INPUT_TYPES.has(type);
  }
  return false;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeScreen,
  onSelectTab,
}) => {
  const [isTyping, setIsTyping] = useState(false);
  const blurTimerRef = useRef<number | null>(null);
  const lastViewportHeightRef = useRef<number>(
    typeof window !== 'undefined'
      ? window.visualViewport?.height ?? window.innerHeight
      : 0
  );

  useEffect(() => {
    const handleFocusIn = (event: FocusEvent) => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
      if (isTextEditableElement(event.target as Element | null)) {
        setIsTyping(true);
      }
    };

    const handleFocusOut = () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      blurTimerRef.current = window.setTimeout(() => {
        setIsTyping(isTextEditableElement(document.activeElement));
        blurTimerRef.current = null;
      }, 120);
    };

    const handleViewportResize = () => {
      const currentHeight =
        window.visualViewport?.height ?? window.innerHeight;
      const prevHeight = lastViewportHeightRef.current;
      lastViewportHeightRef.current = currentHeight;

      // Si el teclado se cierra (la altura visible vuelve a crecer > 120px),
      // devolvemos los 5 botones inmediatamente aunque Android mantenga el foco en el campo.
      if (prevHeight > 0 && currentHeight - prevHeight > 120) {
        setIsTyping(false);
      }
    };

    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', handleFocusOut, true);
    window.visualViewport?.addEventListener('resize', handleViewportResize);

    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('focusout', handleFocusOut, true);
      window.visualViewport?.removeEventListener(
        'resize',
        handleViewportResize
      );
    };
  }, []);

  if (isTyping) {
    return null;
  }

  const isTabActive = (tab: NavTabId) => {
    if (tab === 'home') {
      return activeScreen === 'home';
    }
    if (tab === 'favorites') {
      return activeScreen === 'favorites' || activeScreen === 'discover-match';
    }
    if (tab === 'publish') {
      return (
        activeScreen === 'publish' ||
        activeScreen === 'publish-category' ||
        activeScreen === 'publish-intro' ||
        activeScreen === 'publish-wizard' ||
        activeScreen === 'publish-submitted'
      );
    }
    return activeScreen === tab;
  };

  const sideTabs: {
    id: Exclude<NavTabId, 'publish'>;
    label: string;
    icon: React.FC<{ className?: string; strokeWidth?: number }>;
  }[] = [
    { id: 'home', label: 'Inicio', icon: Home },
    { id: 'favorites', label: 'Favoritos', icon: Heart },
    { id: 'bids', label: 'Mis pujas', icon: Gavel },
    { id: 'profile', label: 'Perfil', icon: User },
  ];

  const renderSideTab = (tab: (typeof sideTabs)[number]) => {
    const Icon = tab.icon;
    const active = isTabActive(tab.id);
    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => onSelectTab(tab.id)}
        aria-current={active ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center h-[44px] mx-0.5 rounded-full transition-colors duration-150 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
          active
            ? 'bg-[#00B5C2]/[0.12] text-[#009AA6]'
            : 'text-[#3F4852] hover:text-[#111315] hover:bg-black/[0.035]'
        }`}
      >
        <Icon
          className={`w-[18px] h-[18px] transition-colors ${
            active
              ? tab.id === 'home' || tab.id === 'favorites'
                ? 'text-[#00B5C2] fill-[#00B5C2]/20'
                : 'text-[#00B5C2]'
              : 'text-[#3F4852]'
          }`}
          strokeWidth={active ? 2.4 : 2}
        />
        <span
          className={`text-[10px] mt-0.5 leading-none tracking-[-0.01em] whitespace-nowrap ${
            active
              ? 'font-extrabold text-[#009AA6]'
              : 'font-semibold text-[#3F4852]'
          }`}
        >
          {tab.label}
        </span>
      </button>
    );
  };

  const publishActive = isTabActive('publish');

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 pointer-events-none px-3.5 sm:px-4 pb-[max(0.75rem,calc(env(safe-area-inset-bottom)+0.45rem))]"
    >
      <div className="nav-glass-capsule pointer-events-auto mx-auto w-full max-w-[450px] h-[54px] sm:h-[56px] px-1.5 sm:px-2 rounded-full grid grid-cols-5 items-center">
        {/* 1. Inicio */}
        {renderSideTab(sideTabs[0])}

        {/* 2. Favoritos */}
        {renderSideTab(sideTabs[1])}

        {/* 3. Subastar (+) botón central circular en turquesa corporativo */}
        <button
          type="button"
          onClick={() => onSelectTab('publish')}
          aria-current={publishActive ? 'page' : undefined}
          className="relative flex flex-col items-center justify-end h-full pb-1 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] rounded-full"
        >
          <span
            className={`-mt-1.5 w-[38px] h-[38px] sm:w-[40px] sm:h-[40px] rounded-full flex items-center justify-center text-white ring-2 transition-all duration-150 group-active:scale-95 ${
              publishActive
                ? 'bg-[#009AA6] ring-[#D7F5F7] shadow-[0_4px_14px_rgba(0,154,166,0.40)]'
                : 'bg-[#00B5C2] group-hover:bg-[#00A5B1] ring-white/90 shadow-[0_4px_12px_rgba(0,181,194,0.34)]'
            }`}
          >
            <Plus className="w-[20px] h-[20px]" strokeWidth={2.9} />
          </span>
          <span
            className={`text-[10px] mt-0.5 leading-none tracking-[-0.01em] whitespace-nowrap ${
              publishActive
                ? 'font-extrabold text-[#009AA6]'
                : 'font-bold text-[#3F4852] group-hover:text-[#111315]'
            }`}
          >
            Subastar
          </span>
        </button>

        {/* 4. Mis pujas */}
        {renderSideTab(sideTabs[2])}

        {/* 5. Perfil */}
        {renderSideTab(sideTabs[3])}
      </div>
    </nav>
  );
};

