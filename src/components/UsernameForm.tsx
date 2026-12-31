import { CircleCheck, Inbox, LoaderCircle, Search, TriangleAlert, UserX, WifiOff } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { SyncState } from '../hooks/useGameSync';
import { cx, pluralUk } from '../lib/utils';

interface Props {
  initialUsername: string;
  state: SyncState;
  onSubmit: (username: string) => void;
}

function StatusLine({ state }: { state: SyncState }) {
  let icon: ReactNode = null;
  let text: ReactNode = null;
  let tone = 'text-zinc-600 dark:text-zinc-400';

  switch (state.status) {
    case 'idle':
      return null;
    case 'loading':
      icon = <LoaderCircle className="size-4 animate-spin" />;
      text = (
        <>
          Завантажуємо партії <b className="font-medium text-zinc-900 dark:text-zinc-200">{state.username}</b>…
        </>
      );
      break;
    case 'success':
      if (state.total === 0) {
        icon = <Inbox className="size-4" />;
        text = 'За останні місяці немає партій Rapid / Blitz / Bullet.';
        tone = 'text-amber-600 dark:text-amber-300';
      } else {
        icon = <CircleCheck className="size-4" />;
        text = `Завантажено ${state.total} ${pluralUk(state.total, ['партію', 'партії', 'партій'])} · нових: ${state.added}`;
        tone = 'text-emerald-600 dark:text-emerald-400';
      }
      break;
    case 'error':
      tone = 'text-rose-600 dark:text-rose-400';
      switch (state.kind) {
        case 'invalid':
          icon = <TriangleAlert className="size-4" />;
          text = 'Username може містити лише латинські літери, цифри, «_» та «-».';
          break;
        case 'not_found':
          icon = <UserX className="size-4" />;
          text = <>Гравця «{state.username}» не знайдено на Chess.com. Перевір написання.</>;
          break;
        case 'network':
          icon = <WifiOff className="size-4" />;
          text = 'Не вдалося з’єднатися з Chess.com. Перевір інтернет і спробуй ще раз.';
          break;
        case 'rate_limit':
          icon = <TriangleAlert className="size-4" />;
          text = 'Chess.com тимчасово обмежив запити. Зачекай хвилину й повтори.';
          break;
        case 'unknown':
          icon = <TriangleAlert className="size-4" />;
          text = `Chess.com повернув неочікувану відповідь${state.httpStatus ? ` (код ${state.httpStatus})` : ''}.`;
          break;
      }
      break;
  }

  return (
    <p role="status" className={cx('mt-2 flex items-start gap-2 text-sm', tone)}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{text}</span>
    </p>
  );
}

export function UsernameForm({ initialUsername, state, onSubmit }: Props) {
  const [value, setValue] = useState(initialUsername);
  const loading = state.status === 'loading';

  useEffect(() => setValue(initialUsername), [initialUsername]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading) onSubmit(value);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition-colors duration-200 dark:border-zinc-800 dark:bg-zinc-900/40 dark:shadow-none"
    >
      <label htmlFor="username" className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        Username на Chess.com
      </label>
      <div className="mt-2 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
          <input
            id="username"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="напр. hikaru"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-lg border border-zinc-300 bg-zinc-50/70 py-2 pl-9 pr-3 text-sm text-zinc-900 transition-colors duration-200 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-600 dark:focus:border-emerald-500/60 dark:focus:bg-zinc-950"
          />
        </div>
        <button
          type="submit"
          disabled={loading || value.trim() === ''}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
        >
          {loading && <LoaderCircle className="size-4 animate-spin" />}
          <span className="hidden sm:inline">Завантажити партії</span>
          <span className="sm:hidden">Завантажити</span>
        </button>
      </div>
      <StatusLine state={state} />
    </form>
  );
}
