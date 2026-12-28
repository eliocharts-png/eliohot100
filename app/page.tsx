'use client';

import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import Papa from 'papaparse';

import ChartSection from '@/components/ChartSection';
import WeeklyHot100Articles from '@/components/WeeklyHot100Articles';

import {
  calculateRecurrentChart,
  fetchChartData,
  fetchWeeklyChartData,
  sheetSources,
} from '@/lib/chartData';

import {
  fetchSongsOfTheSummer,
  type SongsOfTheSummerSeason,
} from '@/lib/songsOfTheSummer';

import { fetchWeeklyArtistData } from '@/lib/weeklyArtistData';

import type { ChartEntry } from '@/types';

/* =========================================================
   CONSTANTS AND TYPES
========================================================= */

const ARTISTS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTo4WYmWMqXuJnp9n_CguacvkVIVBXvjs69acvAHAEWtqSfOqyf2N5w5vRiohp6y9I5WJpM5XzWrUlF/pub?gid=397544544&single=true&output=csv';

type ChartData = {
  title: string;
  href: string;
  entries: ChartEntry[];
};

type NumberOneArchiveSong = {
  title: string;
  artist: string;
  artwork?: string;
  firstNo1: string;
  lastNo1: string;
  totalWeeksAtNo1: number;
};

const GOAT_CHART_TITLES = [
  'Greatest of All-Time Artists',
  'Greatest of All-Time',
  'Greatest of All-Time Hot 100 Artists',
  'Greatest of All-Time Top Records',
  'Greatest of All-Time Top Records Artists',
  'Greatest of All-Time Filipino Songs',
  'Greatest of All-Time No. 2 Songs',
  'Greatest of All-Time Female Songs',
  'Greatest of All-Time Songs of the Summer',
];

function parseArtists(csv: string): string[] {
  const parsed = Papa.parse<string[]>(csv, {
    header: false,
    skipEmptyLines: true,
  });

  const artists = parsed.data
    .slice(2)
    .map((row) => row[0]?.trim() ?? '')
    .filter((artist) => artist.length > 0);

  return Array.from(new Set(artists));
}

