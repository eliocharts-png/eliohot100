
'use client';

import { useEffect, useState } from 'react';

const BLUE = '#0050FF';

const chartData = [
  { rank: 10, title: 'Song Title', artist: 'Artist Name' },
  { rank: 9, title: 'Song Title', artist: 'Artist Name' },
  { rank: 8, title: 'Song Title', artist: 'Artist Name' },
  { rank: 7, title: 'Song Title', artist: 'Artist Name' },
  { rank: 6, title: 'Song Title', artist: 'Artist Name' },
  { rank: 5, title: 'Song Title', artist: 'Artist Name' },
  { rank: 4, title: 'Song Title', artist: 'Artist Name' },
  { rank: 3, title: 'Song Title', artist: 'Artist Name' },
  { rank: 2, title: 'Song Title', artist: 'Artist Name' },
  { rank: 1, title: 'Song Title', artist: 'Artist Name' },
];

export default function Hot100Reveal() {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;

    const timer = setInterval(() => {
      setCurrent((previous) => {
        if (previous >= chartData.length - 1) {
          setPlaying(false);
          return previous;
        }
        return previous + 1;
      });
    }, 2500);

    return () => clearInterval(timer);
  }, [playing]);

  const entry = chartData[current];

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-4xl text-center">
        <p className="text-sm tracking-[0.4em] font-bold mb-4" style={{ color: BLUE }}>
          ELIO CHARTS PRESENTS
        </p>

        <h1 className="text-5xl md:text-7xl font-black mb-3">
          THE HOT 100
        </h1>

        <p className="text-sm tracking-widest text-gray-400 mb-16">
          WEEKLY CHART REVEAL
        </p>

        <div
          key={entry.rank}
          className="animate-in fade-in zoom-in duration-700"
        >
          <p className="text-xl tracking-widest mb-3">NUMBER</p>

          <div
            className="text-[140px] md:text-[200px] leading-none font-black"
            style={{ color: BLUE }}
          >
            {entry.rank}
          </div>

          <h2 className="text-3xl md:text-5xl font-bold mt-8">
            {entry.title}
          </h2>

          <p className="text-xl text-gray-400 mt-3">
            {entry.artist}
          </p>
        </div>

        <div className="flex justify-center gap-4 mt-16">
          <button
            onClick={() => {
              setCurrent(0);
              setPlaying(false);
            }}
            className="px-6 py-3 border border-white/30"
          >
            RESTART
          </button>

          <button
            onClick={() => {
              if (current === chartData.length - 1) setCurrent(0);
              setPlaying(!playing);
            }}
            className="px-8 py-3 font-bold text-white"
            style={{ backgroundColor: BLUE }}
          >
            {playing ? 'PAUSE' : 'PLAY REVEAL'}
          </button>
        </div>
      </div>
    </main>
  );
}
