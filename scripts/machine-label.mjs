// Run with the locked Expo toolchain. QR encoding stays offline.
import { toQR } from 'toqr';
import { encodeMachine } from '../services/machine.ts';
import {writeFileSync} from 'node:fs';
const id=process.argv[2] ?? '';
const payload=encodeMachine(id);
const cells=toQR(payload,2);
const size=Math.sqrt(cells.length);
if (!Number.isInteger(size) || size<21) throw Error('QR oluşturulamadı');
let path='';
cells.forEach((cell,i)=>{ if(cell) path+='M'+(i%size+4)+' '+(Math.floor(i/size)+4)+'h1v1h-1z'; });
const file='beecup-'+id+'.svg';
writeFileSync(file,`<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="90mm" viewBox="0 0 ${size+8} ${size+8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="black" d="${path}"/></svg>\n`,{flag:'wx'});
console.log(file);
