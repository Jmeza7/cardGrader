/** Invented names. Each card name is head + tail + title, e.g. "Braskott, Kiln Warden". */
export interface SetTheme {
  code: string;
  name: string;
  year: number;
  size: number;
  heads: readonly string[];
  tails: readonly string[];
  titles: readonly string[];
}

export const SET_THEMES: readonly SetTheme[] = [
  {
    code: 'EMB',
    name: 'Emberwick Hollow',
    year: 2019,
    size: 36,
    heads: ['Brask', 'Orvel', 'Tamsk', 'Pyrrn', 'Ushk', 'Veldr', 'Hesk', 'Mornik', 'Dravv'],
    tails: ['a', 'in', 'ott', 'une'],
    titles: [
      'Kiln Warden', 'Ash Courier', 'Lantern Smith', 'Coal Singer', 'Hollow Scout',
      'Furnace Sage', 'Spark Thief', 'Soot Herald', 'Wick Weaver', 'Cinder Judge',
    ],
  },
  {
    code: 'TID',
    name: 'Tidewreck Archive',
    year: 2021,
    size: 44,
    heads: ['Nerrow', 'Quill', 'Salv', 'Marlk', 'Oshen', 'Pellu', 'Wrenk', 'Driff', 'Yolm', 'Corr', 'Fenn'],
    tails: ['ix', 'ara', 'oon', 'eth'],
    titles: [
      'Reef Archivist', 'Salt Oracle', 'Wreck Diver', 'Fog Pilot', 'Tide Clerk',
      'Brine Duelist', 'Harbor Ghost', 'Pearl Broker', 'Current Rider', 'Bell Keeper',
    ],
  },
  {
    code: 'GLO',
    name: 'Gloamspire Court',
    year: 2023,
    size: 40,
    heads: ['Lusk', 'Vyrr', 'Ambrel', 'Thess', 'Noct', 'Ilver', 'Sabb', 'Eddr', 'Zann', 'Rookh'],
    tails: ['ine', 'ovar', 'ell', 'um'],
    titles: [
      'Dusk Regent', 'Moth Envoy', 'Mirror Guard', 'Spire Climber', 'Velvet Spy',
      'Candle Duke', 'Star Notary', 'Shade Falconer', 'Masked Tutor', 'Last Usher',
    ],
  },
];
