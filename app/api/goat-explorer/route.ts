import Papa from 'papaparse';
import { sheetSources } from '@/lib/chartData';
import { ranking, archive } from './feed';

export const dynamic = 'force-dynamic';

const official='https://docs.google.com/spreadsheets/d/e/2PACX-1vTo4WYmWMqXuJnp9n_CguacvkVIVBXvjs69acvAHAEWtqSfOqyf2N5w5vRiohp6y9I5WJpM5XzWrUlF/pub?gid=545837284&single=true&output=csv';
export async function GET(request:Request) {
  const history=new URL(request.url).searchParams.get('feed')==='history';
  try {
    const url=history?sheetSources.find(s=>s.title==='THE HOT 100')?.csvUrl:official;
    if(!url)throw Error('No weekly sheet configured.');
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(25000)});
    if(!response.ok)throw Error('Sheet returned '+response.status);
    const csv=await response.text();
    if(/^\s*</.test(csv))throw Error('Expected a published CSV.');
    const parsed=Papa.parse<string[]>(csv,{delimiter:',',skipEmptyLines:false});
    if(parsed.errors.some(e=>e.type==='Quotes'))throw Error('CSV quoting error');
    const payload=history?archive(parsed.data):ranking(parsed.data);
    return Response.json({payload,checked:Date.now()},{headers:{
      'Cache-Control':'public, max-age=0, s-maxage=300, must-revalidate'
    }});
  } catch(error) {
    console.error('Elio GOAT feed',error);
    return Response.json({error:'Sheet unavailable or incomplete'},{status:502,headers:{'Cache-Control':'no-store'}});
  }
}
