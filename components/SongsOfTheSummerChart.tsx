'use client';

import { useState } from 'react';
import { formatDateLabel } from '@/lib/chartData';

import type {
  SongsOfTheSummerSeason,
  SongsOfTheSummerEntry,
} from '@/lib/songsOfTheSummer';

interface SongsOfTheSummerChartProps {
  seasons: SongsOfTheSummerSeason[];
  selectedYear?: number;
  selectedWeek?: string;
}

function normalizeMovement(
  movement: string | undefined
): string {
  return String(movement ?? '').toLowerCase().trim();
}

function getMovementIcon(
  movement: string | undefined
): string {
  switch (normalizeMovement(movement)) {
    case 'debut':
      return 'debut.PNG';
    case 'reentry':
      return 'reentry.PNG';
    case 'down':
      return 'down.PNG';
    case 'nonmover':
      return 'non-move.PNG';
    case 'up':
    default:
      return 'up.PNG';
  }
}

function getSongKey(entry: {
  title: string;
  artist: string;
}): string {
  return `${entry.title.trim().toLowerCase()}|||${entry.artist
    .trim()
    .toLowerCase()}`;
}

export default function SongsOfTheSummerChart({
  seasons,
  selectedYear,
  selectedWeek,
}: SongsOfTheSummerChartProps) {
  const initialYear =
    selectedYear ?? seasons[0]?.year ?? 2026;

  const initialSeason =
    seasons.find((season) => season.year === initialYear) ??
    seasons[0];

  const [currentYear, setCurrentYear] = useState(
    initialSeason?.year ?? initialYear
  );

  const [currentWeek, setCurrentWeek] = useState(
    selectedWeek &&
      initialSeason?.weeks.includes(selectedWeek)
      ? selectedWeek
      : initialSeason?.weeks[initialSeason.weeks.length - 1] ?? ''
  );

  const [expandedHistory, setExpandedHistory] =
    useState<string | null>(null);

  const currentSeason =
    seasons.find((season) => season.year === currentYear) ??
    seasons[0];

  if (!currentSeason) {
    return (
      <section className="min-h-[60vh] bg-white">
        <div className="flex min-h-[300px] items-center justify-center px-6">
          <p className="text-center text-xs font-brown-regular uppercase tracking-[0.2em] text-black/40">
            NO SUMMER CHARTS AVAILABLE
          </p>
        </div>
      </section>
    );
  }

  const chronologicalWeeks = currentSeason.weeks;
  const availableWeeks = [...chronologicalWeeks].reverse();

  const validWeek = chronologicalWeeks.includes(currentWeek)
    ? currentWeek
    : chronologicalWeeks[chronologicalWeeks.length - 1];

  const selectedWeekIndex = availableWeeks.indexOf(validWeek);

  const olderWeek =
    selectedWeekIndex >= 0 &&
    selectedWeekIndex < availableWeeks.length - 1
      ? availableWeeks[selectedWeekIndex + 1]
      : null;

  const newerWeek =
    selectedWeekIndex > 0
      ? availableWeeks[selectedWeekIndex - 1]
      : null;

  const currentEntries =
    currentSeason.entriesByWeek[validWeek] ?? [];

  const displayedEntries = currentEntries;

  const handleYearChange = (year: number) => {
    const nextSeason = seasons.find(
      (season) => season.year === year
    );

    if (!nextSeason) return;

    setCurrentYear(year);
    setCurrentWeek(
      nextSeason.weeks[nextSeason.weeks.length - 1] ?? ''
    );
    setExpandedHistory(null);
  };

  const handleWeekChange = (week: string) => {
    setCurrentWeek(week);
    setExpandedHistory(null);
  };

  const handleShare = async () => {
    const shareUrl =
      `${window.location.origin}/song-of-the-summer?year=${currentSeason.year}&week=${encodeURIComponent(validWeek)}`;

    const shareTitle =
      `Elio Charts Songs of the Summer ${currentSeason.year}`;

    const shareText =
      `Songs of the Summer ${currentSeason.year} · ${formatDateLabel(validWeek)}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      }

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // User cancelled the native share dialog.
    }
  };

  return (
    <section className="space-y-0">

      {/* CHART TITLE */}

      <div className="bg-white px-4 py-5 text-center sm:px-6 sm:py-6">
        <h1 className="text-[2.8rem] font-brown-bold uppercase leading-[0.9] tracking-[-0.08em] text-black sm:text-[5rem] lg:text-[6rem]">
          SONGS OF THE SUMMER
        </h1>
      </div>

      {/* YEAR SELECTOR */}

      <div className="flex items-center justify-center gap-2 bg-white px-4 py-3">
        <button
          type="button"
          onClick={() => {
            const index = seasons.findIndex(
              (season) => season.year === currentSeason.year
            );
            if (index >= 0 && seasons[index + 1]) {
              handleYearChange(seasons[index + 1].year);
            }
          }}
          disabled={
            seasons.findIndex(
              (season) => season.year === currentSeason.year
            ) === seasons.length - 1
          }
          aria-label="Previous summer"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center border border-black/10 bg-white text-black transition-colors hover:border-[#0050FF] hover:text-[#0050FF] disabled:cursor-not-allowed disabled:opacity-25"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="m14.5 5-7 7 7 7" />
          </svg>
        </button>

        <select
          value={currentSeason.year}
          onChange={(event) =>
            handleYearChange(Number(event.target.value))
          }
          aria-label="Select summer year"
          className="min-w-[130px] cursor-pointer appearance-none rounded-none bg-black px-6 py-2.5 text-center text-sm font-brown-regular uppercase tracking-[0.2em] text-white outline-none"
        >
          {seasons.map((season) => (
            <option key={season.year} value={season.year}>
              {season.year}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            const index = seasons.findIndex(
              (season) => season.year === currentSeason.year
            );
            if (index > 0) {
              handleYearChange(seasons[index - 1].year);
            }
          }}
          disabled={
            seasons.findIndex(
              (season) => season.year === currentSeason.year
            ) <= 0
          }
          aria-label="Next summer"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center border border-black/10 bg-white text-black transition-colors hover:border-[#0050FF] hover:text-[#0050FF] disabled:cursor-not-allowed disabled:opacity-25"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="m9.5 5 7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* WEEK NAVIGATION */}

      <div className="flex items-center justify-center gap-2 bg-white px-4 py-3">
        <button
          type="button"
          onClick={() => olderWeek && handleWeekChange(olderWeek)}
          disabled={!olderWeek}
          aria-label="Previous week's chart"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center border border-black/10 bg-white text-black transition-colors hover:border-[#0050FF] hover:text-[#0050FF] disabled:cursor-not-allowed disabled:opacity-25"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="m14.5 5-7 7 7 7" />
          </svg>
        </button>

        <select
          value={validWeek}
          onChange={(event) => handleWeekChange(event.target.value)}
          aria-label="Select summer chart week"
          className="min-w-0 cursor-pointer appearance-none rounded-none bg-black px-4 py-2.5 text-center text-xs font-brown-regular uppercase tracking-[0.15em] text-white outline-none sm:px-5 sm:text-sm sm:tracking-[0.2em]"
        >
          {availableWeeks.map((week) => (
            <option key={week} value={week}>
              {formatDateLabel(week)}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => newerWeek && handleWeekChange(newerWeek)}
          disabled={!newerWeek}
          aria-label="Next week's chart"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center border border-black/10 bg-white text-black transition-colors hover:border-[#0050FF] hover:text-[#0050FF] disabled:cursor-not-allowed disabled:opacity-25"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="m9.5 5 7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* BLUE HEADER */}

      <div className="mx-auto max-w-[68rem] px-3 sm:px-6">
        <div className="relative flex w-full items-center justify-center bg-[#0050FF] px-4 py-3 sm:px-6">
          <a
            href="/"
            className="absolute left-4 text-xs font-brown-regular uppercase tracking-[0.18em] text-white transition-opacity hover:opacity-70 sm:left-6 sm:text-sm sm:tracking-[0.2em]"
          >
            &lt; HOME
          </a>

          <p className="ml-auto mr-10 max-w-[55%] text-right text-[0.55rem] font-brown-regular uppercase tracking-[0.1em] text-white sm:mx-auto sm:max-w-none sm:text-base sm:tracking-[0.2em]">
            PERSONAL CHARTS BY ELIO
          </p>

          <button
            type="button"
            onClick={handleShare}
            className="absolute right-3 flex items-center gap-1.5 text-white transition-opacity hover:opacity-70 sm:right-6 sm:gap-2"
            aria-label="Share this chart"
          >
            <span className="hidden text-[0.6rem] font-brown-regular uppercase tracking-[0.12em] sm:inline">
              SHARE
            </span>

            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 sm:h-6 sm:w-6">
              <circle cx="18" cy="5" r="2.5" />
              <circle cx="6" cy="12" r="2.5" />
              <circle cx="18" cy="19" r="2.5" />
              <path d="M8.2 10.8 15.8 6.2" />
              <path d="m8.2 13.2 7.6 4.6" />
            </svg>
          </button>
        </div>
      </div>

      {/* CHART CONTAINER */}

      <div className="mx-auto max-w-[68rem] px-3 sm:px-6">
        <div className="border border-black/10 bg-white shadow-[0_30px_80px_rgba(0,0,0,0.08)]">
          {displayedEntries.length > 0 ? (
            displayedEntries.map((entry: SongsOfTheSummerEntry) => {
              const historyKey = getSongKey(entry);
              const isHistoryExpanded = expandedHistory === historyKey;

              const showBullet =
                entry.movementIcon === 'debut' ||
                entry.movementIcon === 'reentry' ||
                (entry.points > entry.lastWeekPoints);

              return (
                <div
                  key={`${entry.rank}-${entry.title}-${entry.artist}`}
                  className="group border-y border-black/10 transition-colors duration-150 first:border-t-0 hover:border-[#0050FF]"
                >
                  {/* MOBILE ROW */}

                  <div className="sm:hidden">
                    <div className="relative flex w-full items-center">
                      <div className="flex h-[4.1rem] w-7 flex-shrink-0 flex-col overflow-hidden">
                        <div className="flex min-h-0 flex-1 items-center justify-center bg-black/10">
                          <img
                            src={`/icons/${getMovementIcon(entry.movementIcon)}`}
                            alt={entry.movementIcon}
                            className="h-6 w-6 object-contain"
                          />
                        </div>

                        <div className="flex min-h-0 flex-1 items-center justify-center bg-[#0050FF]">
                          {showBullet && (
                            <img
                              src="/icons/bullet.PNG"
                              alt="New or point increase"
                              className="h-6 w-6 object-contain"
                            />
                          )}
                        </div>
                      </div>

                      <div className="flex h-[4.1rem] w-7 flex-shrink-0 items-center justify-center">
                        <p className="m-0 text-[1.35rem] font-brown-bold leading-none text-black">
                          {entry.rank}
                        </p>
                      </div>

                      <div className="h-[4.1rem] w-[4.1rem] flex-shrink-0 overflow-hidden bg-black/5">
                        {entry.artwork ? (
                          <img
                            src={entry.artwork}
                            alt={`${entry.title} artwork`}
                            loading={entry.rank > 5 ? 'lazy' : 'eager'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[0.45rem] uppercase tracking-[0.15em] text-black/40">
                            ARTWORK
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 px-2 py-2 pr-1">
                        <p className="break-words text-[0.9rem] font-brown-bold leading-[1.08] text-black">
                          {entry.title}
                        </p>
                        <p className="mt-0.5 break-words text-[0.72rem] font-brown-regular leading-tight text-blue-600">
                          {entry.artist}
                        </p>
                      </div>

                      <div className="flex w-[4.2rem] flex-shrink-0 flex-col items-end justify-center py-1 pr-1">
                        <div className="flex w-full items-baseline justify-end gap-1 whitespace-nowrap">
                          <span className="text-[0.48rem] font-brown-regular uppercase leading-none text-black/40">
                            LW:
                          </span>
                          <span className="text-[0.68rem] font-brown-regular leading-none text-black/50">
                            {entry.lastWeekRank ?? '—'}
                          </span>
                        </div>

                        <div className="mt-1 flex w-full items-baseline justify-end gap-1 whitespace-nowrap">
                          <span className="text-[0.48rem] font-brown-regular uppercase leading-none text-black/40">
                            PEAK:
                          </span>
                          <span className="text-[0.68rem] font-brown-regular leading-none text-black/50">
                            {entry.peakPosition}
                          </span>
                        </div>

                        <div className="mt-1 flex w-full items-baseline justify-end gap-1 whitespace-nowrap">
                          <span className="text-[0.48rem] font-brown-regular uppercase leading-none text-black/40">
                            WEEKS:
                          </span>
                          <span className="text-[0.68rem] font-brown-regular leading-none text-black/50">
                            {entry.weeksOnChart}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistory(
                            isHistoryExpanded ? null : historyKey
                          )
                        }
                        className="flex h-[4.1rem] w-7 flex-shrink-0 items-center justify-center text-xl font-brown-regular leading-none text-black/40 transition hover:text-black/60"
                        aria-label={
                          isHistoryExpanded
                            ? 'Collapse chart history'
                            : 'Show chart history'
                        }
                      >
                        {isHistoryExpanded ? '−' : '+'}
                      </button>
                    </div>
                  </div>

                  {/* DESKTOP ROW */}

                  <div className="hidden sm:flex sm:flex-row sm:items-stretch">
                    <div className="relative flex flex-shrink-0 items-stretch">
                      <div className="pointer-events-none absolute right-full top-1/2 z-20 hidden -translate-y-1/2 pr-2 group-hover:block">
                        <div
                          className="relative bg-black px-2 py-3 shadow-md"
                          style={{
                            clipPath:
                              'polygon(0 0, calc(100% - 15px) 0, 100% 50%, calc(100% - 15px) 100%, 0 100%)',
                          }}
                        >
                          <div className="grid w-[155px] grid-cols-3 gap-2 text-center text-white">
                            <div className="flex min-w-0 flex-col items-center justify-center">
                              <p className="text-[0.52rem] font-brown-regular uppercase leading-tight tracking-[0.08em] text-white/70">
                                LAST<br />WEEK
                              </p>
                              <p className="mt-1 text-base font-brown-bold leading-none text-white">
                                {entry.lastWeekRank ?? '—'}
                              </p>
                            </div>

                            <div className="flex min-w-0 flex-col items-center justify-center">
                              <p className="text-[0.52rem] font-brown-regular uppercase leading-tight tracking-[0.08em] text-white/70">
                                PEAK<br />POSITION
                              </p>
                              <p className="mt-1 text-base font-brown-bold leading-none text-white">
                                {entry.peakPosition}
                              </p>
                            </div>

                            <div className="flex min-w-0 flex-col items-center justify-center">
                              <p className="text-[0.52rem] font-brown-regular uppercase leading-tight tracking-[0.08em] text-white/70">
                                WEEKS ON<br />CHART
                              </p>
                              <p className="mt-1 text-base font-brown-bold leading-none text-white">
                                {entry.weeksOnChart}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex w-12 flex-shrink-0 flex-col">
                        <div className="flex flex-1 items-center justify-center bg-black/10">
                          <img
                            src={`/icons/${getMovementIcon(entry.movementIcon)}`}
                            alt={entry.movementIcon}
                            className="h-12 w-12 object-contain"
                          />
                        </div>
                        <div className="flex flex-1 items-center justify-center bg-[#0050FF]">
                          {showBullet && (
                            <img
                              src="/icons/bullet.PNG"
                              alt="New or point increase"
                              className="h-12 w-12 object-contain"
                            />
                          )}
                        </div>
                      </div>

                      <div className="flex w-24 flex-shrink-0 items-center justify-center">
                        <p className="m-0 text-center text-[3rem] font-brown-bold leading-none text-black">
                          {entry.rank}
                        </p>
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-1 items-center gap-4 py-[3px]">
                      <div className="h-[7.8rem] w-[7.8rem] flex-shrink-0 overflow-hidden bg-black/5">
                        {entry.artwork ? (
                          <img
                            src={entry.artwork}
                            alt={`${entry.title} artwork`}
                            loading={entry.rank > 5 ? 'lazy' : 'eager'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.2em] text-black/40">
                            ARTWORK
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xl font-brown-bold leading-tight text-black sm:text-4xl">
                          {entry.title}
                        </p>
                        <p className="mt-1 text-xl font-brown-regular text-blue-600">
                          {entry.artist}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistory(
                            isHistoryExpanded ? null : historyKey
                          )
                        }
                        className="mr-3 flex h-10 w-10 flex-shrink-0 items-center justify-center self-center text-3xl font-brown-regular text-black/40 transition hover:text-black/60"
                        aria-label={
                          isHistoryExpanded
                            ? 'Collapse chart history'
                            : 'Show chart history'
                        }
                      >
                        {isHistoryExpanded ? '−' : '+'}
                      </button>
                    </div>
                  </div>

                  {/* CHART HISTORY */}

                  {isHistoryExpanded && (
                    <div className="border-t border-black/10 bg-white px-4 py-5 sm:px-8">
                      <p className="text-xs font-brown-regular uppercase tracking-[0.2em] text-black/50">
                        SUMMER CHART RUN
                      </p>

                      <p className="mt-1 text-lg font-brown-bold text-black">
                        {entry.title}
                      </p>

                      <p className="text-sm font-brown-regular text-blue-600">
                        {entry.artist}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {entry.chartHistory.map((point) => (
                          <div
                            key={`${point.week}-${point.rank}`}
                            className={`border px-3 py-2 text-center ${
                              point.week === validWeek
                                ? 'border-[#0050FF] bg-[#0050FF] text-white'
                                : 'border-black/10 bg-white text-black'
                            }`}
                          >
                            <p className="text-[0.55rem] font-brown-regular uppercase tracking-[0.1em]">
                              {formatDateLabel(point.week)}
                            </p>
                            <p className="mt-1 text-sm font-brown-bold">
                              #{point.rank}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="flex min-h-[220px] items-center justify-center px-6 text-center">
              <p className="text-xs font-brown-regular uppercase tracking-[0.18em] text-black/40">
                NO SONGS ON THIS CHART
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="h-20" />
    </section>
  );
}