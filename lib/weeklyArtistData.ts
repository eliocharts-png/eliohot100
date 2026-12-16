import Papa from 'papaparse';

import {
  SONGS_CSV_URL,
  HOT_100_CSV_URL,
} from './artistData';

/* =========================================================
 * TYPES
 * ======================================================= */

export type WeeklyArtistEntry = {
  week: string;

  chartHistory: Array<{
    week: string;
    rank: number;
  }>;

  rank: number;
  artist: string;
  artwork?: string;
  points: number;

  lastWeekRank: number | null;

  movementIcon:
    | 'up'
    | 'down'
    | 'nonmover'
    | 'reentry'
    | 'debut';

  arrow:
    | 'NEW'
    | '▲'
    | '▼'
    | '→';

  showBullet: boolean;

  peakPosition: number;
  weeksOnChart: number;
  songsOnChart: number;
  weeksAtNumberOne: number;
};

export type WeeklyArtistPayload = {
  week: string;
  displayWeek: string;
  availableWeeks: string[];
  entries: WeeklyArtistEntry[];

  entriesByWeek: Record<
    string,
    WeeklyArtistEntry[]
  >;
};

/* =========================================================
 * DATA SOURCES
 * ======================================================= */

const ARTISTS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTo4WYmWMqXuJnp9n_CguacvkVIVBXvjs69acvAHAEWtqSfOqyf2N5w5vRiohp6y9I5WJpM5XzWrUlF/pub?gid=397544544&single=true&output=csv';

const ARTIST_IMAGE_COLUMN_INDEX = 14;

const TOP_RECORDS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/1hwXa1A9lpc8dti9kcnUK3p_pYmL4JmyHtAaPPL6S3s4/export?format=csv&gid=709193280';

/* =========================================================
 * ARTIST CHART SIZE HISTORY
 *
 * Through August 18, 2022: Top 20
 * August 25, 2022 onward: Top 50
 * ======================================================= */

const ARTIST_TOP_50_START_DATE = '8/25/22';

/* =========================================================
 * EXCLUDED ARTIST CREDITS
 *
 * These credits cannot appear on the Artist Chart.
 * Matching is case-insensitive.
 * ======================================================= */

const EXCLUDED_ARTISTS = new Set([
  'soundtrack',
]);

/* =========================================================
 * SCORING METHODOLOGY
 * ======================================================= */

const TOP_RECORDS_START_DATE = '11/5/26';

const NEW_METHODOLOGY_START_DATE = '11/5/26';

const ADDITIONAL_ALBUM_DECAY = 0.50;

const NUMBER_ONE_SONG_BONUS = 50;

const NUMBER_ONE_ALBUM_BONUS = 50;

/* =========================================================
 * INTERNAL TYPES
 * ======================================================= */

type Hot100Row = {
  week: string;
  rank: number;
  title: string;
  artistCredit: string;
  artwork?: string;
  points: number;
};

type SongRecord = {
  title: string;
  artistCredit: string;
  artists: string[];
};

type ArtistRecord = {
  artist: string;
  artwork?: string;
};

type TopRecordsRow = {
  week: string;
  rank: number;
  title: string;
  units: number;
  artists: string[];
};

type AlbumEntry = {
  rank: number;
  title: string;
  units: number;
};

type ArtistWeekData = {
  artist: string;
  songs: Hot100Row[];
  albums: AlbumEntry[];
};

type ArtistScoreRow = {
  artist: string;
  points: number;
  songs: Hot100Row[];
  albums: AlbumEntry[];

  rawHot100Score: number;
  rawAlbumsScore: number;

  bestHot100Rank: number;
  bestAlbumRank: number;

  songNo1Bonus: number;
  albumNo1Bonus: number;
};

type ArtistChartHistory = {
  peak: number;
  weeks: number;
  weeksAtNumberOne: number;

  chartHistory: Array<{
    week: string;
    rank: number;
  }>;
};

/* =========================================================
 * NORMALIZE TEXT
 * ======================================================= */

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/* =========================================================
 * ARTIST ELIGIBILITY
 * ======================================================= */

function isExcludedArtist(
  artist: string
): boolean {
  return EXCLUDED_ARTISTS.has(
    normalize(artist)
  );
}

