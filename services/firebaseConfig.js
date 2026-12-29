// Public Firebase Web SDK settings only. Never put admin credentials here.
const fields = ['API_KEY','AUTH_DOMAIN','PROJECT_ID','STORAGE_BUCKET','MESSAGING_SENDER_ID','APP_ID'];
const prefix = 'EXPO_PUBLIC_FIREBASE_';
function inspect(values) {
  const invalid = fields.filter(key => typeof values[key] !== 'string' || !/^[A-Za-z0-9_.:-]+$/.test(values[key]));
  if (!invalid.length) {
    if (!/^1:\d+:web:[a-f0-9]+$/i.test(values.APP_ID) ||
        values.APP_ID.split(':')[1] !== values.MESSAGING_SENDER_ID) invalid.push('APP_ID');
    if (values.AUTH_DOMAIN.endsWith('.firebaseapp.com') &&
        values.AUTH_DOMAIN !== values.PROJECT_ID + '.firebaseapp.com') invalid.push('AUTH_DOMAIN');
    if (![values.PROJECT_ID+'.appspot.com',values.PROJECT_ID+'.firebasestorage.app'].includes(values.STORAGE_BUCKET))
      invalid.push('STORAGE_BUCKET');
  }
  return invalid;
}
module.exports = {fields,prefix,inspect};
