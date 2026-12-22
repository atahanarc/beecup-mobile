// A native file path may be supplied by the Android build environment.
// No server credential belongs in the client.
module.exports = ({ config }) => {
  const file = process.env.GOOGLE_SERVICES_JSON;
  if (!file) return config;
  return { ...config, android: { ...config.android, googleServicesFile: file } };
};
