
import type { Metadata } from 'next';

import SongsOfTheSummerChart from '@/components/SongsOfTheSummerChart';
import { fetchSongsOfTheSummer } from '@/lib/songsOfTheSummer';

export const metadata: Metadata = {
  title: 'Songs of the Summer',
  description:
    'Weekly cumulative rankings of the biggest songs of every summer.',
};

export const revalidate = 300;

interface SongsOfTheSummerPageProps {
  searchParams: Promise<{
    year?: string;
    week?: string;
  }>;
}

export default async function SongsOfTheSummerPage({
  searchParams,
}: SongsOfTheSummerPageProps) {
  const [seasons, params] = await Promise.all([
    fetchSongsOfTheSummer(),
    searchParams,
  ]);

  const requestedYear = Number(params.year);

  const selectedSeason =
    params.year &&
    Number.isInteger(requestedYear)
      ? seasons.find(
          (season) => season.year === requestedYear
        )
      : undefined;

  const season = selectedSeason ?? seasons[0];

  const selectedWeek =
    params.week &&
    season?.weeks.includes(params.week)
      ? params.week
      : season?.weeks[season.weeks.length - 1];

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="pt-[3.8rem]">
        <div className="mx-auto w-full max-w-6xl">
          <SongsOfTheSummerChart
            key={`${season?.year ?? 'latest'}-${selectedWeek ?? 'latest'}`}
            seasons={seasons}
            selectedYear={season?.year}
            selectedWeek={selectedWeek}
          />
        </div>
      </div>
    </main>
  );
}
