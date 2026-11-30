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

  console.log('\nELIO CHARTS');
  console.log('TOP 20 RECURRENT CHART');
  console.log(`WEEK: ${data.displayWeek}\n`);

  if (!data.entries.length) {
    console.log('No recurrent chart entries found.');
    return;
  }

  console.log(
    'RANK'.padEnd(8) +
    'SONG'.padEnd(45) +
    'ARTIST'.padEnd(35) +
    'POINTS'
  );

  console.log('-'.repeat(105));

  for (const entry of data.entries) {
    console.log(
      String(entry.rank).padEnd(8) +
      entry.title.slice(0, 43).padEnd(45) +
      entry.artist.slice(0, 33).padEnd(35) +
      (entry.points ?? 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }
}

main().catch(console.error);
