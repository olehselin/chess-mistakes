import {
  Cloud,
  CloudOff,
  Download,
  HardDrive,
  LoaderCircle,
  LogOut,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import type { AuthState, AuthUser } from '../hooks/useAuth';
import type { SyncStatus } from '../hooks/useUserData';
import { missingFirebaseEnv } from '../lib/firebase';
import { cx } from '../lib/utils';

interface Props {
  auth: AuthState;
  signingIn: boolean;
  syncStatus: SyncStatus;
  canLoadDemo: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onLoadDemo: () => void;
  onClear: () => void;
}

function HeaderButton({
  onClick,
  icon,
  label,
  title,
  danger,
  disabled,
}: {
  onClick: () => void;
  icon: ReactNode;
  label: string;
  title?: string;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? label}
      disabled={disabled}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        danger
          ? 'text-zinc-500 enabled:hover:bg-rose-500/10 enabled:hover:text-rose-400'
          : 'text-zinc-400 enabled:hover:bg-zinc-800 enabled:hover:text-zinc-100',
      )}
    >
      {icon}
      <span className="hidden xl:inline">{label}</span>
    </button>
  );
}

const STATUS_VIEW: Record<SyncStatus, { icon: ReactNode; label: string; className: string; title: string }> = {
  local: {
    icon: <HardDrive className="size-3.5" />,
    label: 'Локально',
    className: 'border-zinc-700 text-zinc-400',
    title: 'Дані зберігаються лише в цьому браузері',
  },
  connecting: {
    icon: <LoaderCircle className="size-3.5 animate-spin" />,
    label: 'Підключення…',
    className: 'border-zinc-700 text-zinc-400',
    title: 'Завантажуємо дані з хмари',
  },
  saving: {
    icon: <LoaderCircle className="size-3.5 animate-spin" />,
    label: 'Зберігаю...',
    className: 'border-amber-500/30 text-amber-300',
    title: 'Зміни надсилаються у Firestore',
  },
  synced: {
    icon: <Cloud className="size-3.5" />,
    label: 'У хмарі',
    className: 'border-emerald-500/30 text-emerald-400',
    title: 'Усі зміни синхронізовано',
  },
  error: {
    icon: <CloudOff className="size-3.5" />,
    label: 'Помилка',
    className: 'border-rose-500/30 text-rose-400',
    title: 'Проблема синхронізації з Firestore',
  },
};

function SyncBadge({ status, title }: { status: SyncStatus; title?: string }) {
  const v = STATUS_VIEW[status];
  return (
    <span
      title={title ?? v.title}
      className={cx('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs', v.className)}
    >
      {v.icon}
      <span className="hidden sm:inline">{v.label}</span>
    </span>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function Avatar({ user }: { user: AuthUser }) {
  const name = user.displayName ?? user.email ?? 'Користувач';
  return user.photoURL ? (
    <img src={user.photoURL} alt={name} referrerPolicy="no-referrer" className="size-7 rounded-full ring-1 ring-zinc-700" />
  ) : (
    <span className="grid size-7 place-items-center rounded-full bg-emerald-500/20 text-xs font-semibold text-emerald-300">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function AccountArea({ auth, signingIn, syncStatus, onSignIn, onSignOut }: Pick<Props, 'auth' | 'signingIn' | 'syncStatus' | 'onSignIn' | 'onSignOut'>) {
  switch (auth.status) {
    case 'loading':
      return <LoaderCircle className="size-4 animate-spin text-zinc-500" />;
    case 'disabled':
    case 'signedOut': {
      const notConfigured = auth.status === 'disabled';
      return (
        <div className="flex items-center gap-2">
          <SyncBadge
            status="local"
            title={
              notConfigured
                ? `Firebase не налаштовано (${missingFirebaseEnv.join(', ')}). Працюємо локально.`
                : undefined
            }
          />
          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            title={
              notConfigured
                ? 'Щоб увімкнути вхід через Google, заповни .env.local за зразком .env.example'
                : 'Увійти через Google для синхронізації між пристроями'
            }
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-800 disabled:opacity-60"
          >
            {signingIn ? <LoaderCircle className="size-4 animate-spin" /> : <GoogleIcon />}
            <span className="hidden sm:inline">Увійти через Google</span>
            <span className="sm:hidden">Увійти</span>
          </button>
        </div>
      );
    }
    case 'signedIn':
      return (
        <div className="flex items-center gap-2">
          <SyncBadge status={syncStatus} />
          <div className="flex items-center gap-2" title={auth.user.email ?? undefined}>
            <Avatar user={auth.user} />
            <span className="hidden max-w-32 truncate text-sm text-zinc-300 lg:inline">
              {auth.user.displayName ?? auth.user.email}
            </span>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Вийти"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            <LogOut className="size-4" />
            <span className="hidden md:inline">Вийти</span>
          </button>
        </div>
      );
  }
}

export function Header(props: Props) {
  const { canLoadDemo, onExport, onImport, onLoadDemo, onClear } = props;
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-500/15 text-lg text-emerald-400">♞</div>
          <div className="hidden leading-tight min-[420px]:block">
            <h1 className="font-semibold tracking-tight">ChessMistakes</h1>
            <p className="hidden text-xs text-zinc-500 md:block">Розбір партій і причини помилок</p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <nav className="flex items-center">
            <HeaderButton
              onClick={onLoadDemo}
              icon={<Sparkles className="size-4" />}
              label="Приклад"
              title={canLoadDemo ? 'Завантажити приклад' : 'Демо доступне лише в локальному режимі (без входу)'}
              disabled={!canLoadDemo}
            />
            <HeaderButton onClick={onExport} icon={<Download className="size-4" />} label="Експорт" title="Експорт JSON" />
            <HeaderButton onClick={() => fileRef.current?.click()} icon={<Upload className="size-4" />} label="Імпорт" title="Імпорт JSON" />
            <HeaderButton onClick={onClear} icon={<Trash2 className="size-4" />} label="Очистити" danger />
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                e.target.value = '';
              }}
            />
          </nav>
          <span className="h-6 w-px bg-zinc-800" />
          <AccountArea {...props} />
        </div>
      </div>
    </header>
  );
}
