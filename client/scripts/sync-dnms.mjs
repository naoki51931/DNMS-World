import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
const url='https://raw.githubusercontent.com/naoki51931/DNMS_Doppelganger-NPC-Manegement-System/0fe78ae9656b78fb274afffc1ac62ff22f00d9a7/portable/chat-policy.ts';
const r=await fetch(url);if(!r.ok)throw Error('DNMS policy fetch '+r.status);const b=Buffer.from(await r.arrayBuffer());const hash=createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex');if(hash!=='fc2ae3227309dcd3582b51cd902a1e3a146d8048')throw Error('DNMS policy integrity mismatch');await writeFile(new URL('../src/dnms-policy.ts',import.meta.url),b);
