import test from 'node:test';
import assert from 'node:assert/strict';
import {verificationSession} from '../services/emailVerification.ts';
function setup(){
  const stats={time:100,active:true,sent:0,refresh:0};
  const user={emailVerified:false,async reload(){},async getIdToken(force){assert.equal(force,true);stats.refresh++;return 'ok'}};
  const session=verificationSession(user,()=>stats.active,async()=>{stats.sent++},()=>stats.time);
  return {stats,user,...session};
}
test('registration and resend share a cooldown and prevent double clicks',async()=>{
  const {stats,run}=setup();
  await Promise.all([run('send'),run('send')]);
  await run('send');
  assert.equal(stats.sent,1);
  stats.time+=60000;
  await run('send');
  assert.equal(stats.sent,2);
});
test('return refreshes the token only after verified status',async()=>{
  const {user,stats,run,read}=setup();
  await run('check');
  assert.equal(read().verified,false);
  user.reload=async()=>{user.emailVerified=true};
  await run('resume');
  await run('send');
  assert.equal(read().verified,true);
  assert.equal(stats.refresh,1);
  assert.equal(stats.sent,0);
});
test('ignore stale checks when the account changes',async()=>{
  const {stats,user,run,read}=setup();
  user.reload=async()=>{stats.active=false;user.emailVerified=true};
  await run('resume');
  assert.equal(stats.refresh,0);
  assert.equal(read().verified,false);
});
test('send failure is recoverable and does not mark verified',async()=>{
  const {user}=setup();
  const session=verificationSession(user,()=>true,async()=>{throw {code:'auth/network-request-failed'}});
  await session.run('send');
  assert.match(session.read().message,/Bağlantını/);
  assert.equal(session.read().busy,false);
  assert.equal(session.read().verified,false);
});