function normalizeArtist(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getFallbackArtistImage(artistName: string): string {
  return (
    'https://ui-avatars.com/api/' +
    `?name=${encodeURIComponent(artistName)}` +
    '&size=600' +
    '&background=0050FF' +
    '&color=ffffff' +
    '&bold=true' +
    '&format=png'
  );
}

/* =========================================================
   HISTORY DROPDOWN
========================================================= */

function HistoryDropdown({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleClickOutside = () => {
      setOpen(false);
    };

    if (open) {
      window.addEventListener('click', handleClickOutside);
    }

    return () => {
      window.removeEventListener('click', handleClickOutside);
    };
  }, [open]);

  return (
    <div
      className="relative w-full"
      onClick={(event) => {
        event.stopPropagation();
      }}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex h-9 w-full items-center justify-center border border-[#0050FF] bg-black px-2 text-[#0050FF] outline-none sm:h-10 lg:h-11"
        style={{
          fontFamily: "'Crystal Ultra Condensed Bold', sans-serif",
          fontSize: 'clamp(1.15rem, 2vw, 1.65rem)',
          fontWeight: 700,
          letterSpacing: '0.04em',
          lineHeight: 1,
        }}
      >
        <span>{value}</span>

        <span
          className={`ml-2 text-[0.7em] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        >
          ▼
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 max-h-56 w-full overflow-y-auto border border-[#0050FF] bg-black">
          {options.map((option, index) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
              className={`block w-full px-2 py-2 text-center text-[#0050FF] transition-colors hover:bg-[#0050FF] hover:text-white ${
                index !== options.length - 1
                  ? 'border-b border-[#0050FF]/40'
                  : ''
              }`}
              style={{
                fontFamily:
                  "'Crystal Ultra Condensed Bold', sans-serif",
                fontSize: 'clamp(1.05rem, 1.7vw, 1.4rem)',
                fontWeight: 700,
                letterSpacing: '0.04em',
                lineHeight: 1,
              }}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SONGS OF THE SUMMER CAROUSEL
========================================================= */

function SongsOfTheSummerCarousel({
  seasons,
}: {
  seasons: SongsOfTheSummerSeason[];
}) {
  const [activeStartIndex, setActiveStartIndex] = useState(0);

  const summerSongs = useMemo(
    () =>
      seasons
        .filter((season) => {
          const year = Number(season.year);

          return (
            year >= 2010 &&
            year <= 2026 &&
            season.entries.length > 0
          );
        })
        .sort((a, b) => Number(b.year) - Number(a.year)),
    [seasons],
  );

  const maxStartIndex = Math.max(0, summerSongs.length - 5);

  const visibleSongs = summerSongs.slice(
    activeStartIndex,
    activeStartIndex + 5,
  );

  const showNextYears = () => {
    setActiveStartIndex((current) =>
      Math.min(current + 1, maxStartIndex),
    );
  };

  const showPreviousYears = () => {
    setActiveStartIndex((current) =>
      Math.max(current - 1, 0),
    );
  };

  if (summerSongs.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-[#0050FF] px-4 py-5 sm:px-6 sm:py-7">
      <div className="flex items-center justify-between gap-3">
        <h2
          className="text-white"
          style={{
            fontFamily:
              "'Crystal Ultra Condensed Bold', sans-serif",
            fontSize: 'clamp(1.7rem, 3.5vw, 3rem)',
            fontWeight: 700,
            letterSpacing: '0.045em',
            lineHeight: 1,
          }}
        >
          SONGS OF THE SUMMER
        </h2>

        <div className="flex shrink-0 items-center gap-1">
          {activeStartIndex > 0 && (
            <button
              type="button"
              onClick={showPreviousYears}
              aria-label="Show more recent Songs of the Summer winners"
              className="flex h-9 w-9 items-center justify-center text-white transition-transform hover:-translate-x-1 sm:h-11 sm:w-11"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6 sm:h-8 sm:w-8"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          )}

          {activeStartIndex < maxStartIndex && (
            <button
              type="button"
              onClick={showNextYears}
              aria-label="Show next Songs of the Summer years"
              className="flex h-9 w-9 items-center justify-center text-white transition-transform hover:translate-x-1 sm:h-11 sm:w-11"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6 sm:h-8 sm:w-8"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-5 gap-2 sm:mt-7 sm:gap-4">
        {visibleSongs.map((season) => {
          const winner = season.entries[0];

          return (
            <article key={season.year} className="min-w-0">
              <p
                className="mb-2 text-white"
                style={{
                  fontFamily:
                    "'Crystal Ultra Condensed Bold', sans-serif",
                  fontSize: 'clamp(1.25rem, 2.5vw, 2.25rem)',
                  fontWeight: 700,
                  letterSpacing: '0.045em',
                  lineHeight: 1,
                }}
              >
                {season.year}
              </p>

              <a
                href={`/songs-of-the-summer?year=${season.year}`}
                aria-label={`View the ${season.year} Songs of the Summer chart`}
                className="group block aspect-square w-full overflow-hidden bg-white/10"
              >
                {winner.artwork ? (
                  <img
                    src={winner.artwork}
                    alt={`${winner.title} by ${winner.artist} artwork`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <span className="text-center font-brown-regular text-[0.5rem] text-white/50 sm:text-xs">
                      NO ARTWORK
                    </span>
                  </div>
                )}
              </a>

              <p className="mt-2 break-words font-brown-bold text-[0.65rem] leading-tight text-white sm:mt-3 sm:text-base">
                {winner.title}
              </p>

              <p className="mt-1 break-words font-brown-regular text-[0.55rem] leading-tight text-white/75 sm:text-sm">
                {winner.artist}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* =========================================================
   BEYOND THE CHARTS — COLLECTIONS

   ADD FUTURE SPECIAL FEATURES HERE
========================================================= */

const collections = [
  {
    title: 'Inside the Hot 100',
    href: '/chart-beat/inside-the-hot-100.html',
    summary: '17 years. 886 weekly charts. 15 stories.',
    theme: 'blue',

    art: [
      '/chart-beat/inside-the-hot-100-images/Elio-01-runners-up-1.png',
      '/chart-beat/inside-the-hot-100-images/Elio-07-birds-3.png',
      '/chart-beat/inside-the-hot-100-images/Elio-03-chart-battles-2.png',
    ],
  },

  {
    title: 'Inside the GOAT',
    href: '/chart-beat/inside-the-goat.html',
    summary: '3,429 entries. 677 million points. 10 stories.',
    theme: 'black',

    art: [
      '/chart-beat/inside-the-goat-images/Elio-GOAT-01-summit-1.png',
      '/chart-beat/inside-the-goat-images/Elio-GOAT-10-before-billie-3.png',
      '/chart-beat/inside-the-goat-images/Elio-GOAT-08-bubble-2.png',
    ],
  },
];

/* =========================================================
   BEYOND THE CHARTS — CAROUSEL
========================================================= */

function BeyondTheCharts() {
  const [index, setIndex] = useState(0);

  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [reduced, setReduced] = useState(false);

  const touchStart = useRef<{
    x: number;
    y: number;
  } | null>(null);

  const suppressClick = useRef(false);

  const current = collections[index];

  /* REDUCED MOTION */

  useEffect(() => {
    const media = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    const sync = () => {
      setReduced(media.matches);
    };

    sync();

    media.addEventListener('change', sync);

    return () => {
      media.removeEventListener('change', sync);
    };
  }, []);

  /* AUTOMATIC ROTATION EVERY 8 SECONDS */

  useEffect(() => {
    if (
      paused ||
      hover ||
      reduced ||
      collections.length <= 1
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setIndex((currentIndex) =>
          (currentIndex + 1) % collections.length,
        );
      }
    }, 8000);

    return () => {
      window.clearInterval(timer);
    };
  }, [paused, hover, reduced]);

  /* MANUAL NAVIGATION */

  function selectCollection(nextIndex: number) {
    setPaused(true);

    setIndex(
      (nextIndex + collections.length) %
        collections.length,
    );
  }

  return (
    <section
      className="elio-special"
      data-theme={current.theme}
      aria-labelledby="elio-special-label"
      aria-roledescription="carousel"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') {
          setHover(true);
        }
      }}
      onPointerLeave={() => {
        setHover(false);
      }}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) {
          setPaused(true);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          selectCollection(index - 1);
        }

        if (event.key === 'ArrowRight') {
          event.preventDefault();
          selectCollection(index + 1);
        }
      }}
    >
      {/* SECTION HEADER */}

      <div className="es-controls">
        <h2 id="elio-special-label">
          BEYOND THE CHARTS
        </h2>

        <div className="es-arrows">
          {/* PAUSE / PLAY */}

          {!reduced && collections.length > 1 && (
            <button
              type="button"
              aria-label={
                paused
                  ? 'Resume rotation'
                  : 'Pause rotation'
              }
              onClick={() => {
                setPaused((value) => !value);
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d={
                    paused
                      ? 'M6 3L21 12L6 21Z'
                      : 'M5 4H10V20H5ZM14 4H19V20H14Z'
                  }
                />
              </svg>
            </button>
          )}

          {/* PREVIOUS */}

          <button
            type="button"
            aria-label="Previous collection"
            onClick={() => {
              selectCollection(index - 1);
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="26"
              height="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 18L9 12L15 6" />
            </svg>
          </button>

          {/* NEXT */}

          <button
            type="button"
            aria-label="Next collection"
            onClick={() => {
              selectCollection(index + 1);
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="26"
              height="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 18L15 12L9 6" />
            </svg>
          </button>
        </div>
      </div>

      {/* CLICKABLE COLLECTION SELECTORS */}

      <div className="es-picker">
        {collections.map((item, itemIndex) => (
          <button
            key={item.href}
            type="button"
            aria-pressed={index === itemIndex}
            onClick={() => {
              selectCollection(itemIndex);
            }}
          >
            {item.title}
          </button>
        ))}
      </div>

      {/* FEATURED ARTICLE */}

      <a
        href={current.href}
        aria-label={`Explore ${current.title}`}
        onTouchStart={(event) => {
          suppressClick.current = false;

          const touch = event.touches[0];

          touchStart.current =
            event.touches.length === 1
              ? {
                  x: touch.clientX,
                  y: touch.clientY,
                }
              : null;
        }}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
        onTouchEnd={(event) => {
          const from = touchStart.current;

          touchStart.current = null;

          if (!from || !event.changedTouches.length) {
            return;
          }

          const touch = event.changedTouches[0];

          const dx = touch.clientX - from.x;
          const dy = touch.clientY - from.y;

          if (
            Math.abs(dx) > 45 &&
            Math.abs(dx) > Math.abs(dy)
          ) {
            suppressClick.current = true;

            selectCollection(
              index + (dx < 0 ? 1 : -1),
            );
          }
        }}
        onPointerDown={() => {
          suppressClick.current = false;
        }}
        onClick={(event) => {
          if (event.detail && suppressClick.current) {
            event.preventDefault();
          }
        }}
      >
        <div
          key={current.href}
          className="es-body"
          aria-live={paused || reduced ? 'polite' : 'off'}
        >
          {/* ARTICLE TEXT */}

          <div className="es-copy">
            <h3>
              {current.title.toUpperCase()}
            </h3>

            <p>
              {current.summary}
            </p>

            <span className="es-button">
              Explore the collection

              <span aria-hidden="true">
                ↗
              </span>
            </span>
          </div>

          {/* ARTICLE GRAPHICS */}

          <div
            className="es-art"
            aria-hidden="true"
          >
            {current.art.map((src, artIndex) => (
              <span
                key={artIndex}
                style={{
                  backgroundImage: `url("${src}")`,
                }}
              />
            ))}
          </div>
        </div>
      </a>

      {/* BEYOND THE CHARTS STYLING */}

      <style>{`
        .elio-special {
          container-type: inline-size;
          position: relative;
          width: 100%;
          overflow: hidden;
          background: #0050FF;
          color: white;
          font-family:
            var(--font-crystal-book),
            system-ui,
            sans-serif;
        }

        .elio-special[data-theme="blue"] {
          background: #0050FF;
        }

        .elio-special[data-theme="black"] {
          background: #080808;
        }

        .elio-special .es-controls {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin: 0 clamp(18px, 3cqw, 38px);
          padding: 18px 0 12px;
          border-bottom: 1px solid rgba(255,255,255,0.45);
        }

        .elio-special h2 {
          font-family:
            'Crystal Ultra Condensed Bold',
            sans-serif;
          font-size: clamp(1.7rem, 3.5vw, 3rem);
          font-weight: 700;
          letter-spacing: 0.045em;
          line-height: 1;
          margin: 0;
          padding: 0;
          color: white;
        }

        .elio-special .es-arrows {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          gap: 2px;
        }

        .elio-special button {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          padding: 0;
          border: none;
          background: none;
          color: white;
          cursor: pointer;
        }

        .elio-special button:focus-visible {
          outline: 2px solid white;
          outline-offset: 2px;
        }

        .elio-special .es-arrows button {
          width: 40px;
          transition: background-color 200ms ease;
        }

        .elio-special .es-arrows button:hover {
          background: rgba(255,255,255,0.13);
        }

        .elio-special .es-picker {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 20px;
          margin: 0 clamp(18px, 3cqw, 38px);
          padding-top: 6px;
        }

        .elio-special .es-picker button {
          font-family:
            var(--font-crystal-extrabold),
            system-ui,
            sans-serif;
          font-weight: 800;
          font-size: 15px;
          letter-spacing: -0.025em;
          opacity: 0.65;
          border-bottom: 3px solid transparent;
          transition:
            opacity 200ms ease,
            border-color 200ms ease;
        }

        .elio-special .es-picker button:hover {
          opacity: 1;
        }

        .elio-special .es-picker button[aria-pressed="true"] {
          opacity: 1;
          border-bottom-color: white;
        }

        .elio-special a {
          display: block;
          padding: 0 clamp(18px, 3cqw, 38px)
            clamp(20px, 3cqw, 38px);
          color: inherit;
          text-decoration: none;
          overflow: hidden;
          touch-action: pan-y pinch-zoom;
        }

        .elio-special a:focus-visible {
          outline: 3px solid white;
          outline-offset: -7px;
        }

        .elio-special .es-body {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 3cqw 0 1cqw;
        }

        .elio-special .es-copy {
          width: 52%;
        }

        .elio-special .es-copy h3 {
          font-family:
            'Crystal Ultra Condensed Bold',
            sans-serif;
          font-size: 8cqw;
          font-weight: 700;
          letter-spacing: 0.01em;
          line-height: 0.95;
          margin: 0;
          color: white;
          text-wrap: balance;
        }

        .elio-special .es-copy p {
          font-family:
            var(--font-crystal-book),
            system-ui,
            sans-serif;
          margin: 16px 0 26px;
          font-size: clamp(16px, 1.95cqw, 25px);
          line-height: 1.35;
          color: white;
        }

        .elio-special .es-button {
          display: inline-flex;
          align-items: center;
          gap: 16px;
          padding: 12px 17px;
          background: white;
          color: #0050FF;
          font-family:
            var(--font-crystal-extrabold),
            system-ui,
            sans-serif;
          font-weight: 800;
          font-size: 15px;
          line-height: 1.2;
          transition:
            background-color 200ms ease,
            color 200ms ease;
        }

        .elio-special .es-button span {
          font-size: 21px;
          line-height: 1;
        }

        .elio-special a:hover .es-button {
          background: black;
          color: white;
        }

        .elio-special[data-theme="black"] a:hover .es-button {
          background: #0050FF;
          color: white;
        }

        .elio-special .es-art {
          width: 46%;
          position: relative;
          aspect-ratio: 1.58;
        }

        .elio-special .es-art span {
          position: absolute;
          width: 41%;
          aspect-ratio: 4 / 5;
          top: 12%;
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          box-shadow: 0 8px 18px rgba(0,0,0,0.30);
          outline: 1px solid rgba(255,255,255,0.38);
        }

        .elio-special .es-art span:nth-child(1) {
          left: 5%;
          transform: rotate(-10deg);
        }

        .elio-special .es-art span:nth-child(2) {
          right: 5%;
          transform: rotate(10deg);
        }

        .elio-special .es-art span:nth-child(3) {
          left: 29.5%;
          top: 3%;
        }

        @media (prefers-reduced-motion: no-preference) {
          .elio-special {
            transition: background-color 350ms ease;
          }

          .elio-special .es-body {
            animation: elioSpecialEnter 350ms ease both;
          }

          .elio-special .es-art span {
            transition: transform 350ms ease;
          }

          .elio-special a:hover .es-art span:nth-child(1) {
            transform: rotate(-13deg) translateX(-4%);
          }

          .elio-special a:hover .es-art span:nth-child(2) {
            transform: rotate(13deg) translateX(4%);
          }

          .elio-special a:hover .es-art span:nth-child(3) {
            transform: translateY(-4%);
          }
        }

        @keyframes elioSpecialEnter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @container (max-width: 680px) {
          .elio-special .es-controls {
            gap: 5px;
          }

          .elio-special h2 {
            font-size: clamp(20px, 5.6cqw, 27px);
          }

          .elio-special .es-arrows button {
            width: 34px;
          }

          .elio-special .es-picker {
            gap: 18px;
          }

          .elio-special .es-picker button {
            font-size: 14px;
          }

          .elio-special .es-body {
            flex-direction: column-reverse;
            text-align: center;
            gap: 22px;
            padding: 22px 0 10px;
          }

          .elio-special .es-art {
            width: min(98%, 380px);
          }

          .elio-special .es-copy {
            width: 100%;
          }

          .elio-special .es-copy h3 {
            font-size: clamp(36px, 11cqw, 58px);
          }

          .elio-special .es-copy p {
            margin: 12px 0 20px;
          }
        }
      `}</style>
    </section>
  );
}

/* =========================================================
   HOMEPAGE
========================================================= */

export default function HomePage() {
  const [charts, setCharts] = useState<ChartData[]>([]);
  const [artists, setArtists] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [artistsLoading, setArtistsLoading] = useState(true);
  const [chartsLoading, setChartsLoading] = useState(true);

  /* =========================================================
     TOP RECORDS ALBUM CHART PREVIEW
  ========================================================= */

  const [topRecords, setTopRecords] = useState<ChartEntry[]>([]);

  const [topRecordsLoading, setTopRecordsLoading] =
    useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadTopRecords() {
      try {
        setTopRecordsLoading(true);

        const response = await fetch('/api/albums');

        if (!response.ok) {
          throw new Error('Unable to load TOP RECORDS.');
        }

        const data = await response.json();

        if (!cancelled) {
          setTopRecords(data.entries ?? []);
        }
      } catch (error) {
        console.error('Failed to load TOP RECORDS:', error);

        if (!cancelled) {
          setTopRecords([]);
        }
      } finally {
        if (!cancelled) {
          setTopRecordsLoading(false);
        }
      }
    }

    void loadTopRecords();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =========================================================
     GOAT CHART ROTATION
  ========================================================= */

  const [activeGoatIndex, setActiveGoatIndex] = useState(0);

  const [goatTransitionKey, setGoatTransitionKey] =
    useState(0);

  /* =========================================================
     WEEKLY HOT 100 DATA
  ========================================================= */

  const [weeklyHot100Data, setWeeklyHot100Data] = useState<
    Awaited<ReturnType<typeof fetchWeeklyChartData>> | null
  >(null);

  /* =========================================================
     EVERY NO. 1 ARCHIVE
  ========================================================= */

  const [numberOneArchive, setNumberOneArchive] = useState<
    NumberOneArchiveSong[]
  >([]);

  useEffect(() => {
    async function loadNumberOneArchive() {
      try {
        const response = await fetch('/api/no1-history');

        if (!response.ok) {
          throw new Error('Failed to load No. 1 archive');
        }

        const data: { songs?: NumberOneArchiveSong[] } =
          await response.json();

        setNumberOneArchive(data.songs ?? []);
      } catch (error) {
        console.error('Failed to load No. 1 archive:', error);
      }
    }

    void loadNumberOneArchive();
  }, []);

  const latestNumberOneSongs = useMemo(
    () =>
      numberOneArchive
        .map((song, index) => ({
          ...song,
          ordinal: index + 1,
        }))
        .slice(-5)
        .reverse(),
    [numberOneArchive],
  );

  /* =========================================================
     SONGS OF THE SUMMER
  ========================================================= */

  const [summerSeasons, setSummerSeasons] = useState<
    SongsOfTheSummerSeason[]
  >([]);

  useEffect(() => {
    let cancelled = false;

    async function loadSummerSeasons() {
      try {
        const seasons = await fetchSongsOfTheSummer();

        if (!cancelled) {
          setSummerSeasons(seasons);
        }
      } catch (error) {
        console.error('Failed to load Songs of the Summer:', error);

        if (!cancelled) {
          setSummerSeasons([]);
        }
      }
    }

    void loadSummerSeasons();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =========================================================
     RECURRENT CHART
  ========================================================= */

  const recurrentChartData = useMemo(
    () =>
      weeklyHot100Data
        ? calculateRecurrentChart(weeklyHot100Data)
        : null,
    [weeklyHot100Data],
  );

  /* =========================================================
     WEEKLY ARTISTS
  ========================================================= */

  const [weeklyArtists, setWeeklyArtists] = useState<
    Awaited<ReturnType<typeof fetchWeeklyArtistData>> | null
  >(null);

  const [weeklyArtistsLoading, setWeeklyArtistsLoading] =
    useState(true);

  /* =========================================================
     THIS WEEK IN HISTORY
  ========================================================= */

  const historyYears = useMemo(() => {
    if (!weeklyHot100Data) {
      return [];
    }

    return Array.from(
      new Set(
        weeklyHot100Data.availableWeeks
          .map((week) => {
            const parts = week.split('/');

            if (parts.length !== 3) {
              return '';
            }

            const year = Number(parts[2]);

            if (Number.isNaN(year)) {
              return '';
            }

            return String(
              year < 50 ? 2000 + year : 1900 + year,
            );
          })
          .filter(Boolean),
      ),
    ).sort((a, b) => Number(b) - Number(a));
  }, [weeklyHot100Data]);

  const [historyYear, setHistoryYear] = useState('');

  const [historyPosition, setHistoryPosition] =
    useState('1');

  const [historyWeek, setHistoryWeek] = useState('');

  const getHistoricalWeek = (year: string) => {
    if (!weeklyHot100Data || !year) {
      return '';
    }

    const currentParts = weeklyHot100Data.week.split('/');

    if (currentParts.length !== 3) {
      return '';
    }

    const currentMonth = Number(currentParts[0]);
    const currentDay = Number(currentParts[1]);

    const matchingWeeks =
      weeklyHot100Data.availableWeeks.filter((week) => {
        const parts = week.split('/');

        if (parts.length !== 3) {
          return false;
        }

        const weekYear = Number(parts[2]);

        const fullYear =
          weekYear < 50
            ? 2000 + weekYear
            : 1900 + weekYear;

        return String(fullYear) === year;
      });

    if (matchingWeeks.length === 0) {
      return '';
    }

    let closestWeek = matchingWeeks[0];

    let closestDifference = Number.POSITIVE_INFINITY;

    for (const week of matchingWeeks) {
      const parts = week.split('/');

      const month = Number(parts[0]);
      const day = Number(parts[1]);

      const difference = Math.abs(
        month * 31 +
          day -
          (currentMonth * 31 + currentDay),
      );

      if (difference < closestDifference) {
        closestDifference = difference;
        closestWeek = week;
      }
    }

    return closestWeek;
  };

  useEffect(() => {
    if (historyYears.length === 0 || historyYear) {
      return;
    }

    const currentParts =
      weeklyHot100Data?.week?.split('/');

    const currentYear = currentParts?.[2];

    const fullCurrentYear = currentYear
      ? String(
          Number(currentYear) < 50
            ? 2000 + Number(currentYear)
            : 1900 + Number(currentYear),
        )
      : '';

    const initialYear =
      historyYears.includes(fullCurrentYear)
        ? fullCurrentYear
        : historyYears[0];

    setHistoryYear(initialYear);
    setHistoryWeek(getHistoricalWeek(initialYear));
  }, [historyYears, historyYear, weeklyHot100Data]);

  useEffect(() => {
    if (!historyYear) {
      return;
    }

    const newWeek = getHistoricalWeek(historyYear);

    setHistoryWeek(newWeek);
  }, [historyYear]);

  const historyEntries = useMemo(() => {
    if (!weeklyHot100Data || !historyWeek) {
      return [];
    }

    return (
      weeklyHot100Data.entriesByWeek[historyWeek] ?? []
    );
  }, [weeklyHot100Data, historyWeek]);

  useEffect(() => {
    if (historyEntries.length === 0) {
      return;
    }

    const positionExists = historyEntries.some(
      (entry) => String(entry.rank) === historyPosition,
    );

    if (!positionExists) {
      setHistoryPosition(String(historyEntries[0].rank));
    }
  }, [historyEntries, historyPosition]);

  const historyEntry =
    historyEntries.find(
      (entry) => String(entry.rank) === historyPosition,
    ) ??
    historyEntries[0] ??
    null;

  /* =========================================================
     LOAD CHARTS
  ========================================================= */

  useEffect(() => {
    async function loadCharts() {
      try {
        setChartsLoading(true);

        const results = await Promise.all(
          sheetSources.map(async (source) => {
            try {
              if (source.title === 'THE HOT 100') {
                const weeklyData =
                  await fetchWeeklyChartData(
                    source.csvUrl,
                  );

                setWeeklyHot100Data(weeklyData);

                return {
                  title: source.title,
                  href: source.href,
                  entries: weeklyData.entries,
                };
              }

              const entries = await fetchChartData(
                source.csvUrl,
                source.title,
              );

              return {
                title: source.title,
                href: source.href,
                entries,
              };
            } catch (error) {
              console.error(
                `Failed to load ${source.title}:`,
                error,
              );

              return {
                title: source.title,
                href: source.href,
                entries: [],
              };
            }
          }),
        );

        setCharts(results);
      } finally {
        setChartsLoading(false);
      }
    }

    void loadCharts();
  }, []);

  /* =========================================================
     GOAT CHARTS
  ========================================================= */

  const goatCharts = useMemo(
    () =>
      GOAT_CHART_TITLES
        .map((title) =>
          charts.find((chart) => chart.title === title),
        )
        .filter(
          (chart): chart is ChartData => Boolean(chart),
        ),
    [charts],
  );

  /* =========================================================
     ROTATE GOAT CHARTS EVERY 5 SECONDS
  ========================================================= */

  useEffect(() => {
    if (goatCharts.length <= 1) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveGoatIndex(
        (current) => (current + 1) % goatCharts.length,
      );

      setGoatTransitionKey((current) => current + 1);
    }, 5000);

    return () => {
      window.clearInterval(interval);
    };
  }, [goatCharts.length]);

  const activeGoatChart =
    goatCharts.length > 0
      ? goatCharts[activeGoatIndex % goatCharts.length]
      : null;

  /* =========================================================
     GOAT HEADER TITLES
  ========================================================= */

  const activeGoatHeaderTitle =
    activeGoatChart?.title ===
    'Greatest of All-Time Artists'
      ? 'ARTISTS'
      : activeGoatChart?.title ===
        'Greatest of All-Time'
        ? 'HOT 100 SONGS'
        : activeGoatChart?.title ===
          'Greatest of All-Time Hot 100 Artists'
          ? 'HOT 100 ARTISTS'
          : activeGoatChart?.title ===
            'Greatest of All-Time Top Records'
            ? 'TOP RECORDS'
            : activeGoatChart?.title ===
              'Greatest of All-Time Top Records Artists'
              ? 'TOP RECORDS ARTISTS'
              : activeGoatChart?.title ===
                'Greatest of All-Time Filipino Songs'
                ? 'FILIPINO SONGS'
                : activeGoatChart?.title ===
                  'Greatest of All-Time No. 2 Songs'
                  ? 'NO. 2 SONGS'
                  : activeGoatChart?.title ===
                    'Greatest of All-Time Songs of the Summer'
                    ? 'SONGS OF THE SUMMER'
                    : 'FEMALE SONGS';

  /* =========================================================
     LOAD ARTISTS FOR SEARCH
  ========================================================= */

  useEffect(() => {
    async function loadArtists() {
      try {
        setArtistsLoading(true);

        const response = await fetch(
          `${ARTISTS_CSV_URL}&_=artists-${Date.now()}`,
          {
            cache: 'no-store',
          },
        );

        if (!response.ok) {
          throw new Error(
            `Artists request failed: ${response.status}`,
          );
        }

        const csv = await response.text();

        if (!csv.trim()) {
          throw new Error('Artists CSV is empty');
        }

        const artistList = parseArtists(csv);

        setArtists(artistList);
      } catch (error) {
        console.error('Failed to load artists:', error);

        setArtists([]);
      } finally {
        setArtistsLoading(false);
      }
    }

    void loadArtists();
  }, []);

  /* =========================================================
     LOAD WEEKLY ARTIST CHART
  ========================================================= */

  useEffect(() => {
    async function loadWeeklyArtists() {
      try {
        setWeeklyArtistsLoading(true);

        const data = await fetchWeeklyArtistData();

        setWeeklyArtists(data);
      } catch (error) {
        console.error(
          'Failed to load weekly artist chart:',
          error,
        );

        setWeeklyArtists(null);
      } finally {
        setWeeklyArtistsLoading(false);
      }
    }

    void loadWeeklyArtists();
  }, []);

  /* =========================================================
     SEARCH RESULTS
  ========================================================= */

  const filteredArtists = useMemo(() => {
    const query = normalizeArtist(search);

    if (!query) {
      return [];
    }

    return artists
      .filter((artist) =>
        normalizeArtist(artist).includes(query),
      )
      .slice(0, 20);
  }, [artists, search]);

  void filteredArtists;
  void artistsLoading;
  void search;
  void setSearch;

  /* =========================================================
     TOP 3 ARTISTS OF THE WEEK
  ========================================================= */

  const topArtists =
    weeklyArtists?.entries?.slice(0, 3) ?? [];

  return (
    <main className="min-h-screen bg-white text-black">
      <div>
        <div className="mx-auto max-w-[1360px] px-3 sm:px-6">
          <div className="grid grid-cols-1 items-stretch gap-0 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">

            {/* TOP ARTISTS */}

            <aside className="hidden h-full lg:block">
              <div className="h-full min-h-full w-full bg-black px-6 pb-10 pt-8">
                <div className="homepage-sidebar-sticky sticky top-[4.5rem]">
                  <p className="text-center font-brown-bold text-xs uppercase tracking-[0.18em] text-white">
                    TOP ARTISTS
                  </p>

                  <p className="mt-1 text-center font-brown-regular text-[0.6rem] uppercase tracking-[0.14em] text-white/45">
                    THIS WEEK
                  </p>

                  <div className="mt-7">
                    {weeklyArtistsLoading ? (
                      <div className="space-y-8">
                        {Array.from({ length: 3 }).map(
                          (_, index) => (
                            <div
                              key={`artist-loading-${index}`}
                              className="flex flex-col items-center"
                            >
                              <div className="aspect-square w-full max-w-[150px] animate-pulse bg-white/10" />

                              <div className="mt-3 h-5 w-12 animate-pulse bg-white/10" />

                              <div className="mt-2 h-4 w-[80%] animate-pulse bg-white/10" />
                            </div>
                          ),
                        )}
                      </div>
                    ) : topArtists.length > 0 ? (
                      <div className="space-y-9">
                        {topArtists.map((entry, index) => {
                          const fallbackImage =
                            getFallbackArtistImage(
                              entry.artist,
                            );

                          const artistImage =
                            entry.artwork || fallbackImage;

                          return (
                            <div
                              key={`${entry.rank}-${entry.artist}-${index}`}
                              className="flex flex-col items-center text-center"
                            >
                              <div className="relative w-full max-w-[150px]">
                                <a
                                  href="/artists"
                                  aria-label={`View ${entry.artist}'s artist chart`}
                                  className="group block aspect-square w-full overflow-hidden bg-white/10"
                                >
                                  <img
                                    src={artistImage}
                                    alt={`${entry.artist} artist`}
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    onError={(event) => {
                                      const image =
                                        event.currentTarget;

                                      if (
                                        image.src !==
                                        fallbackImage
                                      ) {
                                        image.src =
                                          fallbackImage;
                                      }
                                    }}
                                  />
                                </a>

                                <div className="absolute left-1/2 top-full z-10 flex h-9 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-[#0050FF]">
                                  <p
                                    className="text-xl leading-none text-white"
                                    style={{
                                      fontFamily:
                                        "'Crystal Expanded Extra Black', sans-serif",
                                      fontWeight: 900,
                                    }}
                                  >
                                    {entry.rank}
                                  </p>
                                </div>
                              </div>

                              <a
                                href={`/artists/${encodeURIComponent(entry.artist)}`}
                                className="mt-7 max-w-[170px] break-words font-brown-bold text-sm leading-tight text-[#0050FF] transition-opacity hover:opacity-60"
                              >
                                {entry.artist}
                              </a>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-center font-brown-regular text-[0.6rem] uppercase tracking-[0.15em] text-white/40">
                        NO ARTIST DATA
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </aside>

            {/* RIGHT CONTENT */}

            <div className="min-w-0">

              {/* ELIO CHARTS TITLE */}

              <div className="pb-7 pt-6 sm:pb-10 sm:pt-9">
                <header className="text-center">
                  <h1 className="font-brown-bold text-[3.4rem] uppercase leading-[0.9] tracking-[-0.08em] text-black sm:text-[6rem] lg:text-[7rem]">
                    ELIO CHARTS
                  </h1>

                  <p className="mt-3 text-[0.58rem] font-brown-regular uppercase tracking-[0.14em] text-black/50 sm:text-sm sm:tracking-[0.2em]">
                    WEEKLY PERSONAL CHARTS
                  </p>
                </header>
              </div>

              {/* CHART SECTIONS */}

              {chartsLoading ? (
                <div className="space-y-9 sm:space-y-12">
                  {Array.from({ length: 3 }).map(
                    (_, sectionIndex) => (
                      <section
                        key={`chart-skeleton-section-${sectionIndex}`}
                        className="space-y-4 sm:space-y-6"
                      >
                        <div className="h-[3rem] w-full animate-pulse bg-black/10 sm:h-[4.5rem]" />

                        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 lg:grid-cols-5">
                          {Array.from({ length: 5 }).map(
                            (_, index) => (
                              <div
                                key={`chart-skeleton-${sectionIndex}-${index}`}
                                className={`min-w-0 ${
                                  index >= 3
                                    ? 'hidden lg:block'
                                    : ''
                                }`}
                              >
                                <div className="aspect-square w-full animate-pulse bg-black/10" />

                                <div className="mt-2 space-y-1.5 sm:mt-3">
                                  <div className="h-3 w-[85%] animate-pulse bg-black/10 sm:h-4" />

                                  <div className="h-2.5 w-[65%] animate-pulse bg-black/5 sm:h-3" />
                                </div>
                              </div>
                            ),
                          )}
                        </div>
                      </section>
                    ),
                  )}
                </div>
              ) : (
                <div className="space-y-9 sm:space-y-12">
                  {charts.map((chart) => {
                    if (
                      GOAT_CHART_TITLES.includes(
                        chart.title,
                      )
                    ) {
                      if (
                        chart.title !==
                        'Greatest of All-Time'
                      ) {
                        return null;
                      }

                      if (!activeGoatChart) {
                        return null;
                      }

                      return (
                        <div
                          key={`goat-rotation-${goatTransitionKey}`}
                          className="space-y-9 sm:space-y-12"
                        >
                          {/* GOAT SECTION */}

                          <div className="goat-blur-enter">
                            <ChartSection
                              title={activeGoatChart.title}
                              href={activeGoatChart.href}
                              entries={activeGoatChart.entries}
                              headerEyebrow="GREATEST OF ALL TIME"
                              headerTitle={activeGoatHeaderTitle}
                            />
                          </div>

                          {/* THIS WEEK IN HISTORY */}

                          <section className="w-full bg-black px-4 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-11">
                            <div className="mx-auto flex w-fit max-w-full items-center gap-3 sm:gap-4 lg:gap-5">
                              <span
                                className="shrink-0 text-[#0050FF]"
                                style={{
                                  fontFamily:
                                    "'Crystal Ultra Condensed Bold', sans-serif",
                                  fontSize:
                                    'clamp(1.65rem, 3vw, 3rem)',
                                  fontWeight: 700,
                                  letterSpacing: '0.08em',
                                  lineHeight: 0.9,
                                }}
                              >
                                THIS WEEK IN
                              </span>

                              <div className="w-[clamp(5.5rem,7vw,6.5rem)] shrink-0">
                                <HistoryDropdown
                                  value={historyYear}
                                  options={historyYears}
                                  onChange={setHistoryYear}
                                  ariaLabel="Select year"
                                />
                              </div>

                              <div className="w-[clamp(4rem,5vw,5rem)] shrink-0">
                                <HistoryDropdown
                                  value={historyPosition}
                                  options={historyEntries.map(
                                    (entry) =>
                                      String(entry.rank),
                                  )}
                                  onChange={
                                    setHistoryPosition
                                  }
                                  ariaLabel="Select chart position"
                                />
                              </div>

                              {historyEntry && (
                                <div className="w-[clamp(12rem,28vw,22rem)] min-w-0">
                                  <p className="truncate font-brown-bold text-base leading-none text-[#0050FF] sm:text-lg lg:text-xl">
                                    {historyEntry.title}
                                  </p>

                                  <p className="mt-1 truncate font-brown-regular text-xs leading-none text-[#0050FF] sm:text-sm lg:text-base">
                                    {historyEntry.artist}
                                  </p>
                                </div>
                              )}
                            </div>
                          </section>
                        </div>
                      );
                    }

                    return (
                      <Fragment key={chart.title}>
                        <ChartSection
                          title={chart.title}
                          href={chart.href}
                          entries={chart.entries}
                        />

                        {/* TOP RECORDS DIRECTLY BELOW THE HOT 100 */}

                        {chart.title === 'THE HOT 100' && (
                          <div className="mt-9 sm:mt-12">
                            <ChartSection
                              title="TOP RECORDS"
                              href="/albums"
                              entries={topRecords}
                              loading={topRecordsLoading}
                            />
                          </div>
                        )}
                      </Fragment>
                    );
                  })}

                  {/* RECURRENT CHARTS */}

                  {recurrentChartData &&
                    recurrentChartData.entries.length > 0 && (
                      <ChartSection
                        title="RECURRENT CHARTS"
                        href="/weekly/recurrent"
                        entries={
                          recurrentChartData.entries
                        }
                      />
                    )}

                  {/* SONGS OF THE SUMMER */}

                  {summerSeasons.length > 0 && (
                    <SongsOfTheSummerCarousel
                      seasons={summerSeasons}
                    />
                  )}

                  {/* EVERY NO. 1 ARCHIVE */}

                  {numberOneArchive.length > 0 && (
                    <section className="w-full bg-black px-4 py-5 sm:px-6 sm:py-7">
                      <div className="flex items-center justify-between gap-3">
                        <h2
                          className="text-[#0050FF]"
                          style={{
                            fontFamily:
                              "'Crystal Ultra Condensed Bold', sans-serif",
                            fontSize:
                              'clamp(1.7rem, 3.5vw, 3rem)',
                            fontWeight: 700,
                            letterSpacing: '0.045em',
                            lineHeight: 1,
                          }}
                        >
                          EVERY NO. 1 ARCHIVE
                        </h2>

                        <a
                          href="/no1-history"
                          aria-label="View every No. 1 song"
                          className="flex h-9 w-9 shrink-0 items-center justify-center text-[#0050FF] transition-transform hover:translate-x-1 sm:h-11 sm:w-11"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6 sm:h-8 sm:w-8"
                            aria-hidden="true"
                          >
                            <path d="m9 18 6-6-6-6" />
                          </svg>
                        </a>
                      </div>

                      <div className="mt-5 grid grid-cols-5 gap-2 sm:mt-7 sm:gap-4">
                        {latestNumberOneSongs.map((song) => {
                          const ordinal = song.ordinal;

                          const suffix =
                            ordinal % 100 >= 11 &&
                            ordinal % 100 <= 13
                              ? 'th'
                              : ordinal % 10 === 1
                                ? 'st'
                                : ordinal % 10 === 2
                                  ? 'nd'
                                  : ordinal % 10 === 3
                                    ? 'rd'
                                    : 'th';

                          return (
                            <a
                              key={`${song.title}-${song.artist}`}
                              href="/no1-history"
                              aria-label={`${ordinal}${suffix} No. 1: ${song.title} by ${song.artist}`}
                              className="group min-w-0"
                            >
                              <div className="aspect-square w-full overflow-hidden bg-white/10">
                                {song.artwork && (
                                  <img
                                    src={song.artwork}
                                    alt={`${song.title} artwork`}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                )}
                              </div>

                              <p className="mt-2 font-brown-bold text-sm leading-none text-[#0050FF] sm:mt-3 sm:text-lg">
                                {ordinal}
                                {suffix}
                              </p>

                              <p className="mt-1 line-clamp-2 font-brown-bold text-[0.65rem] leading-tight text-white sm:text-sm">
                                {song.title}
                              </p>

                              <p className="mt-1 line-clamp-1 font-brown-regular text-[0.6rem] leading-tight text-white/55 sm:text-xs">
                                {song.artist}
                              </p>
                            </a>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* CHART BEAT — THREE WEEKLY ARTICLES */}

                  {weeklyHot100Data && (
                    <WeeklyHot100Articles
                      weeklyData={weeklyHot100Data}
                    />
                  )}

                  {/* BEYOND THE CHARTS — SPECIAL FEATURES */}

                  <BeyondTheCharts />
                </div>
              )}

              <div className="h-10 sm:h-12" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}