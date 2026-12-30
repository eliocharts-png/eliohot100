'use client';

import { useMemo, useState } from 'react';
import { fetchWeeklyChartData } from '@/lib/chartData';

type WeeklyData = Awaited<ReturnType<typeof fetchWeeklyChartData>>;
const BODY = 'var(--font-crystal-book), sans-serif';
const HEAD = "'Crystal Ultra Condensed Bold', sans-serif";
const NUMBER = "'Crystal Expanded Extra Black', sans-serif";

function parseWeek(value: string): Date | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(value);
  if (!match) return null;
  const y = Number(match[3]);
  const year = y < 100 ? (y < 50 ? 2000 + y : 1900 + y) : y;
  const date = new Date(Date.UTC(year, Number(match[1]) - 1, Number(match[2])));
  return date.getUTCFullYear() === year && date.getUTCMonth() === Number(match[1]) - 1 && date.getUTCDate() === Number(match[2]) ? date : null;
}

export default function ChartBirthday({ weeklyData }: { weeklyData: WeeklyData | null }) {
  const [birthday, setBirthday] = useState('');
  const [showTopTen, setShowTopTen] = useState(false);
  const weeks = useMemo(() => (weeklyData?.availableWeeks ?? [])
    .map(week => ({ week, date: parseWeek(week) }))
    .filter((entry): entry is { week: string; date: Date } => entry.date !== null)
    .sort((a, b) => a.date.getTime() - b.date.getTime()), [weeklyData]);

  const selectedDate = birthday || (weeks.length ? weeks[weeks.length - 1].date.toISOString().slice(0, 10) : '');
  const result = useMemo(() => {
    if (!selectedDate || !weeklyData || !weeks.length) return null;
    const date = new Date(`${selectedDate}T00:00:00Z`);
    if (Number.isNaN(date.getTime())) return null;
    if (date < weeks[0].date) return { status: 'before' as const };
    const latest = weeks[weeks.length - 1];
    if (date.getTime() >= latest.date.getTime() + 7 * 86400000) return { status: 'unavailable' as const };
    let left = 0, right = weeks.length - 1;
    while (left < right) {
      const mid = Math.ceil((left + right) / 2);
      if (weeks[mid].date <= date) left = mid;
      else right = mid - 1;
    }
    const found = weeks[left];
    return { status: 'found' as const, week: found.week, entries: (weeklyData.entriesByWeek[found.week] ?? []).slice().sort((a, b) => Number(a.rank) - Number(b.rank)) };
  }, [selectedDate, weeklyData, weeks]);

  const songs = result?.status === 'found' ? result.entries : [];
  const shown = showTopTen ? songs.slice(0, 10) : songs.slice(0, 1);

  return (
    <section id="chart-birthday" data-glass="birthday" aria-labelledby="chart-birthday-title" className="w-full bg-[#0b0b0d] px-4 py-5 text-white sm:px-6 sm:py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-[#94b4ff]" style={{ fontFamily: BODY }}>ELIO CHARTS / THE ARCHIVES</p>
          <h2 id="chart-birthday-title" className="text-[clamp(2rem,5vw,3.3rem)] uppercase leading-none" style={{ fontFamily: HEAD }}>CHART <span className="text-[#0050FF]">BIRTHDAY.</span></h2>
          <p className="mt-2 text-xs leading-relaxed text-white/65 sm:text-sm" style={{ fontFamily: BODY }}>Discover which song was No. 1 on your birthday.</p>
        </div>
        <div className="w-full shrink-0 sm:w-[190px]">
          <label htmlFor="home-chart-birthday-date" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-white/60" style={{ fontFamily: BODY }}>SELECT A DATE</label>
          <input id="home-chart-birthday-date" type="date" value={selectedDate} onChange={e => { setBirthday(e.target.value); setShowTopTen(false); }} className="min-h-10 w-full rounded-none border border-white/30 bg-[#191a20] px-2.5 py-2 text-sm text-white [color-scheme:dark]" style={{ fontFamily: BODY }} />
        </div>
      </div>

      {!weeklyData && <p className="mt-4 text-sm text-white/60">Loading chart history…</p>}
      {result?.status === 'before' && <p className="mt-4 text-sm text-white/70">Elio Charts began January 7, 2010. Try a later date.</p>}
      {result?.status === 'unavailable' && <p className="mt-4 text-sm text-white/70">There is no chart available for that date yet.</p>}
      {result?.status === 'found' && (
        <div className="mt-4 border-t border-white/20 pt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] uppercase tracking-[0.12em] text-[#94b4ff]" style={{ fontFamily: BODY }}>CHART WEEK / {result.week}</p>
            <button type="button" onClick={() => setShowTopTen(v => !v)} className="text-[10px] uppercase tracking-[0.1em] text-white underline decoration-white/40 underline-offset-4 transition hover:text-[#94b4ff]" style={{ fontFamily: BODY }}>{showTopTen ? 'SHOW ONLY NO. 1' : 'VIEW THE TOP 10 →'}</button>
          </div>
          <div className="divide-y divide-white/10">
            {shown.map((song, index) => (
              <div key={`${song.rank}-${song.title}-${index}`} className="flex items-center gap-3 py-2">
                <span className="w-8 shrink-0 text-2xl text-[#84aaff]" style={{ fontFamily: NUMBER }}>{song.rank}</span>
                {song.artwork ? <img src={song.artwork} alt="" loading="lazy" className="h-12 w-12 shrink-0 object-cover" /> : <div className="h-12 w-12 shrink-0 bg-white/10" />}
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm leading-tight" style={{ fontFamily: BODY, fontWeight: 700 }}>{song.title}</p>
                  <p className="mt-0.5 break-words text-xs leading-tight text-white/65" style={{ fontFamily: BODY, fontWeight: 700 }}>{song.artist}</p>
                </div>
                {index === 0 && !showTopTen && <span className="hidden shrink-0 text-[10px] uppercase tracking-[0.1em] text-white/45 sm:block" style={{ fontFamily: BODY }}>NO. 1 SONG</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
