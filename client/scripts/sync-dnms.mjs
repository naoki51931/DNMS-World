import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
const url='https://raw.githubusercontent.com/naoki51931/DNMS_Doppelganger-NPC-Manegement-System/61fe7e03450c9fee124d606a797aa92aa0dff22f/portable/chat-policy.ts';
const r=await fetch(url);if(!r.ok)throw Error('DNMS policy fetch '+r.status);const b=Buffer.from(await r.arrayBuffer());const hash=createHash('sha1').update('blob '+b.length+'\\0'.replace('\\0','\0')).update(b).digest('hex');if(hash!=='3ba9e9a1e77dab637b3ab10c895ab7bf668a6cd0')throw Error('DNMS policy integrity mismatch');await writeFile(new URL('../src/dnms-policy.ts',import.meta.url),b);
