import { Moon, Sun, Sunset, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '../components/Modal';
import type { LibraryState, ReaderSettings, ThemeMode } from '../types/library';
import { computeLibraryStats, formatByteSize } from '../utils/arabicSearch';

interface SettingsScreenProps {
  state: LibraryState;
  cachedOfflineBytes?: number | null;
  onUpdateSettings: (partial: Partial<ReaderSettings>) => void;
  onClearLocalData: () => void;
}

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  desc: string;
  swatch: string;
  icon: typeof Sun;
}> = [
  { id: 'day', label: 'Day Paper', desc: 'Warm cream & emerald ink', swatch: '#F8F5EE', icon: Sun },
  { id: 'sepia', label: 'Warm Sepia', desc: 'Aged parchment comfort', swatch: '#F2E8D5', icon: Sunset },
  { id: 'night', label: 'Night Mode', desc: 'Deep slate, easy on eyes', swatch: '#121514', icon: Moon },
];

export function SettingsScreen({
  state,
  cachedOfflineBytes,
  onUpdateSettings,
  onClearLocalData,
}: SettingsScreenProps) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const stats = computeLibraryStats(state);
  const offlineLabel =
    typeof cachedOfflineBytes === 'number'
      ? cachedOfflineBytes === 0
        ? '0 KB'
        : formatByteSize(cachedOfflineBytes)
      : stats.offlineLabel;
  const { settings } = state;

  return (
    <div className="space-y-7 max-w-3xl">
      <header className="space-y-1">
        <h1 className="font-reading-en text-3xl font-semibold text-[var(--heading-color)]">
          Reading Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Personalize typography across Arabic, Urdu Nastaliq, and English scripts.
        </p>
      </header>

      {/* Theme Selector */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-reading-en text-xl font-semibold">Reading Theme</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {THEME_OPTIONS.map(({ id, label, desc, swatch, icon: Icon }) => {
            const active = settings.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onUpdateSettings({ theme: id })}
                aria-pressed={active}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-2 ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]/50'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-7 h-7 rounded-full border border-black/15"
                    style={{ backgroundColor: swatch }}
                    aria-hidden="true"
                  />
                  <Icon className="w-4 h-4 text-[var(--text-secondary)]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="text-xs text-[var(--text-muted)]">{desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Font Sliders + Live Trilingual Preview */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-6">
        <h2 className="font-reading-en text-xl font-semibold">Typography & Live Preview</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="default-font-size" className="font-medium">
                Default Font Size
              </label>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">{settings.fontSizePx} px</span>
            </div>
            <input
              id="default-font-size"
              type="range"
              min={15}
              max={28}
              step={1}
              value={settings.fontSizePx}
              onChange={(e) => onUpdateSettings({ fontSizePx: Number(e.target.value) })}
              className="w-full accent-[var(--accent-primary)] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="urdu-line-spacing" className="font-medium">
                Urdu Nastaliq Line Spacing
              </label>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {settings.urduLineHeight.toFixed(2)}×
              </span>
            </div>
            <input
              id="urdu-line-spacing"
              type="range"
              min={1.9}
              max={3.0}
              step={0.05}
              value={settings.urduLineHeight}
              onChange={(e) => onUpdateSettings({ urduLineHeight: Number(e.target.value) })}
              className="w-full accent-[var(--accent-primary)] cursor-pointer"
            />
          </div>
        </div>

        {/* Trilingual Unicode preview box */}
        <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-5 space-y-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Live Trilingual Unicode Preview</p>

          <p
            dir="rtl"
            className="font-reading-ar text-[var(--text-primary)] leading-[2.05]"
            style={{ fontSize: `${settings.fontSizePx + 5}px` }}
          >
            إِنَّ مَعَ الْعُسْرِ يُسْرًا — الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ
          </p>

          <p
            dir="rtl"
            className="font-reading-ur text-[var(--text-primary)]"
            style={{
              fontSize: `${settings.fontSizePx + 2}px`,
              lineHeight: settings.urduLineHeight,
            }}
          >
            ہر بامقصد مطالعہ دل کو سکون اور فکر کو وسعت بخشتا ہے۔ خالص یونیکوڈ عبارت کی بدولت ہر لفظ صاف اور روشن دکھائی دیتا ہے۔
          </p>

          <p
            dir="ltr"
            className="font-reading-en text-[var(--text-primary)] leading-relaxed"
            style={{ fontSize: `${settings.fontSizePx}px` }}
          >
            Pure Unicode typography renders crisp English serif prose alongside Arabic verses and flowing Urdu Nastaliq without scanned pages or visual clutter.
          </p>
        </div>
      </section>

      {/* Offline Storage & Danger Zone */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-reading-en text-xl font-semibold">Offline Storage</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {stats.books} books · {stats.volumes} volumes · {offlineLabel} cached for offline reading
            </p>
          </div>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="min-h-[44px] px-4 rounded-xl border border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger-soft)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Clear Local Data
          </button>
        </div>
      </section>

      {/* Confirmation Modal */}
      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear Local Data?"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            This clears your bookmarks, highlights, study notes, reading progress, offline selections, and reading preferences from this device. The library catalogue remains available, and your personal reading workspace will be empty.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClearLocalData();
                setConfirmClearOpen(false);
              }}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: 'var(--danger)' }}
            >
              Yes, Clear Data
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
