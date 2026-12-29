import {readFileSync,writeFileSync} from 'node:fs';
const source=process.argv[2];
if(!source) throw Error('Web deposundaki src/services/legacyMedia.js dosya yolunu girin.');
const manifest=readFileSync(source);
const dest=new URL('../services/legacyMedia.js',import.meta.url);
if(process.argv[3]==='--write') writeFileSync(dest,manifest);
if(!manifest.equals(readFileSync(dest))) throw Error('Görsel eşleştirmeleri farklı.');
