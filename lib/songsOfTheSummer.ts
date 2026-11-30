import {
  fetchWeeklyChartData,
  sheetSources,
} from '@/lib/chartData';

import type {
  WeeklyChartEntry,
  MovementIcon,
  ChartHistoryEntry,
} from '@/types';

export interface SongsOfTheSummerEntry
  extends WeeklyChartEntry {
  points: number;
  lastWeekPoints: number;
}

export interface SongsOfTheSummerSeason {
  year: number;
  startWeek: string;
  endWeek: string;
  weeks: string[];
  entries: SongsOfTheSummerEntry[];
  entriesByWeek: Record<string, SongsOfTheSummerEntry[]>;
}

const FIRST_YEAR = 2010;
const LAST_YEAR = 2026;
const SONGS_PER_SEASON = 20;

function parseChartDate(value: string): number {
  const [month, day, year] = value.split('/').map(Number);

  if (!month || !day || !year) return 0;

  const fullYear =
    year < 100
      ? year < 50
        ? 2000 + year
        : 1900 + year
      : year;

  return new Date(fullYear, month - 1, day).getTime();
}

function getSongKey(entry: {
  title: string;
  artist: string;
}): string {
  return `${entry.title.trim().toLowerCase()}|||${entry.artist
    .trim()
    .toLowerCase()}`;
}

interface SongTotal {
  title: string;
  artist: string;
  artwork?: string;
  points: number;
  bestHot100Rank: number;
}

interface HistoricalSongStats {
  chartHistoryBySong: Map<string, ChartHistoryEntry[]>;
  peakBySong: Map<string, number>;
  appearancesBySong: Map<string, number>;
}

