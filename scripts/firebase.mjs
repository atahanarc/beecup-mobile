// One-time setup for the SDK 58 test branch. Read only public client config.
import { writeFileSync, existsSync, readFileSync, utimesSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const file = '.env.local';
const prefix = 'EXPO_PUBLIC_FIREBASE_';
const fields = ['API_KEY','AUTH_DOMAIN','PROJECT_ID','STORAGE_BUCKET','MESSAGING_SENDER_ID','APP_ID'];

async function read(path) {
  const response = await fetch('https://www.beecupco.com' + path, {
    redirect: 'error', signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw Error('BeeCup HTTP ' + response.status);
  return response.text();
}
async function setup() {
  if (!existsSync('firebase.ts') || !existsSync('package.json')) throw Error('Proje klasöründen çalıştır.');
  if (existsSync(file) || fields.some(f=>process.env[prefix+f]) ||
      ['.env','.env.development','.env.development.local'].some(f=>existsSync(f) && readFileSync(f,'utf8').includes(prefix))) {
    throw Error('Mevcut yerel ayarlar bulundu. Üzerine yazılmadı.');
  }
  execFileSync('git',['check-ignore','-q',file]);
  const path = (await read('/')).match(/src="(\/assets\/index-[\w-]+\.js)"/)?.[1];
  if (!path) throw Error('BeeCup web paketi bulunamadı.');
  // Never evaluate downloaded JavaScript. Accept only the expected client fields.
  const values = (await read(path)).match(/\{apiKey:"([\w-]+)",authDomain:"(beecup-5ad27\.firebaseapp\.com)",projectId:"(beecup-5ad27)",storageBucket:"(beecup-5ad27\.(?:appspot\.com|firebasestorage\.app))",messagingSenderId:"(\d+)",appId:"(1:\d+:web:[\da-f]+)"/)?.slice(1);
  if (!values || values[5].split(':')[1] !== values[4]) throw Error('BeeCup Firebase ayarları doğrulanamadı.');
  writeFileSync(file, fields.map((f,i)=>prefix+f+'='+values[i]).join('\n')+'\n',{flag:'wx',mode:0o600});
  const now = new Date();
  utimesSync('firebase.ts',now,now);
  console.log('BeeCup ayarları hazır. Expo Go içinde Reload seç.');
}
setup().catch(err=>{console.error(err.message);process.exitCode=1});
