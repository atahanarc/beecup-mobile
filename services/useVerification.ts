import {auth} from '../firebase';
import {useEffect,useState,useSyncExternalStore} from 'react';
import {sendEmailVerification,type User} from 'firebase/auth';
import {verificationSession} from './emailVerification';

const sessions=new WeakMap<User,ReturnType<typeof verificationSession>>();
export function verification(user:User){
  let session=sessions.get(user);
  if(!session){
    session=verificationSession(user,()=>auth?.currentUser===user,()=>sendEmailVerification(user));
    sessions.set(user,session);
  }
  return session;
}
export function useVerification(user:User){
  const session=verification(user);
  const state=useSyncExternalStore(session.subscribe,session.read,session.read);
  const [time,setTime]=useState(Date.now);
  useEffect(()=>{
    if(!state.until || state.verified || state.until<=Date.now()) return;
    setTime(Date.now());
    const timer=setInterval(()=>{
      setTime(Date.now());
      if(Date.now()>=state.until) clearInterval(timer);
    },1000);
    return ()=>clearInterval(timer);
  },[state.until,state.verified]);
  return {...state,run:session.run,seconds:Math.max(0,Math.ceil((state.until-time)/1000))};
}
