
'use client';

import { useEffect, useMemo, useState } from 'react';
import Papa from 'papaparse';
import ThemeToggle from './ThemeToggle';

const ARTISTS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTo4WYmWMqXuJnp9n_CguacvkVIVBXvjs69acvAHAEWtqSfOqyf2N5w5vRiohp6y9I5WJpM5XzWrUlF/pub?gid=397544544&single=true&output=csv';

/* =========================================================
 * ARTIST CSV
 * ======================================================= */

function parseArtists(csv: string): string[] {
  const parsed = Papa.parse<string[]>(csv, {
    header: false,
    skipEmptyLines: true,
    dynamicTyping: false,
  });

  if (parsed.errors.length > 0) {
    console.warn('[SITE HEADER] CSV parsing warnings:', parsed.errors);
  }

  const rows = parsed.data;

  console.log(`[SITE HEADER] Artist CSV rows loaded: ${rows.length}`);

  const artists = rows
    .slice(2)
    .map((row) => row[0]?.replace(/^\uFEFF/, '').trim() ?? '')
    .filter((artist) => artist.length > 0);

  const uniqueArtists: string[] = [];
  const seen = new Set<string>();

  for (const artist of artists) {
    const normalized = normalizeArtist(artist);

    if (!normalized || seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);
    uniqueArtists.push(artist);
  }

  console.log(
    `[SITE HEADER] Artists parsed from Column A: ${uniqueArtists.length}`,
  );

  if (uniqueArtists.length > 0) {
    console.log('[SITE HEADER] First artists:', uniqueArtists.slice(0, 10));
  }

  return uniqueArtists;
}

/* =========================================================
 * NORMALIZATION
 * ======================================================= */

