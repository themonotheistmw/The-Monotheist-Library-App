import { BookOpen, Bookmark, Home, Moon, Search, Settings, Sun, Sunset } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandMark } from './BrandMark';
import type { AppScreen, ThemeMode } from '../types/library';

interface NavShellProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  theme: ThemeMode;
  onCycleTheme: () => void;
  savedCount: number;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: AppScreen; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function NavShell({
  activeScreen,
  onNavigate,
  theme,
  onCycleTheme,
  savedCount,
  children,
}: NavShellProps) {
  const ThemeIcon = theme === 'day' ? Sun : theme === 'sepia' ? Sunset : Moon;
  const themeLabel = theme === 'day' ? 'Day Paper' : theme === 'sepia' ? 'Warm Sepia' : 'Night Mode';

  const isNavActive = (id: AppScreen) => {
    if (activeScreen === id) return true;
    if (id === 'library' && activeScreen === 'book-details') return true;
    return false;
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-clip">
      {/* Desktop serene left rail — always pinned cleanly in viewport */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-7 justify-between z-20"
        aria-label="Primary navigation"
      >
        <div>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex flex-col items-center text-center gap-2.5 w-full mb-9 rounded-xl p-1 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <BrandMark size="md" />
            <span className="font-reading-en text-[17px] font-semibold leading-snug tracking-tight text-[var(--heading-color)] whitespace-nowrap">
              The Monotheist Library
            </span>
          </button>

          <nav className="space-y-1.5" aria-label="Reader sections">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = isNavActive(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.8} />
                    <span>{label}</span>
                  </span>
                  {id === 'saved' && savedCount > 0 && (
                    <span className="text-xs tabular-nums text-[var(--text-muted)]">{savedCount}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={onCycleTheme}
            className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label={`Switch theme. Current: ${themeLabel}`}
          >
            <span className="flex items-center gap-2.5">
              <ThemeIcon className="w-4 h-4 shrink-0" />
              <span>{themeLabel}</span>
            </span>
            <span className="text-xs text-[var(--text-muted)]">Switch</span>
          </button>
          <p className="text-[11px] text-[var(--text-muted)] px-3.5 mt-4 leading-relaxed">
            100% pure Unicode text. Calm, ad-free, offline-ready reading.
          </p>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile compact top app bar (56px) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 flex items-center justify-between px-4 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-hairline)]">
          {activeScreen === 'home' ? (
            <span className="w-11 shrink-0" aria-hidden="true" />
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2 min-w-0 cursor-pointer"
            >
              <BrandMark size="sm" />
              <span className="font-reading-en text-[16px] font-semibold tracking-tight whitespace-nowrap text-[var(--heading-color)]">
                The Monotheist Library
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onCycleTheme}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0 ml-auto"
            aria-label={`Switch theme. Current: ${themeLabel}`}
            title={`Theme: ${themeLabel}`}
          >
            <ThemeIcon className="w-[19px] h-[19px]" />
          </button>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-9 pb-24 lg:pb-12">
          {children}
        </main>

        {/* Mobile 5-tab bottom navigation bar (64px) — total sticky = 120px (<15% of 844px) */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] grid grid-cols-5 items-center"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = isNavActive(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
                  active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
