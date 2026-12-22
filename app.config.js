// Extends app.json. google-services.json is a secret and is never committed:
// - EAS Build: the file comes from the EAS file environment variable GOOGLE_SERVICES_JSON
//   (eas env:create --name GOOGLE_SERVICES_JSON --type file ...), which is a path on the build server.
// - Local prebuild / dev build: put the file in the project root.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
});