/* =========================================================
 * SONG KEY
 * ======================================================= */

function songKey(
  title: string,
  artist: string
): string {
  return (
    `${normalize(title)}|||` +
    normalize(artist)
  );
}

/* =========================================================
 * PARSE CHART DATE
 * ======================================================= */

function parseDate(
  value: string
): number {
  const trimmed = value.trim();

  if (!trimmed) {
    return 0;
  }

  const parts = trimmed
    .split('/')
    .map(Number);

  if (parts.length !== 3) {
    return 0;
  }

  const month = parts[0];
  const day = parts[1];
  const year = parts[2];

  if (
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(year)
  ) {
    return 0;
  }

  const fullYear =
    year < 50
      ? 2000 + year
      : year < 100
        ? 1900 + year
        : year;

  return new Date(
    fullYear,
    month - 1,
    day
  ).getTime();
}

/* =========================================================
 * DETERMINE WEEKLY CHART SIZE
 * ======================================================= */

function getArtistChartLimit(
  week: string
): number {
  return (
    parseDate(week) >=
    parseDate(ARTIST_TOP_50_START_DATE)
  )
    ? 50
    : 20;
}

/* =========================================================
 * METHODOLOGY DATE CHECK
 * ======================================================= */

function usesNewMethodology(
  week: string
): boolean {
  return (
    parseDate(week) >=
    parseDate(NEW_METHODOLOGY_START_DATE)
  );
}

/* =========================================================
 * FORMAT DATE LABEL
 * ======================================================= */

export function formatDateLabel(
  value: string
): string {
  const trimmed = value.trim();

  if (!trimmed) {
    return 'UNKNOWN';
  }

  const parts = trimmed
    .split('/')
    .map(Number);

  if (parts.length !== 3) {
    return value;
  }

  const month = parts[0];
  const day = parts[1];
  const year = parts[2];

  if (
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(year)
  ) {
    return value;
  }

  const fullYear =
    year < 50
      ? 2000 + year
      : year < 100
        ? 1900 + year
        : year;

  const months = [
    'JANUARY',
    'FEBRUARY',
    'MARCH',
    'APRIL',
    'MAY',
    'JUNE',
    'JULY',
    'AUGUST',
    'SEPTEMBER',
    'OCTOBER',
    'NOVEMBER',
    'DECEMBER',
  ];

  if (month < 1 || month > 12) {
    return value;
  }

  return `WEEK OF ${
    months[month - 1]
  } ${day}, ${fullYear}`;
}

/* =========================================================
 * FRESH CSV URL
 * ======================================================= */

function freshUrl(
  url: string
): string {
  const separator = url.includes('?')
    ? '&'
    : '?';

  return `${url}${separator}_=${Date.now()}`;
}

/* =========================================================
 * FETCH CSV
 * ======================================================= */

async function fetchCsv(
  url: string,
  label: string
): Promise<string> {
  if (!url) {
    throw new Error(
      `${label}: CSV URL is empty`
    );
  }

  console.log(
    `[weeklyArtistData] Loading ${label}...`
  );

  const response = await fetch(
    freshUrl(url),
    {
      cache: 'no-store',
    }
  );

  if (!response.ok) {
    const errorText =
      await response.text();

    console.error(
      `[weeklyArtistData] ${label} HTTP ${response.status}:`,
      errorText
    );

    throw new Error(
      `${label}: CSV request failed: HTTP ${response.status}`
    );
  }

  const text = await response.text();

  if (!text.trim()) {
    throw new Error(
      `${label}: CSV returned empty data`
    );
  }

  console.log(
    `[weeklyArtistData] ${label} loaded successfully`
  );

  return text;
}

/* =========================================================
 * FETCH SONGS
 *
 * Column B: Song title and artist credit
 * Column D: Individual artist credits
 * ======================================================= */

async function fetchSongRecords(): Promise<
  SongRecord[]
