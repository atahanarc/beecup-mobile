export const lunchId = 'beecup-lunch';
export const hours = ['11:30','12:00','12:30','13:00'];

export function lunchRequest(time: string) {
  if (!hours.includes(time)) throw new RangeError('Geçersiz saat');
  const [hour, minute] = time.split(':').map(Number);
  return {
    identifier: lunchId,
    content: {
      title: 'Öğle molası',
      body: 'Bugün ne yesem diyorsan BeeCup menüsüne göz at.',
      data: { time },
    },
    trigger: { hour, minute, channelId: lunchId },
  };
}

export function scheduledTime(items: readonly {identifier:string;content:{data?:unknown}}[]) {
  const item = items.find(row => row.identifier === lunchId);
  if (!item) return null;
  const value = (item.content.data as {time?:unknown} | null)?.time;
  return typeof value === 'string' && hours.includes(value) ? value : '12:00';
}