function normalizeArtist(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/* =========================================================
 * COMPONENT
 * ======================================================= */

export default function SiteHeader() {
  const [artists, setArtists] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [artistsLoading, setArtistsLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  /* =======================================================
   * LOAD ARTISTS
   * ===================================================== */

  useEffect(() => {
    let cancelled = false;

    async function loadArtists() {
      try {
        setArtistsLoading(true);

        console.log('[SITE HEADER] Loading artist list...');

        const response = await fetch(
          `${ARTISTS_CSV_URL}&_=${Date.now()}`,
          { cache: 'no-store' },
        );

        if (!response.ok) {
          throw new Error(`Artists request failed: ${response.status}`);
        }

        const csv = await response.text();

        if (!csv.trim()) {
          throw new Error('Artists CSV is empty');
        }

        console.log(
          `[SITE HEADER] Artist CSV received: ${csv.length} characters`,
        );

        const artistList = parseArtists(csv);

        if (!cancelled) {
          setArtists(artistList);
        }
      } catch (error) {
        console.error('[SITE HEADER] Failed to load artists:', error);

        if (!cancelled) {
          setArtists([]);
        }
      } finally {
        if (!cancelled) {
          setArtistsLoading(false);
        }
      }
    }

    void loadArtists();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =======================================================
   * FILTER + ALPHABETIZE SEARCH RESULTS
   * ===================================================== */

  const filteredArtists = useMemo(() => {
    const query = normalizeArtist(search);

    if (!query) {
      return [];
    }

    return artists
      .filter((artist) => normalizeArtist(artist).includes(query))
      .sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: 'base' }),
      )
      .slice(0, 20);
  }, [artists, search]);

  const showResults =
    searchOpen && search.trim().length > 0 && !artistsLoading;

  /* =======================================================
   * SEARCH RESULT LINK
   * ===================================================== */

  function artistHref(artist: string): string {
    return `/artists/${encodeURIComponent(artist)}`;
  }

  /* =======================================================
   * CLOSE MOBILE MENU
   * ===================================================== */

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  /* =======================================================
   * CLOSE SEARCH
   * ===================================================== */

  function closeSearch() {
    setSearchOpen(false);
    setSearch('');
  }

  /* =======================================================
   * SEARCH ICON
   * ===================================================== */

  function SearchIcon() {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16L21 21" strokeLinecap="round" />
      </svg>
    );
  }

  /* =======================================================
   * RENDER
   * ===================================================== */

  return (
    <nav className="sticky top-[var(--promo-banner-height,0px)] z-[100] bg-black">
      <div className="mx-auto flex min-h-[3.8rem] max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        {/* MOBILE MENU BUTTON */}

        <button
          type="button"
          aria-label={
            mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
          }
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="mr-3 flex h-8 w-8 shrink-0 flex-col items-center justify-center gap-[4px] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF] xl:hidden"
        >
          <span
            className={`block h-[1.5px] w-5 bg-current transition-transform duration-150 ${
              mobileMenuOpen ? 'translate-y-[5.5px] rotate-45' : ''
            }`}
          />
          <span
            className={`block h-[1.5px] w-5 bg-current transition-opacity duration-150 ${
              mobileMenuOpen ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <span
            className={`block h-[1.5px] w-5 bg-current transition-transform duration-150 ${
              mobileMenuOpen ? '-translate-y-[5.5px] -rotate-45' : ''
            }`}
          />
        </button>

        {/* ELIO CHARTS */}

        <a
          href="/"
          onClick={() => {
            closeMobileMenu();
            closeSearch();
          }}
          className="flex-shrink-0 font-brown-bold text-sm uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF] sm:text-base"
        >
          ELIO CHARTS
        </a>

        {/* DESKTOP NAVIGATION */}

        <div className="ml-auto hidden items-center gap-5 xl:flex">
          <a
            href="/weekly"
            className="font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
          >
            HOT 100
          </a>

          <a
            href="/features"
            className="font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
          >
            FEATURES
          </a>

          <a
            href="/albums"
            className="font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
          >
            TOP RECORDS
          </a>

          <a
            href="/artists"
            className="font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
          >
            ARTIST 50
          </a>

          <a
            href="/year-end"
            className="font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
          >
            YEAR-END
          </a>

          {/* DECADE-END DROPDOWN */}

          <div className="group relative">
            <a
              href="/decade-end"
              className="flex items-center gap-1 font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
            >
              DECADE-END
              <svg
                viewBox="0 0 10 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                className="h-[5px] w-[9px] transition-transform duration-150 group-hover:rotate-180"
                aria-hidden="true"
              >
                <path
                  d="M1 1L5 5L9 1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>

            <div className="invisible absolute left-1/2 top-full z-[120] w-48 -translate-x-1/2 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100">
              <div className="border border-white/10 bg-black shadow-xl">
                <div className="border-b border-white/10 px-4 py-2.5">
                  <span className="font-brown-bold text-[0.65rem] uppercase tracking-[0.1em] text-white">
                    Official List
                  </span>
                </div>

                <a
                  href="/decade-end/2010s"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  2010s
                </a>

                <a
                  href="/decade-end/2020s"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  2020s
                </a>

                <a
                  href="/decade-end/breakdown"
                  className="block px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  BREAKDOWN LIST
                </a>
              </div>
            </div>
          </div>

          {/* GREATEST OF ALL TIME DROPDOWN */}

          <div className="group relative">
            <a
              href="/goat"
              className="flex items-center gap-1 font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
            >
              GREATEST OF ALL TIME
              <svg
                viewBox="0 0 10 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                className="h-[5px] w-[9px] transition-transform duration-150 group-hover:rotate-180"
                aria-hidden="true"
              >
                <path
                  d="M1 1L5 5L9 1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>

            <div className="invisible absolute left-1/2 top-full z-[120] w-56 -translate-x-1/2 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100">
              <div className="border border-white/10 bg-black shadow-xl">
                <div className="border-b border-white/10 px-4 py-2.5">
                  <span className="font-brown-bold text-[0.65rem] uppercase tracking-[0.1em] text-white">
                    Official List
                  </span>
                </div>

                <a
                  href="/goat/all-time-artists"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  Artists
                </a>

                <a
                  href="/goat/artists"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  Hot 100 Artists
                </a>

                <a
                  href="/goat"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  Hot 100 Songs
                </a>

                <a
                  href="/goat/top-records-artists"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  Top Records Artists
                </a>

                <a
                  href="/goat/top-records"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  Top Records
                </a>

                <a
                  href="/goat/filipino"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  Filipino Songs
                </a>

                <a
                  href="/goat/no-2"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  No. 2 Songs
                </a>

                <a
                  href="/goat/female"
                  className="block border-b border-white/10 px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  Female Songs
                </a>

                <a
                  href="/goat/songs-of-the-summer"
                  className="block px-4 py-2.5 font-brown-regular text-xs text-white transition-colors duration-150 hover:bg-[#0050FF] hover:text-white"
                >
                  Songs of the Summer
                </a>
              </div>
            </div>
          </div>

          {/* AWARDS */}

          <a
            href="/awards"
            className="font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
          >
            AWARDS
          </a>

          {/* RECORDS */}

          <a
            href="/records"
            className="font-brown-regular text-xs uppercase tracking-[0.08em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
          >
            RECORDS
          </a>

          {/* DESKTOP SEARCH BUTTON */}

          <div className="relative ml-1">
            <button
              type="button"
              aria-label="Search artists"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((open) => !open)}
              className="flex h-8 w-8 items-center justify-center border border-white/60 bg-black text-white transition-colors duration-150 hover:border-[#0050FF] hover:text-[#0050FF] active:border-[#0050FF] active:text-[#0050FF]"
            >
              <SearchIcon />
            </button>

            {searchOpen && (
              <div className="absolute right-0 top-full z-[110] mt-1 w-52">
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="SEARCH ARTIST"
                  autoComplete="off"
                  autoFocus
                  className="h-8 w-full border border-black/20 bg-white px-3 font-brown-regular text-[0.65rem] uppercase tracking-[0.08em] text-black outline-none placeholder:text-black/40 focus:border-[#0050FF]"
                />

                {showResults && (
                  <div className="mt-1 max-h-80 overflow-y-auto border border-black/10 bg-white shadow-lg">
                    {filteredArtists.length > 0 ? (
                      filteredArtists.map((artist) => (
                        <a
                          key={artist}
                          href={artistHref(artist)}
                          onClick={closeSearch}
                          className="block border-b border-black/10 px-3 py-2 text-left font-brown-regular text-xs text-black transition-colors duration-150 hover:bg-[#0050FF] hover:text-white active:bg-[#0050FF] active:text-white last:border-b-0"
                        >
                          {artist}
                        </a>
                      ))
                    ) : (
                      <div className="px-3 py-3">
                        <p className="font-brown-regular text-xs uppercase tracking-[0.12em] text-black/50">
                          NO ARTISTS FOUND
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* DESKTOP DARK MODE TOGGLE */}

          <ThemeToggle />
        </div>

        {/* MOBILE SEARCH BUTTON */}

        <div className="relative ml-auto xl:hidden">
          <button
            type="button"
            aria-label="Search artists"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
            className="flex h-8 w-8 items-center justify-center border border-white/60 bg-black text-white transition-colors duration-150 hover:border-[#0050FF] hover:text-[#0050FF] active:border-[#0050FF] active:text-[#0050FF] sm:h-9 sm:w-9"
          >
            <SearchIcon />
          </button>

          {searchOpen && (
            <div className="absolute right-0 top-full z-[110] mt-1 w-52 sm:w-60">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="SEARCH ARTIST"
                autoComplete="off"
                autoFocus
                className="h-8 w-full border border-black/20 bg-white px-3 font-brown-regular text-[0.65rem] uppercase tracking-[0.08em] text-black outline-none placeholder:text-black/40 focus:border-[#0050FF] sm:h-9 sm:text-xs"
              />

              {showResults && (
                <div className="mt-1 max-h-72 overflow-y-auto border border-black/10 bg-white shadow-lg">
                  {filteredArtists.length > 0 ? (
                    filteredArtists.map((artist) => (
                      <a
                        key={artist}
                        href={artistHref(artist)}
                        onClick={closeSearch}
                        className="block border-b border-black/10 px-3 py-2 text-left font-brown-regular text-xs text-black transition-colors duration-150 hover:bg-[#0050FF] hover:text-white active:bg-[#0050FF] active:text-white last:border-b-0"
                      >
                        {artist}
                      </a>
                    ))
                  ) : (
                    <div className="px-3 py-3">
                      <p className="font-brown-regular text-xs uppercase tracking-[0.12em] text-black/50">
                        NO ARTISTS FOUND
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* MOBILE DARK MODE TOGGLE */}

        <div className="ml-2 xl:hidden">
          <ThemeToggle />
        </div>
      </div>

      {/* MOBILE NAVIGATION MENU */}

      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-black xl:hidden">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
            <div className="flex flex-col">
              <a
                href="/weekly"
                onClick={closeMobileMenu}
                className="border-b border-white/10 py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
              >
                HOT 100
              </a>

              <a
                href="/features"
                onClick={closeMobileMenu}
                className="border-b border-white/10 py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
              >
                FEATURES
              </a>

              <a
                href="/albums"
                onClick={closeMobileMenu}
                className="border-b border-white/10 py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
              >
                TOP RECORDS
              </a>

              <a
                href="/artists"
                onClick={closeMobileMenu}
                className="border-b border-white/10 py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
              >
                ARTIST 50
              </a>

              <a
                href="/year-end"
                onClick={closeMobileMenu}
                className="border-b border-white/10 py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
              >
                YEAR-END
              </a>

              {/* MOBILE DECADE-END */}

              <div className="border-b border-white/10">
                <div className="py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white">
                  DECADE-END
                </div>

                <div className="pb-3 pl-4">
                  <div className="mb-2 font-brown-bold text-[0.65rem] uppercase tracking-[0.1em] text-white/60">
                    Official List
                  </div>

                  <a
                    href="/decade-end/2010s"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    2010s
                  </a>

                  <a
                    href="/decade-end/2020s"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    2020s
                  </a>

                  <a
                    href="/decade-end/breakdown"
                    onClick={closeMobileMenu}
                    className="block pt-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    BREAKDOWN LIST
                  </a>
                </div>
              </div>

              {/* MOBILE GREATEST OF ALL TIME */}

              <div className="border-b border-white/10">
                <div className="py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white">
                  GREATEST OF ALL TIME
                </div>

                <div className="pb-3 pl-4">
                  <div className="mb-2 font-brown-bold text-[0.65rem] uppercase tracking-[0.1em] text-white/60">
                    Official List
                  </div>

                  <a
                    href="/goat/all-time-artists"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    Greatest of All-Time Artists
                  </a>

                  <a
                    href="/goat/artists"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    Hot 100 Artists
                  </a>

                  <a
                    href="/goat"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    Hot 100 Songs
                  </a>

                  <a
                    href="/goat/top-records-artists"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    Top Records Artists
                  </a>

                  <a
                    href="/goat/top-records"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    Top Records
                  </a>

                  <a
                    href="/goat/filipino"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    Filipino Songs
                  </a>

                  <a
                    href="/goat/no-2"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    No. 2 Songs
                  </a>

                  <a
                    href="/goat/female"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    Female Songs
                  </a>

                  <a
                    href="/goat/songs-of-the-summer"
                    onClick={closeMobileMenu}
                    className="block py-2 font-brown-regular text-xs text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
                  >
                    Songs of the Summer
                  </a>
                </div>
              </div>

              {/* MOBILE AWARDS */}

              <a
                href="/awards"
                onClick={closeMobileMenu}
                className="border-b border-white/10 py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
              >
                AWARDS
              </a>

              {/* MOBILE RECORDS */}

              <a
                href="/records"
                onClick={closeMobileMenu}
                className="py-3 font-brown-regular text-xs uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:text-[#0050FF] active:text-[#0050FF]"
              >
                RECORDS
              </a>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
