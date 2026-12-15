/**
 * Android 11+ package visibility: Linking.canOpenURL() only sees apps for schemes declared in
 * <queries>. Declares the deep-link schemes used by src/domain/appLinks.ts (keep in sync with
 * APP_LINK_SCHEMES) so openContent() can tell whether YouTube / Facebook are installed.
 */
const { withAndroidManifest } = require('expo/config-plugins');

const SCHEMES = ['vnd.youtube', 'fb'];

module.exports = function withOpenContentQueries(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.queries ??= [{}];
    const queries = manifest.queries[0];
    queries.intent ??= [];

    for (const scheme of SCHEMES) {
      const exists = queries.intent.some((i) =>
        i.data?.some((d) => d.$?.['android:scheme'] === scheme),
      );
      if (exists) continue;
      queries.intent.push({
        action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
        data: [{ $: { 'android:scheme': scheme } }],
      });
    }
    return cfg;
  });
};
