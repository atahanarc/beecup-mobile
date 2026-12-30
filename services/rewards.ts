export function rewardSummary(points: unknown) {
  if (typeof points !== 'number' || !Number.isSafeInteger(points) || points < 0) return null;
  const remainder = points % 15;
  const available = Math.floor(points / 15);
  return {points, available, remainder, missing: 15 - remainder};
}

export function walletText(balance: unknown) {
  if (typeof balance !== 'number' || balance < 0) return '—';
  const cents = Math.round(balance * 100);
  if (!Number.isSafeInteger(cents) || cents / 100 !== balance) return '—';
  return balance.toLocaleString('tr-TR', {style: 'currency', currency: 'TRY'});
}
