import React from 'react';
import {
  ArrowUpRight,
  Gamepad2,
  HardDriveDownload,
  Instagram,
  ShieldAlert,
  Sparkles,
  Youtube,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { LanguageCode, ServerPresetId, SpecializedProfile } from '../types/vpn';

interface SpecializedViewProps {
  lang: LanguageCode;
  profiles: SpecializedProfile[];
  onUpdateProfile: (profile: SpecializedProfile) => void;
  onLaunchPreset: (preset: ServerPresetId) => void;
}

const ICONS: Record<ServerPresetId, React.ComponentType<{ className?: string }>> = {
  gaming: Gamepad2,
  instagram: Instagram,
  youtube: Youtube,
  ai_trade: Sparkles,
  anti_censor: ShieldAlert,
  download: HardDriveDownload,
};

export const SpecializedView: React.FC<SpecializedViewProps> = ({
  lang,
  profiles,
  onUpdateProfile,
  onLaunchPreset,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {t(lang, 'spec_title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
          {t(lang, 'spec_subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {profiles.map((profile) => {
          const Icon = ICONS[profile.id];
          return (
            <div
              key={profile.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115] p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 text-yellow-600 dark:text-yellow-400 shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {t(lang, profile.titleKey)}
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {t(lang, profile.subtitleKey)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onLaunchPreset(profile.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-medium text-zinc-950 font-semibold hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{lang === 'fa' ? 'ساخت اکانت' : 'Create'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-1">Primary DNS</label>
                  <input
                    type="text"
                    value={profile.dnsPrimary}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, dnsPrimary: e.target.value })
                    }
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-1">Fallback DNS</label>
                  <input
                    type="text"
                    value={profile.dnsFallback}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, dnsFallback: e.target.value })
                    }
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-1">MTU</label>
                  <input
                    type="number"
                    value={profile.mtu}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, mtu: Number(e.target.value) || 1420 })
                    }
                    dir="ltr"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {(
                  [
                    ['adBlock', 'AdBlock DNS'],
                    ['warpExit', 'WARP Clean Exit'],
                    ['udpRelay', 'UDP Relay'],
                    ['fragmentBypass', 'TLS Fragment'],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={profile[field]}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, [field]: e.target.checked })
                      }
                      className="h-3.5 w-3.5 rounded border-zinc-300 accent-yellow-400"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span>{profile.targetApps.join(' · ')}</span>
                <span className="font-mono-tabular text-yellow-600 dark:text-yellow-400">
                  {profile.pingTargetMs}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
