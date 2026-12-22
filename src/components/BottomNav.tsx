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
    if (tab === 'publish') {
      return (
        activeScreen === 'publish' ||
        activeScreen === 'publish-category' ||
        activeScreen === 'publish-wizard' ||
        activeScreen === 'publish-submitted'
      );
    }
    return activeScreen === tab;
  };

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-black/[0.08] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] pb-safe"
    >
      <div className="max-w-2xl mx-auto grid grid-cols-5 items-end h-[64px] px-1">
        {/* 1. Inicio */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-current={isTabActive('home') ? 'page' : undefined}
          className="relative flex flex-col items-center justify-end h-full pb-1.5 pt-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5C2]"
        >
          <Home
            className={`w-[23px] h-[23px] transition-colors ${
              isTabActive('home')
                ? 'text-[#00B5C2] fill-[#00B5C2]'
                : 'text-[#4B5560]'
            }`}
            strokeWidth={2.1}
          />
          <span
            className={`text-[10.5px] mt-0.5 leading-tight whitespace-nowrap ${
              isTabActive('home')
                ? 'font-extrabold text-[#00A8B5]'
                : 'font-semibold text-[#4B5560]'
            }`}
          >
            Inicio
          </span>
          {isTabActive('home') && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 w-12 h-[3px] rounded-full bg-[#00B5C2]"
            />
          )}
        </button>

        {/* 2. Favoritos */}
        <button
          type="button"
          onClick={() => onSelectTab('favorites')}
          aria-current={isTabActive('favorites') ? 'page' : undefined}
          className="relative flex flex-col items-center justify-end h-full pb-1.5 pt-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5C2]"
        >
          <Heart
            className={`w-[23px] h-[23px] transition-colors ${
              isTabActive('favorites')
                ? 'text-[#00B5C2] fill-[#00B5C2]'
                : 'text-[#4B5560]'
            }`}
            strokeWidth={2.1}
          />
          <span
            className={`text-[10.5px] mt-0.5 leading-tight whitespace-nowrap ${
              isTabActive('favorites')
                ? 'font-extrabold text-[#00A8B5]'
                : 'font-semibold text-[#4B5560]'
            }`}
          >
            Favoritos
          </span>
          {isTabActive('favorites') && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 w-12 h-[3px] rounded-full bg-[#00B5C2]"
            />
          )}
        </button>

        {/* 3. Publicar (+) destacado */}
        <button
          type="button"
          onClick={() => onSelectTab('publish')}
          aria-current={isTabActive('publish') ? 'page' : undefined}
          className="relative flex flex-col items-center justify-end h-full pb-1.5 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5C2]"
        >
          <span
            className={`w-[42px] h-[42px] -mt-3 rounded-full bg-[#00B5C2] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(0,181,194,0.38)] group-active:scale-95 transition-transform ${
              isTabActive('publish') ? 'ring-2 ring-offset-2 ring-[#00B5C2]' : ''
            }`}
          >
            <Plus className="w-[24px] h-[24px]" strokeWidth={3} />
          </span>
          <span
            className={`text-[10.5px] mt-0.5 leading-tight whitespace-nowrap ${
              isTabActive('publish')
                ? 'font-extrabold text-[#00A8B5]'
                : 'font-semibold text-[#4B5560]'
            }`}
          >
            Subastar
          </span>
          {isTabActive('publish') && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 w-12 h-[3px] rounded-full bg-[#00B5C2]"
            />
          )}
        </button>

        {/* 4. Mis pujas */}
        <button
          type="button"
          onClick={() => onSelectTab('bids')}
          aria-current={isTabActive('bids') ? 'page' : undefined}
          className="relative flex flex-col items-center justify-end h-full pb-1.5 pt-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5C2]"
        >
          <Gavel
            className={`w-[23px] h-[23px] transition-colors ${
              isTabActive('bids') ? 'text-[#00B5C2]' : 'text-[#4B5560]'
            }`}
            strokeWidth={2.1}
          />
          <span
            className={`text-[10.5px] mt-0.5 leading-tight whitespace-nowrap ${
              isTabActive('bids')
                ? 'font-extrabold text-[#00A8B5]'
                : 'font-semibold text-[#4B5560]'
            }`}
          >
            Mis pujas
          </span>
          {isTabActive('bids') && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 w-12 h-[3px] rounded-full bg-[#00B5C2]"
            />
          )}
        </button>

        {/* 5. Perfil */}
        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          aria-current={isTabActive('profile') ? 'page' : undefined}
          className="relative flex flex-col items-center justify-end h-full pb-1.5 pt-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5C2]"
        >
          <User
            className={`w-[23px] h-[23px] transition-colors ${
              isTabActive('profile') ? 'text-[#00B5C2]' : 'text-[#4B5560]'
            }`}
            strokeWidth={2.1}
          />
          <span
            className={`text-[10.5px] mt-0.5 leading-tight whitespace-nowrap ${
              isTabActive('profile')
                ? 'font-extrabold text-[#00A8B5]'
                : 'font-semibold text-[#4B5560]'
            }`}
          >
            Perfil
          </span>
          {isTabActive('profile') && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 w-12 h-[3px] rounded-full bg-[#00B5C2]"
            />
          )}
        </button>
      </div>
    </nav>
  );
};
