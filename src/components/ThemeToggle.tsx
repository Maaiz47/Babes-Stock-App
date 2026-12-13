'use client';

import { useCallback, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type Theme = 'light' | 'dark';

export const THEME_KEY = 'babes-stock-theme';

/**
 * Light/dark switch.
 *
 * The chosen theme lives on <html data-theme>, which is what globals.css keys
 * the light palette off. It is written there by an inline script in the
 * document head BEFORE first paint — see layout.tsx — so the page never
 * flashes dark on its way to light. This component only has to keep the
 * attribute, localStorage and its own icon in step after that.
 */
export function ThemeToggle({ className }: { className?: string }) {
  // Starts null rather than guessing: the real answer lives in the DOM, and
  // rendering a guess would make the icon flip under her on first paint.
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme');
    setTheme(current === 'light' ? 'light' : 'dark');
  }, []);

  // Follow the system setting for as long as she has not expressed a
  // preference of her own. Once she picks one, it sticks.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e: MediaQueryListEvent) => {
      try {
        if (localStorage.getItem(THEME_KEY)) return;
      } catch {
        return;
      }
      const next: Theme = e.matches ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      setTheme(next);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      // Keep the browser chrome (address bar, native controls) in step.
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', next === 'light' ? '#f4f5f8' : '#080810');
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Private browsing, blocked storage — the theme still applies for
        // this visit, it just will not be remembered.
      }
      return next;
    });
  }, []);

  // Render the frame on the server and the first client pass so the header
  // does not reflow, but no icon until the real theme is known.
  const label = theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      title={theme ? label : 'Theme'}
      aria-label={theme ? label : 'Theme'}
      className={className}
    >
      {theme === null ? (
        <span className="block h-[15px] w-[15px]" aria-hidden="true" />
      ) : theme === 'light' ? (
        <Moon size={15} />
      ) : (
        <Sun size={15} />
      )}
    </Button>
  );
}
