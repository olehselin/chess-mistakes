import { useCallback, useMemo, useState } from 'react';
import { FocusBanner } from './components/FocusBanner';
import { GameList } from './components/GameList';
import { Header } from './components/Header';
import { ReviewModal } from './components/ReviewModal';
import { StatsPanel } from './components/StatsPanel';
import { Toast } from './components/Toast';
import { UsernameForm } from './components/UsernameForm';
import { useAppData } from './hooks/useAppData';
import { useGameSync } from './hooks/useGameSync';
import { useToast } from './hooks/useToast';
import { createDemoData } from './lib/demo';
import { collectGames, collectReviews } from './lib/games';
import { computeFocus } from './lib/stats';
import { createEmptyData, downloadBackup, parseAppData } from './lib/storage';
import { uid } from './lib/utils';
import type { Game, Mistake, Tag } from './types';

export default function App() {
  const { data, dispatch, allTags, resolveTag } = useAppData();
  const { toast, showToast, dismiss } = useToast();
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const onGames = useCallback(
    (username: string, games: Game[]) => dispatch({ type: 'syncGames', username, games }),
    [dispatch],
  );
  const { state: syncState, sync } = useGameSync(data.games, onGames);

  const activePlayer = data.username.trim().toLowerCase();
  const games = useMemo(() => collectGames(data, activePlayer), [data, activePlayer]);
  const reviews = useMemo(() => collectReviews(data, activePlayer), [data, activePlayer]);
  const skipped = useMemo(() => new Set(data.skipped), [data.skipped]);
  const focus = useMemo(() => computeFocus(reviews, resolveTag), [reviews, resolveTag]);
  const savedTagIds = useMemo(
    () => new Set(Object.values(data.reviews).flatMap((r) => r.mistakes.map((m) => m.tagId))),
    [data.reviews],
  );

  const reviewingGame: Game | null = reviewingId
    ? games.find((g) => g.id === reviewingId) ?? data.reviews[reviewingId]?.game ?? null
    : null;

  const hasData = Object.keys(data.games).length > 0 || Object.keys(data.reviews).length > 0;

  // ---- Handlers ----

  const handleAddTag = (rawLabel: string): Tag | null => {
    const label = rawLabel.trim().replace(/\s+/g, ' ');
    if (!label) return null;
    const existing = allTags.find((t) => t.label.toLowerCase() === label.toLowerCase());
    if (existing) return existing;
    const tag: Tag = { id: `custom-${uid()}`, label, custom: true };
    dispatch({ type: 'addTag', tag });
    return tag;
  };

  const handleSave = (game: Game, mistakes: Mistake[]) => {
    dispatch({ type: 'saveReview', review: { gameId: game.id, game, mistakes, reviewedAt: Date.now() } });
    setReviewingId(null);
    showToast('Розбір збережено', 'success');
  };

  const handleDelete = (gameId: string) => {
    if (!window.confirm('Видалити розбір цієї партії?')) return;
    dispatch({ type: 'deleteReview', gameId });
    setReviewingId(null);
    showToast('Розбір видалено', 'info');
  };

  const handleImport = async (file: File) => {
    try {
      const parsed = parseAppData(JSON.parse(await file.text()));
      if (!parsed) throw new Error('Invalid format');
      const n = Object.keys(parsed.reviews).length;
      if (hasData && !window.confirm(`Імпортувати ${n} розборів? Поточні дані буде замінено.`)) return;
      dispatch({ type: 'replace', data: parsed });
      showToast(`Імпортовано: ${n} розборів`, 'success');
    } catch {
      showToast('Файл не схожий на резервну копію ChessMistakes', 'error');
    }
  };

  const handleDemo = () => {
    if (hasData && !window.confirm('Замінити поточні дані демо-прикладом? Зроби експорт, якщо хочеш їх зберегти.')) return;
    dispatch({ type: 'replace', data: createDemoData() });
    showToast('Демо-дані завантажено', 'success');
  };

  const handleClear = () => {
    if (!window.confirm('Видалити всі партії, розбори й кастомні теги з цього браузера?')) return;
    dispatch({ type: 'replace', data: createEmptyData() });
    showToast('Дані очищено', 'info');
  };

  return (
    <div className="min-h-screen">
      <Header
        onExport={() => {
          downloadBackup(data);
          showToast('Резервну копію збережено', 'success');
        }}
        onImport={handleImport}
        onLoadDemo={handleDemo}
        onClear={handleClear}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pb-16 pt-6 sm:px-6">
        <FocusBanner focus={focus} onLoadDemo={handleDemo} />

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-5">
            <UsernameForm initialUsername={data.username} state={syncState} onSubmit={sync} />
            <GameList
              games={games}
              reviews={data.reviews}
              skipped={skipped}
              resolveTag={resolveTag}
              onReview={setReviewingId}
              onSkip={(id) => dispatch({ type: 'skip', gameId: id })}
              onUnskip={(id) => dispatch({ type: 'unskip', gameId: id })}
            />
          </section>
          <section className="lg:sticky lg:top-20 lg:col-span-7">
            <StatsPanel reviews={reviews} resolveTag={resolveTag} />
          </section>
        </div>
      </main>

      {reviewingGame && (
        <ReviewModal
          key={reviewingGame.id}
          game={reviewingGame}
          review={data.reviews[reviewingGame.id]}
          tags={allTags}
          savedTagIds={savedTagIds}
          onSave={(mistakes) => handleSave(reviewingGame, mistakes)}
          onDelete={() => handleDelete(reviewingGame.id)}
          onClose={() => setReviewingId(null)}
          onAddTag={handleAddTag}
          onRemoveTag={(tagId) => dispatch({ type: 'removeTag', tagId })}
        />
      )}

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
