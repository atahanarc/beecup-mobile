// Never persist account details, scanned QR contents, URLs or raw exception messages.
type Area = 'firebase'|'catalogue'|'record'|'inventory'|'locations'|'profile'|'image'|'screen';
const events: {area: Area; code: string; time: number}[] = [];
export function recordFailure(area: Area, error?: unknown) {
  const value = (error as {code?:unknown} | null)?.code;
  const code = typeof value === 'string' && /^(?:firestore\/|auth\/)?(permission-denied|unavailable|network-request-failed|deadline-exceeded|unauthenticated|invalid-api-key|failed-precondition)$/.test(value) ? value : 'unknown';
  events.push({area,code,time:Date.now()});
  if (events.length>30) events.shift();
  if (typeof __DEV__ !== 'undefined' && __DEV__) console.warn('[BeeCup]', area, code);
}
export const recentFailures = () => events.map(e=>({...e}));
