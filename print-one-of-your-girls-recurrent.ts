import {
  fetchRecurrentChartData,
  sheetSources,
} from './lib/chartData';

async function main() {
  const hot100Source = sheetSources.find(
    (source) => source.title === 'THE HOT 100'
  );

  if (!hot100Source) {
    throw new Error('Hot 100 CSV source not found.');
  }

  const data = await fetchRecurrentChartData(
    hot100Source.csvUrl
  );

  const targetTitle = 'One Of Your Girls';
  const targetArtist = 'Troye Sivan';

  const history = data.availableWeeks
    .map((week) => {
      const entries = data.entriesByWeek[week] ?? [];

      return entries.find(
        (entry) =>
          entry.title.trim().toLowerCase() === targetTitle.toLowerCase() &&
          entry.artist.trim().toLowerCase() === targetArtist.toLowerCase()
      );
    })
    .filter((entry) => entry !== undefined);

  console.log('\nELIO CHARTS');
  console.log('RECURRENT CHART POINTS HISTORY');
  console.log(`${targetTitle} - ${targetArtist}`);
  console.log(`LATEST WEEK: ${data.displayWeek}\n`);

  if (!history.length) {
    console.log('No recurrent chart appearances found.');
    return;
  }

  console.log(
    'WEEK'.padEnd(18) +
    'RANK'.padEnd(10) +
    'POINTS'.padEnd(18) +
    'RECURRENT WEEKS'
  );

  console.log('-'.repeat(65));

  history.forEach((entry) => {
    console.log(
      entry.week.padEnd(18) +
      String(entry.rank).padEnd(10) +
      (entry.points ?? entry.recurrentPoints ?? 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).padEnd(18) +
      String(entry.recurrentWeeks ?? '')
    );
  });

  console.log('\nTOTAL RECURRENT APPEARANCES:', history.length);
}

main().catch(console.error);
