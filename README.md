# ChessMistakes

Особистий розбір шахових партій із Chess.com і відстеження найчастіших причин помилок.
React + TypeScript + Vite + Tailwind CSS v4 + lucide-react + Firebase (Auth + Cloud Firestore).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build
```

## Налаштування Firebase (опційно)

Без `.env.local` додаток автоматично працює в **локальному режимі** (`localStorage`). Щоб увімкнути Google-вхід і синхронізацію між пристроями:

1. Створи проєкт у [Firebase Console](https://console.firebase.google.com/), додай Web-додаток.
2. Увімкни **Authentication → Sign-in method → Google**.
3. Створи базу **Cloud Firestore** та опублікуй правила з файлу `firestore.rules`.
4. Скопіюй `.env.example` у `.env.local` і заповни ключі `VITE_FIREBASE_*`.

## Структура

```
src/
  types/index.ts          доменні типи (Game, Review, Mistake, Tag, AppData, фільтри)
  constants/labels.ts     стандартні теги, установки «Focus for today», підписи
  lib/
    firebase.ts           ініціалізація Firebase зі змінних середовища + fallback у локальний режим
    gameKey.ts            getGameKey(url) → безпечний ID документа (live_123456789)
    cloudRepo.ts          Firestore: real-time onSnapshot, CRUD, batch-міграція та імпорт
    chessApi.ts           Chess.com Public API: архіви → останній(+попередній) місяць, нормалізація
    stats.ts              computeFocus (топ-тег за 20 партій), computeStats (зведена таблиця + KPI)
    storage.ts            localStorage, валідація/санітизація JSON, експорт
    demo.ts, games.ts, tags.ts, utils.ts
  hooks/
    useAuth.ts            Google sign-in / sign-out та стан сесії
    useUserData.ts        єдиний шар даних для UI (прозоро перемикає localStorage ↔ Firestore)
    useDataSources.ts     низькорівневі хуки кешу партій, локального сховища й підписки Firestore
    useGameSync.ts, useToast.ts
  components/
    Header, FocusBanner, UsernameForm, GameList, GameCard,
    ReviewModal, MistakeEditor, StatsPanel, Toast, ui/*
firestore.rules           правила безпеки Firestore (доступ лише власнику uid)
.env.example              шаблон змінних середовища Firebase
```

## Модель даних у Firestore

- `users/{uid}` — `{ chessUsername: string, customTags: string[], updatedAt: Timestamp }`
- `users/{uid}/games/{gameKey}` (`live_123456789`, `daily_123456789`) — `{ gameUrl, status: 'reviewed' | 'skipped', mistakes, color, result, timeClass, opponent, opponentRating, playerRating, player, endTime, reviewedAt, updatedAt }`
