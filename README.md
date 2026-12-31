# ChessMistakes

Особистий розбір шахових партій із Chess.com і відстеження найчастіших причин помилок.
React + TypeScript + Vite + Tailwind CSS v4 + lucide-react. Без бекенду — усе в `localStorage`.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build
```

## Структура

```
src/
  types/index.ts          доменні типи (Game, Review, Mistake, Tag, AppData, фільтри)
  constants/labels.ts     стандартні теги, установки «Focus for today», підписи
  lib/
    chessApi.ts           Chess.com Public API: архіви → останній(+попередній) місяць, нормалізація
    stats.ts              computeFocus (топ-тег за 20 партій), computeStats (зведена таблиця + KPI)
    storage.ts            localStorage, валідація/санітизація JSON, експорт
    demo.ts               детермінований генератор демо-даних
    games.ts, tags.ts, utils.ts
  hooks/
    useAppData.ts         useReducer + автозбереження в localStorage
    useGameSync.ts        завантаження партій зі станами loading / success / error
    useToast.ts
  components/
    Header, FocusBanner, UsernameForm, GameList, GameCard,
    ReviewModal, MistakeEditor, StatsPanel, Toast, ui/*
```

## Модель даних (`localStorage["chessmistakes:data:v1"]`)

```ts
AppData {
  version: 1
  username: string                       // останній успішно завантажений
  games:   Record<gameUrl, Game>          // кеш партій, ключ = game.url (без дублів)
  reviews: Record<gameUrl, Review>        // Review { game (знімок), mistakes[1..3], reviewedAt }
  skipped: gameUrl[]
  customTags: Tag[]
}
Mistake { id, tagId, phase: 'opening'|'middlegame'|'endgame', note }
```
