import { Download, Sparkles, Trash2, Upload } from 'lucide-react';
import { useRef, type ReactNode } from 'react';

interface Props {
  onExport: () => void;
  onImport: (file: File) => void;
  onLoadDemo: () => void;
  onClear: () => void;
}

function HeaderButton({ onClick, icon, label, danger }: { onClick: () => void; icon: ReactNode; label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={
        'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors ' +
        (danger
          ? 'text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400'
          : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100')
      }
    >
      {icon}
      <span className="hidden md:inline">{label}</span>
    </button>
  );
}

export function Header({ onExport, onImport, onLoadDemo, onClear }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-lg bg-emerald-500/15 text-lg text-emerald-400">♞</div>
          <div className="leading-tight">
            <h1 className="font-semibold tracking-tight">ChessMistakes</h1>
            <p className="hidden text-xs text-zinc-500 sm:block">Розбір партій і причини помилок</p>
          </div>
        </div>

        <nav className="flex items-center gap-0.5">
          <HeaderButton onClick={onLoadDemo} icon={<Sparkles className="size-4" />} label="Завантажити приклад" />
          <HeaderButton onClick={onExport} icon={<Download className="size-4" />} label="Експорт" />
          <HeaderButton onClick={() => fileRef.current?.click()} icon={<Upload className="size-4" />} label="Імпорт" />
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
      </div>
    </header>
  );
}