> {
  const csv = await fetchCsv(
    SONGS_CSV_URL,
    'SONGS'
  );

  const parsed = Papa.parse<string[]>(
    csv,
    {
      header: false,
      skipEmptyLines: true,
    }
  );

  const songs: SongRecord[] = [];

  for (const row of parsed.data) {
    const content =
      row[1]?.trim() ?? '';

    const artistField =
      row[3]?.trim() ?? '';

    if (!content || !artistField) {
      continue;
    }

    const parts = content
      .split(/\r?\n/)
      .map((value) => value.trim())
      .filter(Boolean);

    const title = parts[0] ?? '';

    const artistCredit =
      parts[1] ?? '';

    if (!title || !artistCredit) {
      continue;
    }

    const artists = artistField
      .split(',')
      .map((artist) => artist.trim())
      .filter(Boolean);

    if (artists.length === 0) {
      continue;
    }

    songs.push({
      title,
      artistCredit,
      artists,
    });
  }

  console.log(
    `[weeklyArtistData] Songs parsed: ${songs.length}`
  );

  return songs;
}

/* =========================================================
 * FETCH HOT 100
 *
 * Column A: Week
 * Column B: Rank
 * Column C: Song title and artist
 * Column D: Points
 * Column K: Artwork
 * ======================================================= */

async function fetchHot100(): Promise<
  Hot100Row[]
> {
  const csv = await fetchCsv(
    HOT_100_CSV_URL,
    'HOT 100'
  );

  const parsed = Papa.parse<string[]>(
    csv,
    {
      header: false,
      skipEmptyLines: true,
    }
  );

  const result: Hot100Row[] = [];

  for (const row of parsed.data) {
    const week =
      row[0]?.trim() ?? '';

    const rank = Number(
      row[1]?.trim() ?? 0
    );

    const content =
      row[2]?.trim() ?? '';

    const points = Number(
      (row[3] ?? '')
        .replace(/,/g, '')
        .trim()
    );

    const artwork =
      row[10]?.trim() ?? '';

    if (
      !week ||
      rank <= 0 ||
      !content
    ) {
      continue;
    }

    const parts = content
      .split(/\r?\n/)
      .map((value) => value.trim())
      .filter(Boolean);

    const title = parts[0] ?? '';

    const artistCredit =
      parts[1] ?? '';

    if (!title || !artistCredit) {
      continue;
    }

    result.push({
      week,
      rank,
      title,
      artistCredit,
      artwork: artwork || undefined,
      points: Number.isFinite(points)
        ? points
        : 0,
    });
  }

  console.log(
    `[weeklyArtistData] Hot 100 rows parsed: ${result.length}`
  );

  return result;
}

/* =========================================================
 * FETCH OFFICIAL ARTISTS
 *
 * Column A: Artist name
 * Column O: Artist artwork
 * ======================================================= */

async function fetchArtistRecords(): Promise<
  ArtistRecord[]
> {
  const csv = await fetchCsv(
    ARTISTS_CSV_URL,
    'ARTISTS'
  );

  const parsed = Papa.parse<string[]>(
    csv,
    {
      header: false,
      skipEmptyLines: true,
    }
  );

  const records: ArtistRecord[] = [];

  for (const row of parsed.data) {
    const artist =
      row[0]?.trim() ?? '';

    if (!artist) {
      continue;
    }

    const normalized =
      normalize(artist);

    if (
      normalized === 'artist' ||
      normalized === 'artists' ||
      normalized === 'artist name'
    ) {
      continue;
    }

    const artwork =
      row[
        ARTIST_IMAGE_COLUMN_INDEX
      ]?.trim() ?? '';

    records.push({
      artist,
      artwork: artwork || undefined,
    });
  }

  console.log(
    `[weeklyArtistData] Official artists parsed: ${records.length}`
  );

  console.log(
    `[weeklyArtistData] Artists with Column O images: ${
      records.filter(
        (record) => Boolean(record.artwork)
      ).length
    }`
  );

  return records;
}

/* =========================================================
 * FETCH TOP RECORDS
 *
 * Column A: Week
 * Column B: Rank
 * Column C: Album title
 * Column D: Units
 * Column E: Artist credits
 *
 * Album contribution starts November 5, 2026.
 * ======================================================= */

async function fetchTopRecords(): Promise<
  TopRecordsRow[]
