type Row = string[];
type Song = [string, string];
function splitCredit(raw:string):Song {
  const parts = raw.trim().split(/\r?\n|<br\s*\/?\s*>/i).map(s=>s.trim()).filter(Boolean);
  return [parts[0]||'',parts.slice(1).join(' ')];
}
function imageURL(raw:string){
  const value=(raw||'').trim();
  const url=value.match(/^=IMAGE\(\s*"([^"]+)"/i)?.[1]||value;
  return /^https:\/\//i.test(url)?url:'';
}
export function ranking(rows:Row[]) {
  const result: [string,string,number,string][] = [];
  for(const row of rows.slice(5)){
    const credit = (row[5]||'').trim();
    const raw = (row[6]||'').replace(/[,\s]/g,'');
    if (!credit && !raw) continue;
    if (!credit || !/^\d+(?:\.\d+)?$/.test(raw)) throw Error('Check the song and points in F6:G.');
    const [title,artist]=splitCredit(credit);
    const art=(row[4]||'').trim();
    result.push([title,artist,Number(raw),imageURL(art)]);
  }
  if(result.length<3000 || result.some((item,i)=>i>0 && result[i-1][2]<item[2])) throw Error('Incomplete or unsorted GOAT standings.');
  return result;
}
function parseDay(raw:string) {
  const parts=raw.trim().split(/[/-]/).map(Number);
  if(parts.length!==3||parts.some(isNaN))return '';
  let [m,d,y]=parts;
  if(m>1900)[y,m,d]=parts;
  if(y<100)y+=2000;
  return new Date(Date.UTC(y,m-1,d)).toISOString().slice(0,10);
}
export function archive(rows:Row[]) {
  const catalog:Song[]=[];
  const covers:string[]=[];
  const ids=new Map<string,number>();
  const groups=new Map<string,number[]>();
  for(const row of rows){
    const date=parseDay(row[0]||'');
    const rank=Number(row[1]);
    if(!date||!Number.isInteger(rank)||rank<1||rank>100)continue;
    const song=splitCredit(row[2]||'');
    if(!song[0]||!song[1])throw Error('Weekly title or credit missing');
    const key=song.join(' ').toLowerCase().replace(/\s+/g,' ');
    if(!ids.has(key)){ids.set(key,catalog.length);catalog.push(song)}
    const cover=imageURL(row[10]);
    if(cover) covers[ids.get(key)!]=cover;
    if(!groups.has(date))groups.set(date,[]);
    const list=groups.get(date)!;
    if(list[rank-1]!==undefined)throw Error('Repeated weekly position');
    list[rank-1]=ids.get(key)!;
  }
  const weeks=Array.from(groups.entries()).sort((a,b)=>a[0].localeCompare(b[0]));
  if(weeks[0]?.[0]!=='2010-01-07'||weeks.length<886)throw Error('Weekly history incomplete');
  weeks.forEach(([date,ids],i)=>{
    const size=date<'2022-01-13'?50:date<'2022-06-30'?70:100;
    if(ids.length!==size||Object.keys(ids).length!==size|| Date.parse(date)!==Date.parse('2010-01-07')+604800000*i)throw Error('Incomplete chart '+date);
    if(date==='2024-04-25'&&catalog[ids[10]][0]==='Babaero'&&catalog[ids[9]][0]==='The Prophecy'){
      [ids[9],ids[10]]=[ids[10],ids[9]];
    }
  });
  return {catalog,weeks,covers};
}
