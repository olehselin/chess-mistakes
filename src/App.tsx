import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FocusBanner } from './components/FocusBanner';
import { GameList } from './components/GameList';
import { Header } from './components/Header';
import { ReviewModal } from './components/ReviewModal';
import { StatsPanel } from './components/StatsPanel';
import { Toast } from './components/Toast';
import { UsernameForm } from './components/UsernameForm';
import { useAuth } from './hooks/useAuth';
import { useGameSync } from './hooks/useGameSync';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { useUserData } from './hooks/useUserData';
import { createDemoData } from './lib/demo';
import { collectGames, collectReviews } from './lib/games';
import { computeFocus } from './lib/stats';
import { downloadBackup, parseAppData } from './lib/storage';
import type { Game, Mistake } from './types';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { toast, showToast, dismiss } = useToast();
  const auth = useAuth();
  const { mode, syncStatus, data, cachedGames, allTags, resolveTag, actions } = useUserData(auth.state, showToast);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const { applyFetchedGames } = actions;
  const onGames = useCallback((username: string, games: Game[]) => applyFetchedGames(username, games), [applyFetchedGames]);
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

  // On a fresh device (username known from the cloud, but no cached games) — fetch once.
  const autoFetchedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!activePlayer || autoFetchedFor.current === activePlayer) return;
    autoFetchedFor.current = activePlayer;
    const hasCached = Object.values(cachedGames).some((g) => g.player === activePlayer);
    if (!hasCached) void sync(data.username);
  }, [activePlayer, cachedGames, data.username, sync]);

  // ---- Handlers ----

  const handleSave = (game: Game, mistakes: Mistake[]) => {
    actions.saveReview({ gameId: game.id, game, mistakes, reviewedAt: Date.now() });
    setReviewingId(null);
    showToast('Розбір збережено', 'success');
  };

  const handleDelete = (gameId: string) => {
    if (!window.confirm('Видалити розбір цієї партії?')) return;
    actions.deleteReview(gameId);
    setReviewingId(null);
    showToast('Розбір видалено', 'info');
  };

  const handleSkip = (gameId: string) => {
    const game = games.find((g) => g.id === gameId);
    if (game) actions.skip(game);
  };

  const handleImport = async (file: File) => {
    let parsed;
    try {
      parsed = parseAppData(JSON.parse(await file.text()));
    } catch {
      parsed = null;
    }
    if (!parsed) {
      showToast('Файл не схожий на резервну копію ChessMistakes', 'error');
      return;
    }
    const n = Object.keys(parsed.reviews).length;
    const target = mode === 'cloud' ? 'Дані у хмарі' : 'Поточні дані';
    if (hasData && !window.confirm(`Імпортувати ${n} розборів? ${target} буде замінено.`)) return;
    try {
      await actions.replaceAll(parsed);
      showToast(`Імпортовано: ${n} розборів${mode === 'cloud' ? ' у хмару' : ''}`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Не вдалося записати імпорт у хмару', 'error');
    }
  };

  const handleDemo = () => {
    if (mode === 'cloud') {
      showToast('Демо-дані доступні лише без входу, щоб не засмічувати хмару', 'info');
      return;
    }
    if (hasData && !window.confirm('Замінити поточні дані демо-прикладом? Зроби експорт, якщо хочеш їх зберегти.')) return;
    void actions.replaceAll(createDemoData());
    showToast('Демо-дані завантажено', 'success');
  };

  const handleClear = async () => {
    const msg =
      mode === 'cloud'
        ? 'Видалити ВСІ розбори, пропущені партії й теги з хмари? Це вплине на всі твої пристрої.'
        : 'Видалити всі партії, розбори й кастомні теги з цього браузера?';
    if (!window.confirm(msg)) return;
    try {
      await actions.clearAll();
      showToast('Дані очищено', 'info');
    } catch (err) {
      console.error(err);
      showToast('Не вдалося очистити дані у хмарі', 'error');
    }
  };

  const handleSignIn = async () => {
    const error = await auth.signIn();
    if (error) showToast(error, 'error');
  };

  const handleSignOut = async () => {
    await auth.signOut();
    showToast('Ти вийшов. Працюємо в локальному режимі.', 'info');
  };

  return (
    <div className="min-h-screen">
      <Header
        auth={auth.state}
        signingIn={auth.busy}
        syncStatus={syncStatus}
        theme={theme}
        canLoadDemo={mode === 'local'}
        onToggleTheme={toggleTheme}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onExport={() => {
          downloadBackup(data);
          showToast('Резервну копію збережено', 'success');
        }}
        onImport={handleImport}
        onLoadDemo={handleDemo}
        onClear={handleClear}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pb-16 pt-6 sm:px-6">
        <FocusBanner focus={focus} onLoadDemo={handleDemo} canLoadDemo={mode === 'local'} />

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-5">
            <UsernameForm initialUsername={data.username} state={syncState} onSubmit={sync} />
            <GameList
              games={games}
              reviews={data.reviews}
              skipped={skipped}
              resolveTag={resolveTag}
              onReview={setReviewingId}
              onSkip={handleSkip}
              onUnskip={actions.unskip}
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
          onAddTag={actions.addTag}
          onRemoveTag={actions.removeTag}
        />
      )}

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
