import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
const url='https://raw.githubusercontent.com/naoki51931/DNMS_Doppelganger-NPC-Manegement-System/0fe78ae9656b78fb274afffc1ac62ff22f00d9a7/portable/chat-policy.ts';
const r=await fetch(url);if(!r.ok)throw Error('DNMS policy fetch '+r.status);const b=Buffer.from(await r.arrayBuffer());const hash=createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex');if(hash!=='fc2ae3227309dcd3582b51cd902a1e3a146d8048')throw Error('DNMS policy integrity mismatch');await writeFile(new URL('../src/dnms-policy.ts',import.meta.url),b);

const m=await fetch('https://raw.githubusercontent.com/naoki51931/DNMS_Doppelganger-NPC-Manegement-System/cdfc0a44b3e07b1f9a5192c787ab7484b0b37b61/portable/memory-policy.ts');if(!m.ok)throw Error('MIP fetch '+m.status);const mb=Buffer.from(await m.arrayBuffer());if(createHash('sha1').update('blob '+mb.length).update(Buffer.from([0])).update(mb).digest('hex')!=='c87e9f6ae85ea63e81800a42750a640f4b8af255')throw Error('MIP integrity mismatch');await writeFile(new URL('../src/dnms-memory.ts',import.meta.url),mb);
