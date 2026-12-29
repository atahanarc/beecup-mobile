import {existsSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {parseEnv} from 'node:util';
import {readFileSync} from 'node:fs';
import config from '../services/firebaseConfig.js';
const {fields,prefix,inspect} = config;
const local = {...process.env};
for (const path of ['.env.development.local','.env.local','.env.development','.env']) {
  if (existsSync(path)) {
    for (const [k,v] of Object.entries(parseEnv(readFileSync(path,'utf8')))) local[k] ??= v;
  }
}
const pick = source => Object.fromEntries(fields.map(k => [k,source[prefix+k]]));
function validate(values) {
  const bad = inspect(values);
  if (bad.length) throw Error('Eksik veya uyumsuz Firebase ayarları: '+bad.join(', '));
}
try {
  if (process.argv.includes('--from-web')) {
    if (existsSync('.env.local') || fields.some(k=>local[prefix+k]!==undefined))
      throw Error('Mobil ayarlar zaten mevcut. Dosyalar değiştirilmedi.');
    const values = Object.fromEntries(fields.map(k=>[k,local['VITE_FIREBASE_'+(k==='MESSAGING_SENDER_ID'?'SENDER_ID':k)]]));
    validate(values);
    execFileSync('git',['check-ignore','-q','.env.local']);
    writeFileSync('.env.local',fields.map(k=>prefix+k+'='+values[k]).join('\n')+'\n',{flag:'wx',mode:0o600});
  } else validate(pick(local));
  console.log('Firebase istemci ayarları biçim kontrolünden geçti.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