> {
  const csv = await fetchCsv(
    TOP_RECORDS_CSV_URL,
    'TOP RECORDS'
  );

  const parsed = Papa.parse<string[]>(
    csv,
    {
      header: false,
      skipEmptyLines: true,
    }
  );

  const result: TopRecordsRow[] = [];

  const startDate = parseDate(
    TOP_RECORDS_START_DATE
  );

  for (const row of parsed.data) {
    const week =
      row[0]?.trim() ?? '';

    const rank = Number(
      row[1]?.trim() ?? 0
    );

    const title =
      row[2]?.trim() ?? '';

    const units = Number(
      (row[3] ?? '')
        .replace(/,/g, '')
        .trim()
    );

    const artistField =
      row[4]?.trim() ?? '';

    if (
      !week ||
      parseDate(week) < startDate ||
      rank <= 0 ||
      !title ||
      !Number.isFinite(units) ||
      units <= 0 ||
      !artistField
    ) {
      continue;
    }

    const artists = artistField
      .split(',')
      .map((artist) => artist.trim())
      .filter(Boolean);

    if (artists.length === 0) {
      continue;
    }

    result.push({
      week,
      rank,
      title,
      units,
      artists,
    });
  }

  console.log(
    `[weeklyArtistData] Top Records rows parsed from ${TOP_RECORDS_START_DATE}: ${result.length}`
  );

  console.log(
    `[weeklyArtistData] #1 albums found: ${
      result.filter(
        (row) => row.rank === 1
      ).length
    }`
  );

  return result;
}

/* =========================================================
 * WEIGHTED ALBUM SCORE
 *
 * Highest-charting album: 100%
 * Second album: 50%
 * Third album: 25%
 * Fourth album: 12.5%
 * Fifth album: 6.25%
 * And so on.
 *
 * Base points = Album units / 400
 * ======================================================= */

function calculateWeightedAlbumScore(
  albums: AlbumEntry[]
): number {
  const sorted = [...albums].sort(
    (a, b) => a.rank - b.rank
  );

  return sorted.reduce(
    (total, album, index) => {
      const basePoints =
        album.units / 200 / 2;

      const weight = Math.pow(
        ADDITIONAL_ALBUM_DECAY,
        index
      );

      return (
        total + basePoints * weight
      );
    },
    0
  );
}

/* =========================================================
 * NUMBER ONE BONUSES
 *
 * #1 Hot 100 song: +50
 * #1 Top Records album: +50
 * Maximum combined bonus: +100
 * ======================================================= */

function calculateNumberOneBonus(
  songs: Hot100Row[],
  albums: AlbumEntry[]
): number {
  const hasNumberOneSong =
    songs.some(
      (song) => song.rank === 1
    );

  const hasNumberOneAlbum =
    albums.some(
      (album) => album.rank === 1
    );

  return (
    (
      hasNumberOneSong
        ? NUMBER_ONE_SONG_BONUS
        : 0
    ) +
    (
      hasNumberOneAlbum
        ? NUMBER_ONE_ALBUM_BONUS
        : 0
    )
  );
}

/* =========================================================
 * MOVEMENT ICON
 * ======================================================= */

function getMovementIcon(
  currentRank: number,
  lastRank: number | null,
  hadPriorAppearance: boolean
): WeeklyArtistEntry['movementIcon'] {
  if (lastRank === null) {
    return hadPriorAppearance
      ? 'reentry'
      : 'debut';
  }

  if (currentRank < lastRank) {
    return 'up';
  }

  if (currentRank > lastRank) {
    return 'down';
  }

  return 'nonmover';
}

/* =========================================================
 * MOVEMENT ARROW
 * ======================================================= */

function getArrow(
  currentRank: number,
  lastRank: number | null
): WeeklyArtistEntry['arrow'] {
  if (lastRank === null) {
    return 'NEW';
  }

  if (currentRank < lastRank) {
    return '▲';
  }

  if (currentRank > lastRank) {
    return '▼';
  }

  return '→';
}

/* =========================================================
 * BULLET INDICATOR
 * ======================================================= */

