import stories from './stories.json';
import './beat.css';

export const metadata = { title: 'Features', description: 'Explore the songs, artists and turning points in Elio Charts history.' };

const [genres, hot, goat] = stories;

function Index({story}: {story: typeof hot}) {
  return <details>
    <summary>Browse {story.chapters.length} chapters</summary>
    {story.chapters.map(([id, title], i) =>
      <a key={id} href={story.url + '#' + id}><small>{String(i+1).padStart(2,'0')}</small>{title}</a>
    )}
  </details>;
}

function RecordArt() {
  return <svg viewBox="0 0 500 400" aria-hidden="true">
    <defs>
      <linearGradient id="wax" x2="1" y2="1">
        <stop stopColor="#000"/><stop offset=".32" stopColor="#303138"/><stop offset=".52" stopColor="#050506"/><stop offset=".82" stopColor="#212128"/><stop offset="1" stopColor="#000"/>
      </linearGradient>
    </defs>
    <g transform="translate(268 200) rotate(-19)">
      <circle r="191" fill="url(#wax)" stroke="black" strokeWidth="3"/>
      {Array.from({length:70},(_,i)=><circle key={i} r={84+i*1.46} fill="none" stroke="white" strokeOpacity={i%10===0?.48:.14} strokeWidth={i%10===0?1:.65}/>)}
      <circle r="78" fill="white"/>
      <circle r="71" fill="none" stroke="#0050ff"/>
      <text y="-18" textAnchor="middle" fill="#0050ff" fontSize="27" letterSpacing="-2" fontWeight="bold">elio charts</text>
      <circle r="7" fill="#0050ff"/>
      <text y="29" textAnchor="middle" fill="#0050ff" fontSize="10" fontWeight="bold" letterSpacing="1">FEATURES</text>
      <text y="45" textAnchor="middle" fill="#0050ff" fontSize="10">2010 – 2026</text>
    </g>
  </svg>;
}

export default function Features() {
  return <main className="elioBeat">
    <div className="ebBar"><h1>Features</h1><a href="/articles">Weekly articles →</a></div>
    <section className="ebCover">
      <div>
        <div>
          <small>Genre history &nbsp; / &nbsp; 2010–2026</small>
          <h2><a href={genres.url}>The songs that<br/>paved the way</a></h2>
          <p>What did PSY open up for BTS? How did IV Of Spades set the stage for fitterkarma? Seven stories trace the hits that made room for others.</p>
          <a className="ebRead" href={genres.url}>Read the feature &nbsp; →</a>
        </div>
        <RecordArt/>
      </div>
    </section>
    <div className="ebGenres">{genres.chapters.map(([id,title])=><a key={id} href={genres.url+'#'+id}>{title}</a>)}</div>
    <section className="ebPair" aria-label="Inside the charts">
      <article>
        <small>Weekly history &nbsp; / &nbsp; 886 charts</small>
        <h2><a href={hot.url}>Inside the Hot 100</a></h2>
        <p>For nine straight weeks, HELLMERRY’s “My Day” sat at No. 2 behind Cup of Joe’s “Multo.” Which other hits came that close?</p>
        <a className="ebLink" href={hot.url}>Read the collection →</a>
        <Index story={hot}/>
      </article>
      <article>
        <small>All-time rankings &nbsp; / &nbsp; 3,429 entries</small>
        <h2><a href={goat.url}>Inside the GOAT</a></h2>
        <p>Billie Eilish edged past Post Malone by just 7,595 points in the original standings. See who held the crown before her and how the revised scores changed the race.</p>
        <a className="ebLink" href={goat.url}>Read the collection →</a>
        <Index story={goat}/>
      </article>
    </section>
    <div className="ebBar"><small>Archive through Dec 24, 2026</small><a href={goat.url+'#ranking'}>Search the GOAT list →</a></div>
  </main>;
}
