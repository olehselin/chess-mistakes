import type { GamePhase, GameResult, PlayerColor, Tag, TimeClass } from '../types';

export const DEFAULT_TAGS: readonly Tag[] = [
  { id: 'missed-threat', label: 'Не перевірив погрозу', custom: false },
  { id: 'rushed', label: 'Поспішив', custom: false },
  { id: 'time-trouble', label: 'Цейтнот', custom: false },
  { id: 'opening-gap', label: 'Прогалина в дебюті', custom: false },
  { id: 'endgame-error', label: 'Помилка в ендшпілі', custom: false },
  { id: 'tilt', label: 'Тільт', custom: false },
  { id: 'bad-trade', label: 'Поганий розмін', custom: false },
  { id: 'missed-tactic', label: 'Зівок тактики', custom: false },
];

/** Concrete pre-game mindset for each standard tag. */
export const FOCUS_TIPS: Readonly<Record<string, string>> = {
  'missed-threat': 'Після ходу суперника спершу спитай: що він задумав?',
  rushed: 'Зупинись на 5 секунд перед кожним критичним ходом.',
  'time-trouble':
    'Не витрачай більше 10% часу на один хід — і поглядай на годинник кожні 10 ходів.',
  'opening-gap':
    'Грай знайомі схеми. У незнайомій позиції — розвиток, центр, рокіровка, без ранніх вилазок.',
  'endgame-error':
    'В ендшпілі активуй короля і рахуй варіант до кінця перед кожним розміном.',
  tilt: 'Після поразки — 5 хвилин паузи. Дві поразки поспіль — завершуй сесію.',
  'bad-trade': 'Перед розміном спитай: чия фігура після нього стане кращою?',
  'missed-tactic': 'Кожен хід — шахи, взяття, погрози. Для обох сторін.',
};

export const customTagTip = (label: string): string =>
  `Перед кожним важливим ходом перевір себе: чи не повторюю я «${label}»?`;

export const PHASE_LABELS: Record<GamePhase, string> = {
  opening: 'Дебют',
  middlegame: 'Мітельшпіль',
  endgame: 'Ендшпіль',
};

export const COLOR_LABELS: Record<PlayerColor, string> = {
  white: 'Білі',
  black: 'Чорні',
};

export const RESULT_LABELS: Record<GameResult, string> = {
  win: 'Перемога',
  loss: 'Поразка',
  draw: 'Нічия',
};

export const TIME_CLASS_LABELS: Record<TimeClass, string> = {
  rapid: 'Rapid',
  blitz: 'Blitz',
  bullet: 'Bullet',
};