function getShowBullet(
  movementIcon: WeeklyArtistEntry['movementIcon'],
  currentPoints: number,
  previousEntry: WeeklyArtistEntry | undefined
): boolean {
  if (
    movementIcon === 'reentry' ||
    movementIcon === 'debut'
  ) {
    return true;
  }

  if (movementIcon === 'up') {
    return true;
  }

  if (
    previousEntry &&
    currentPoints > previousEntry.points
  ) {
    return true;
  }

  return false;
}

/* =========================================================
 * MAIN WEEKLY ARTIST CHART FUNCTION
 * ======================================================= */

export async function fetchWeeklyArtistData(
  selectedWeek?: string
): Promise<WeeklyArtistPayload> {
  const empty: WeeklyArtistPayload = {
    week: '',
    displayWeek: 'UNKNOWN',
    availableWeeks: [],
    entries: [],
    entriesByWeek: {},
  };

  try {
    /* =====================================================
     * LOAD ALL FOUR DATA SOURCES
     * =================================================== */

    const [
      songs,
      hot100,
      artistRecords,
      topRecords,
    ] = await Promise.all([
      fetchSongRecords(),
      fetchHot100(),
      fetchArtistRecords(),
      fetchTopRecords(),
    ]);

    console.log(
      '[weeklyArtistData] ==============================='
    );

    console.log(
      `[weeklyArtistData] Songs: ${songs.length}`
    );

    console.log(
      `[weeklyArtistData] Hot 100 rows: ${hot100.length}`
    );

    console.log(
      `[weeklyArtistData] Official artists: ${artistRecords.length}`
    );

    console.log(
      `[weeklyArtistData] Top Records rows: ${topRecords.length}`
    );

    console.log(
      '[weeklyArtistData] ==============================='
    );

    if (songs.length === 0) {
      throw new Error(
        'SONGS sheet returned zero usable songs.'
      );
    }

    if (hot100.length === 0) {
      throw new Error(
        'HOT 100 sheet returned zero usable rows.'
      );
    }

    if (artistRecords.length === 0) {
      throw new Error(
        'ARTISTS sheet returned zero usable artists.'
      );
    }

    /* =====================================================
     * OFFICIAL ARTIST MAP
     * =================================================== */

    const officialArtistMap =
      new Map<
        string,
        {
          name: string;
          artwork?: string;
        }
      >();

    for (const record of artistRecords) {
      officialArtistMap.set(
        normalize(record.artist),
        {
          name: record.artist,
          artwork: record.artwork,
        }
      );
    }

    /* =====================================================
     * SONG LOOKUP
     * =================================================== */

    const songMap =
      new Map<string, SongRecord>();

    for (const song of songs) {
      songMap.set(
        songKey(
          song.title,
          song.artistCredit
        ),
        song
      );
    }

    console.log(
      `[weeklyArtistData] Song lookup keys: ${songMap.size}`
    );

    /* =====================================================
     * GROUP HOT 100 BY WEEK
     * =================================================== */

    const groupedRows:
      Record<string, Hot100Row[]> = {};

    for (const row of hot100) {
      if (!groupedRows[row.week]) {
        groupedRows[row.week] = [];
      }

      groupedRows[row.week].push(row);
    }

    /* =====================================================
     * AVAILABLE CHART WEEKS
     * =================================================== */

    const availableWeeks =
      Array.from(
        new Set([
          ...Object.keys(groupedRows),
          ...topRecords.map(
            (row) => row.week
          ),
        ])
      ).sort(
        (a, b) =>
          parseDate(b) - parseDate(a)
      );

    console.log(
      `[weeklyArtistData] Available weeks: ${availableWeeks.length}`
    );

    if (availableWeeks.length === 0) {
      throw new Error(
        'No valid chart weeks were found.'
      );
    }

    /* =====================================================
     * SELECT WEEK
     * =================================================== */

    const week =
      selectedWeek &&
      availableWeeks.includes(selectedWeek)
        ? selectedWeek
        : availableWeeks[0];

    console.log(
      `[weeklyArtistData] Selected week: ${week}`
    );

    /* =====================================================
     * BUILD ARTIST HISTORY
     * =================================================== */

    const artistHistory:
      Record<
        string,
        Record<string, ArtistWeekData>
      > = {};

    let matchedHot100Rows = 0;
    let unmatchedHot100Rows = 0;

    /* =====================================================
     * ADD HOT 100 ENTRIES
     *
     * All individually credited artists receive
     * the full points of each song.
     * =================================================== */

    for (const row of hot100) {
      const song = songMap.get(
        songKey(
          row.title,
          row.artistCredit
        )
      );

      if (!song) {
        unmatchedHot100Rows++;
        continue;
      }

      matchedHot100Rows++;

      for (const artist of song.artists) {
        const key = normalize(artist);

        if (!artistHistory[key]) {
          artistHistory[key] = {};
        }

        if (!artistHistory[key][row.week]) {
          artistHistory[key][row.week] = {
            artist,
            songs: [],
            albums: [],
          };
        }

        artistHistory[key][row.week]
          .songs.push(row);
      }
    }

    console.log(
      `[weeklyArtistData] Matched Hot 100 rows: ${matchedHot100Rows}`
    );

    console.log(
      `[weeklyArtistData] Unmatched Hot 100 rows: ${unmatchedHot100Rows}`
    );

    /* =====================================================
     * ADD TOP RECORDS ENTRIES
     * =================================================== */

    for (const row of topRecords) {
      for (const artist of row.artists) {
        const key = normalize(artist);

        if (!artistHistory[key]) {
          artistHistory[key] = {};
        }

        if (!artistHistory[key][row.week]) {
          artistHistory[key][row.week] = {
            artist,
            songs: [],
            albums: [],
          };
        }

        artistHistory[key][row.week]
          .albums.push({
            rank: row.rank,
            title: row.title,
            units: row.units,
          });
      }
    }

    console.log(
      `[weeklyArtistData] Artists with calculated history: ${
        Object.keys(artistHistory).length
      }`
    );

    /* =====================================================
     * CHRONOLOGICAL ORDER
     *
     * Oldest week first for historical calculations.
     * =================================================== */

    const chronologicalWeeks =
      [...availableWeeks].sort(
        (a, b) =>
          parseDate(a) - parseDate(b)
      );

    const entriesByWeek:
      Record<string, WeeklyArtistEntry[]> = {};

    const artistChartHistory:
      Record<string, ArtistChartHistory> = {};

    /* =====================================================
     * BUILD EVERY WEEK
     * =================================================== */

    for (
      const currentWeek of chronologicalWeeks
    ) {
      const useNewScoring =
        usesNewMethodology(currentWeek);

      const chartLimit =
        getArtistChartLimit(currentWeek);

      const artistRows:
        ArtistScoreRow[] = [];

      /* ===================================================
       * COLLECT ELIGIBLE ARTISTS
       * ================================================= */

      for (
        const key of Object.keys(artistHistory)
      ) {
        /*
         * EXCLUDE SOUNDTRACK
         *
         * Applies to the entire Artist Chart history.
         * Does not remove albums from Top Records.
         * Does not affect other credited artists.
         */

        if (isExcludedArtist(key)) {
          continue;
        }

        const data =
          artistHistory[key][currentWeek];

        if (!data) {
          continue;
        }

        /* Best individual song position */

        const bestHot100Rank =
          data.songs.length > 0
            ? Math.min(
                ...data.songs.map(
                  (song) => song.rank
                )
              )
            : Number.POSITIVE_INFINITY;

        /* Best individual album position */

        const bestAlbumRank =
          data.albums.length > 0
            ? Math.min(
                ...data.albums.map(
                  (album) => album.rank
                )
              )
            : Number.POSITIVE_INFINITY;

        /* Raw Hot 100 points */

        const rawHot100Score =
          data.songs.reduce(
            (sum, song) =>
              sum + song.points,
            0
          );

        /* Weighted album points */

        const rawAlbumsScore =
          calculateWeightedAlbumScore(
            data.albums
          );

        /* Number one bonuses */

        const hasNumberOneSong =
          data.songs.some(
            (song) => song.rank === 1
          );

        const hasNumberOneAlbum =
          data.albums.some(
            (album) => album.rank === 1
          );

        const songNo1Bonus =
          useNewScoring && hasNumberOneSong
            ? NUMBER_ONE_SONG_BONUS
            : 0;

        const albumNo1Bonus =
          useNewScoring && hasNumberOneAlbum
            ? NUMBER_ONE_ALBUM_BONUS
            : 0;

        let finalScore = 0;

        /* =================================================
         * NEW SCORING METHODOLOGY
         *
         * Effective November 5, 2026
         *
         * Raw Hot 100 points
         * + Weighted album points
         * + Number one bonuses
         * =============================================== */

        if (useNewScoring) {
          const numberOneBonus =
            calculateNumberOneBonus(
              data.songs,
              data.albums
            );

          finalScore =
            rawHot100Score +
            rawAlbumsScore +
            numberOneBonus;
        } else {
          /* ===============================================
           * ORIGINAL SCORING METHODOLOGY
           * ============================================= */

          const albumPoints =
            data.albums.reduce(
              (sum, album) =>
                sum + album.units / 100 / 2,
              0
            );

          finalScore =
            rawHot100Score + albumPoints;
        }

        artistRows.push({
          artist: data.artist,
          points: finalScore,
          songs: data.songs,
          albums: data.albums,

          rawHot100Score,
          rawAlbumsScore,

          bestHot100Rank,
          bestAlbumRank,

          songNo1Bonus,
          albumNo1Bonus,
        });
      }

      /* ===================================================
       * RANKING AND TIEBREAKERS
       *
       * 1. Highest combined score
       * 2. Highest-charting Hot 100 song
       * 3. Highest-charting album under new methodology
       * ================================================= */

      artistRows.sort((a, b) => {
        if (
          Math.abs(
            b.points - a.points
          ) > 0.000001
        ) {
          return b.points - a.points;
        }

        if (
          a.bestHot100Rank !==
          b.bestHot100Rank
        ) {
          return (
            a.bestHot100Rank -
            b.bestHot100Rank
          );
        }

        if (useNewScoring) {
          return (
            a.bestAlbumRank -
            b.bestAlbumRank
          );
        }

        return 0;
      });

      /* ===================================================
       * APPLY HISTORICAL CHART SIZE
       *
       * Through August 18, 2022: Top 20
       * August 25, 2022 onward: Top 50
       *
       * Soundtrack has already been excluded.
       * ================================================= */

      const topArtists =
        artistRows.slice(0, chartLimit);

      /* ===================================================
       * ARTIST POINTS BREAKDOWN
       *
       * Displays the complete scoring table
       * in the terminal for the selected week.
       * ================================================= */

      if (
        useNewScoring &&
        currentWeek === week
      ) {
        const debugRows = topArtists.map(
          (artistRow, index) => ({
            Rank: index + 1,

            Artist: artistRow.artist,

            Hot100Songs:
              artistRow.songs.length,

            Hot100RawPoints:
              artistRow.rawHot100Score,

            Hot100Score: Number(
              artistRow.rawHot100Score
                .toFixed(2)
            ),

            Albums:
              artistRow.albums.length,

            AlbumUnits:
              artistRow.albums.reduce(
                (sum, album) =>
                  sum + album.units,
                0
              ),

            AlbumScore: Number(
              artistRow.rawAlbumsScore
                .toFixed(2)
            ),

            SongNo1Bonus:
              artistRow.songNo1Bonus,

            AlbumNo1Bonus:
              artistRow.albumNo1Bonus,

            Total: Number(
              artistRow.points.toFixed(2)
            ),
          })
        );

        console.log(
          '\n========================================'
        );

        console.log(
          `ARTIST POINTS BREAKDOWN: ${currentWeek}`
        );

        console.log(
          'NEW RAW HOT 100 + WEIGHTED ALBUM SYSTEM'
        );

        console.log(
          '========================================'
        );

        console.table(debugRows);
      }

      /* ===================================================
       * PREVIOUS WEEK
       * ================================================= */

      const previousIndex =
        chronologicalWeeks.indexOf(
          currentWeek
        ) - 1;

      const previousWeek =
        previousIndex >= 0
          ? chronologicalWeeks[previousIndex]
          : null;

      const previousEntries =
        previousWeek
          ? entriesByWeek[
              previousWeek
            ] ?? []
          : [];

      /* ===================================================
       * CHECK WHETHER POINTS ARE COMPARABLE
       *
       * Avoid comparing the original scoring system
       * against the new system during transition.
       * ================================================= */

      const canComparePreviousPoints =
        previousWeek !== null &&
        (
          usesNewMethodology(previousWeek) ===
          useNewScoring
        );

      /* ===================================================
       * CREATE OFFICIAL WEEKLY ENTRIES
       * ================================================= */

      const currentEntries:
        WeeklyArtistEntry[] = topArtists.map(
          (artistRow, index) => {
            const rank = index + 1;

            const key = normalize(
              artistRow.artist
            );

            /* Previous week's entry */

            const previousEntry =
              previousEntries.find(
                (entry) =>
                  normalize(entry.artist) === key
              );

            const lastWeekRank =
              previousEntry?.rank ?? null;

            /* Previous career history */

            const history =
              artistChartHistory[key];

            const hadPriorAppearance =
              Boolean(
                history &&
                history.weeks > 0
              );

            /* Peak position */

            const peak =
              history
                ? Math.min(
                    history.peak,
                    rank
                  )
                : rank;

            /* Weeks on Artist Chart */

            const weeks =
              history
                ? history.weeks + 1
                : 1;

            /* Weeks at number one */

            const weeksAtNumberOne =
              history
                ? history.weeksAtNumberOne +
                  (rank === 1 ? 1 : 0)
                : rank === 1
                  ? 1
                  : 0;

            /* Complete chart history */

            const chartHistory = [
              ...(history?.chartHistory ?? []),
              {
                week: currentWeek,
                rank,
              },
            ];

            /* Update artist history */

            artistChartHistory[key] = {
              peak,
              weeks,
              weeksAtNumberOne,
              chartHistory,
            };

            /* Official artist name and artwork */

            const officialArtist =
              officialArtistMap.get(key);

            /* Movement indicator */

            const movementIcon =
              getMovementIcon(
                rank,
                lastWeekRank,
                hadPriorAppearance
              );

            /* Comparable previous entry */

            const comparablePreviousEntry =
              canComparePreviousPoints
                ? previousEntry
                : undefined;

            /* Bullet indicator */

            const showBullet =
              getShowBullet(
                movementIcon,
                artistRow.points,
                comparablePreviousEntry
              );

            /* Final weekly entry */

            return {
              week: currentWeek,

              chartHistory,

              rank,

              artist:
                officialArtist?.name ??
                artistRow.artist,

              artwork:
                officialArtist?.artwork,

              points:
                artistRow.points,

              lastWeekRank,

              movementIcon,

              arrow: getArrow(
                rank,
                lastWeekRank
              ),

              showBullet,

              peakPosition: peak,

              weeksOnChart: weeks,

              songsOnChart:
                artistRow.songs.length,

              weeksAtNumberOne,
            };
          }
        );

      /* Save completed weekly chart */

      entriesByWeek[currentWeek] =
        currentEntries;
    }

    /* =====================================================
     * FINAL VALIDATION
     * =================================================== */

    const selectedEntries =
      entriesByWeek[week] ?? [];

    console.log(
      `[weeklyArtistData] Selected week entries: ${selectedEntries.length}`
    );

    console.log(
      `[weeklyArtistData] Chart limit: ${getArtistChartLimit(week)}`
    );

    console.log(
      `[weeklyArtistData] Excluded artists: ${
        Array.from(EXCLUDED_ARTISTS).join(', ')
      }`
    );

    if (selectedEntries.length === 0) {
      throw new Error(
        `Artist chart calculation completed, but no artists were available for ${week}.`
      );
    }

    console.log(
      `[weeklyArtistData] Methodology for ${week}: ${
        usesNewMethodology(week)
          ? 'NEW RAW HOT 100 + WEIGHTED ALBUM SYSTEM'
          : 'ORIGINAL POINTS SYSTEM'
      }`
    );

    /* =====================================================
     * RETURN WEEKLY ARTIST CHART
     * =================================================== */

    return {
      week,

      displayWeek:
        formatDateLabel(week),

      availableWeeks,

      entries:
        selectedEntries,

      entriesByWeek,
    };
  } catch (error) {
    console.error(
      '[weeklyArtistData] FAILED:',
      error
    );

    return empty;
  }
}