function calculateSummer(
  year: number,
  weeks: string[],
  entriesByHot100Week: Record<string, WeeklyChartEntry[]>,
  historicalStats: HistoricalSongStats
): SongsOfTheSummerSeason {
  // Ranking points reset at the beginning of each summer.
  const cumulativeTotals = new Map<string, SongTotal>();

  // Last Week and movement are measured within this season only.
  let previousCumulativeTotals = new Map<string, number>();
  let previousSnapshot: SongsOfTheSummerEntry[] = [];

  const entriesByWeek: Record<
    string,
    SongsOfTheSummerEntry[]
  > = {};

  for (const week of weeks) {
    const weeklyEntries = entriesByHot100Week[week] ?? [];

    for (const entry of weeklyEntries) {
      const key = getSongKey(entry);
      const existing = cumulativeTotals.get(key);

      if (existing) {
        existing.points += entry.points ?? 0;
        existing.bestHot100Rank = Math.min(
          existing.bestHot100Rank,
          entry.rank
        );

        if (!existing.artwork && entry.artwork) {
          existing.artwork = entry.artwork;
        }
      } else {
        cumulativeTotals.set(key, {
          title: entry.title,
          artist: entry.artist,
          artwork: entry.artwork,
          points: entry.points ?? 0,
          bestHot100Rank: entry.rank,
        });
      }
    }

    const rankedSongs = Array.from(
      cumulativeTotals.entries()
    ).sort(([, a], [, b]) => {
      if (b.points !== a.points) {
        return b.points - a.points;
      }

      if (a.bestHot100Rank !== b.bestHot100Rank) {
        return a.bestHot100Rank - b.bestHot100Rank;
      }

      return a.title.localeCompare(b.title);
    });

    const topTwenty = rankedSongs.slice(0, SONGS_PER_SEASON);

    const currentSnapshot: SongsOfTheSummerEntry[] =
      topTwenty.map(([key, song], index) => {
        const rank = index + 1;

        const previousEntry = previousSnapshot.find(
          (entry) => getSongKey(entry) === key
        );

        const previousRank = previousEntry?.rank ?? null;

        // These records persist across seasons, so a returning
        // song carries its previous summer chart history with it.
        const history =
          historicalStats.chartHistoryBySong.get(key) ?? [];
        const hasAppearedBefore = history.length > 0;

        let movementIcon: MovementIcon;

        if (!hasAppearedBefore) {
          movementIcon = 'debut';
        } else if (previousRank === null) {
          movementIcon = 'reentry';
        } else if (rank < previousRank) {
          movementIcon = 'up';
        } else if (rank > previousRank) {
          movementIcon = 'down';
        } else {
          movementIcon = 'nonmover';
        }

        history.push({ week, rank });
        historicalStats.chartHistoryBySong.set(key, history);

        historicalStats.peakBySong.set(
          key,
          Math.min(
            historicalStats.peakBySong.get(key) ?? rank,
            rank
          )
        );

        historicalStats.appearancesBySong.set(
          key,
          (historicalStats.appearancesBySong.get(key) ?? 0) + 1
        );

        return {
          rank,
          title: song.title,
          artist: song.artist,
          artwork: song.artwork,
          week,
          points: song.points,
          lastWeekPoints: previousCumulativeTotals.get(key) ?? 0,
          lastWeekRank: previousRank,
          peakPosition:
            historicalStats.peakBySong.get(key) ?? rank,
          weeksOnChart:
            historicalStats.appearancesBySong.get(key) ?? 1,
          arrow:
            movementIcon === 'debut'
              ? 'NEW'
              : movementIcon === 'reentry'
                ? 'NEW'
                : movementIcon === 'up'
                  ? '▲'
                  : movementIcon === 'down'
                    ? '▼'
                    : '→',
          movementIcon,
          hasAnyPriorAppearance: hasAppearedBefore,
          chartHistory: [...history],
        };
      });

    entriesByWeek[week] = currentSnapshot;
    previousSnapshot = currentSnapshot;

    // Save every song's cumulative total, not just the Top 20.
    // This keeps point-change indicators accurate for songs
    // that enter the Top 20 after being outside it.
    previousCumulativeTotals = new Map<string, number>(
      Array.from(cumulativeTotals.entries()).map(
        ([key, song]): [string, number] => [key, song.points]
      )
    );
  }

  return {
    year,
    startWeek: weeks[0],
    endWeek: weeks[weeks.length - 1],
    weeks,
    entries: entriesByWeek[weeks[weeks.length - 1]] ?? [],
    entriesByWeek,
  };
}

export async function fetchSongsOfTheSummer(): Promise<
  SongsOfTheSummerSeason[]
> {
  const weeklySource = sheetSources.find(
    (source) => source.title === 'THE HOT 100'
  );

  if (!weeklySource) {
    throw new Error(
      'THE HOT 100 data source could not be found.'
    );
  }

  const payload = await fetchWeeklyChartData(
    weeklySource.csvUrl,
    undefined,
    weeklySource.title
  );

  const { availableWeeks, entriesByWeek } = payload;

  if (!availableWeeks || !entriesByWeek) {
    throw new Error(
      'Unable to retrieve the weekly Hot 100 archive.'
    );
  }

  const chronologicalWeeks = [...availableWeeks].sort(
    (a, b) => parseChartDate(a) - parseChartDate(b)
  );

  const historicalStats: HistoricalSongStats = {
    chartHistoryBySong: new Map(),
    peakBySong: new Map(),
    appearancesBySong: new Map(),
  };

  const seasons: SongsOfTheSummerSeason[] = [];

  // Process seasons chronologically so later summers inherit
  // each song's earlier peak, weeks, and chart history.
  for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
    const yearWeeks = chronologicalWeeks.filter((week) => {
      const date = new Date(parseChartDate(week));

      return (
        date.getFullYear() === year &&
        date.getMonth() >= 3 &&
        date.getMonth() <= 5
      );
    });

    if (yearWeeks.length === 0) continue;

    seasons.push(
      calculateSummer(
        year,
        yearWeeks,
        entriesByWeek,
        historicalStats
      )
    );
  }

  return seasons.sort((a, b) => b.year - a.year);
}