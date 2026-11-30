
'use client';

import { useEffect, useState } from 'react';

import {
  fetchChartData,
  sheetSources,
} from '@/lib/chartData';

import type { ChartEntry } from '@/types';

export default function SongsOfTheSummerPage() {
  const [entries, setEntries] = useState<ChartEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSummerChart() {
      const summerSource = sheetSources.find(
        (source) =>
          source.title ===
          'Greatest of All-Time Songs of the Summer',
      );

      if (!summerSource) {
        setLoaded(true);
        return;
      }

      try {
        const summerEntries = await fetchChartData(
          summerSource.csvUrl,
          summerSource.title,
        );

        if (!cancelled) {
          setEntries(summerEntries);
          setLoaded(true);
        }
      } catch (error) {
        console.error(
          'Failed to load Songs of the Summer chart:',
          error,
        );

        if (!cancelled) {
          setLoaded(true);
        }
      }
    }

    void loadSummerChart();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="pt-[3.8rem]">
        {/* HEADER */}
        <div className="bg-white px-4 py-5 text-center sm:px-6 sm:py-6">
          <h1 className="text-[2.7rem] font-brown-bold uppercase leading-[0.9] tracking-[-0.08em] text-black sm:text-[5.5rem] lg:text-[7rem]">
            SONGS OF THE SUMMER
          </h1>
        </div>

        {/* BLUE BANNER */}
        <div className="mx-auto max-w-6xl px-3 sm:px-6">
          <div className="relative flex min-h-[2.75rem] items-center bg-[#0050FF] px-4 py-3 sm:px-6">
            {/* HOME BUTTON */}
            <a
              href="/"
              className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-brown-regular uppercase tracking-[0.18em] text-white transition-opacity hover:opacity-70 sm:left-6 sm:text-sm sm:tracking-[0.2em]"
            >
              &lt; HOME
            </a>

            {/* PERSONAL CHARTS */}
            <div className="ml-auto flex max-w-[65%] items-center justify-end gap-1.5 sm:mx-auto sm:max-w-none sm:justify-center sm:gap-2">
              <p className="text-right text-[0.58rem] font-brown-regular uppercase leading-tight tracking-[0.12em] text-white sm:text-base sm:tracking-[0.2em]">
                PERSONAL CHARTS BY ELIO
              </p>

              {/* INFO BUTTON + FLOATING POPUP */}
              <div
                className="relative flex-shrink-0"
                onMouseEnter={() => setShowInfo(true)}
                onMouseLeave={() => setShowInfo(false)}
              >
                <button
                  type="button"
                  onClick={() =>
                    setShowInfo((current) => !current)
                  }
                  className="flex h-5 w-5 items-center justify-center rounded-full border border-white/80 text-[0.7rem] font-brown-bold leading-none text-white transition hover:bg-white hover:text-[#0050FF]"
                  aria-label={
                    showInfo
                      ? 'Hide Songs of the Summer methodology'
                      : 'Show Songs of the Summer methodology'
                  }
                  aria-expanded={showInfo}
                >
                  i
                </button>

                {showInfo && (
                  <div className="absolute right-0 top-full z-[200] w-[18rem] pt-3 sm:right-1/2 sm:w-[32rem] sm:translate-x-1/2">
                    <div className="border border-black/10 bg-white px-5 py-5 text-center shadow-[0_18px_50px_rgba(0,0,0,0.2)] sm:px-7 sm:py-6">
                      <p className="text-[0.62rem] font-brown-bold uppercase tracking-[0.2em] text-black sm:text-xs">
                        GREATEST OF ALL-TIME SONGS OF THE SUMMER
                      </p>

                      <p className="mt-3 text-xs font-brown-regular leading-relaxed text-black/70 sm:text-sm">
                        <em>
                          Songs are ranked based on their accumulated
                          points during the summer chart seasons,
                          covering April through June. Weekly points
                          are adjusted using year-specific multipliers
                          to account for differences in chart
                          competition and performance across eras.
                        </em>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* LIST */}
        <div className="mx-auto max-w-6xl px-3 sm:px-6">
          <div className="border border-black/10 bg-white shadow-[0_30px_80px_rgba(0,0,0,0.08)]">
            {/* INITIAL LOADING */}
            {!loaded && (
              <div className="flex min-h-[300px] items-center justify-center">
                <p className="text-xs font-brown-regular uppercase tracking-[0.2em] text-black/50">
                  LOADING SONGS OF THE SUMMER
                </p>
              </div>
            )}

            {/* SUMMER ENTRIES */}
            {loaded &&
              entries.map((entry) => (
                <div
                  key={`${entry.rank}-${entry.title}-${entry.artist}`}
                  className="border-t border-black/10 first:border-t-0"
                >
                  <div className="flex items-center gap-1.5 px-3 py-3 sm:gap-6 sm:px-6">
                    {/* RANK */}
                    <div className="flex w-7 flex-shrink-0 items-center justify-center sm:w-20">
                      <p className="m-0 text-[1.35rem] font-brown-bold leading-none text-black sm:text-[3.5rem]">
                        {entry.rank}
                      </p>
                    </div>

                    {/* ARTWORK */}
                    <div className="h-[4.6rem] w-[4.6rem] flex-shrink-0 overflow-hidden bg-black/5 sm:h-[7.8rem] sm:w-[7.8rem]">
                      {entry.artwork ? (
                        <img
                          src={entry.artwork}
                          alt={`${entry.title} artwork`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[0.45rem] uppercase tracking-[0.2em] text-black/40">
                          ARTWORK
                        </div>
                      )}
                    </div>

                    {/* TITLE + ARTIST */}
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-[0.9rem] font-brown-bold leading-[1.08] text-black sm:text-4xl">
                        {entry.title}
                      </p>

                      <p className="mt-0.5 break-words text-[0.72rem] font-brown-regular leading-tight text-blue-600 sm:mt-1 sm:text-xl">
                        {entry.artist}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

            {/* EMPTY STATE */}
            {loaded && entries.length === 0 && (
              <div className="flex min-h-[300px] items-center justify-center">
                <p className="text-xs font-brown-regular uppercase tracking-[0.2em] text-black/50">
                  NO SONGS OF THE SUMMER DATA AVAILABLE
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="h-12" />
      </div>
    </main>
  );
}
