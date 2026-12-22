/**
 * expo-share-intent only reads EXTRA_TITLE, but most Android apps put the page/video title in
 * EXTRA_SUBJECT. Copy the subject into EXTRA_TITLE (when there is no title) before the library
 * sees the intent, on both cold start (onCreate) and warm start (onNewIntent).
 */
const { withMainActivity } = require('expo/config-plugins');

const CLASS = 'class MainActivity : ReactActivity() {\n';
const ON_CREATE = 'override fun onCreate(savedInstanceState: Bundle?) {\n';
const METHODS = `  // withShareSubject (config plugin)
  private fun useShareSubjectAsTitle(intent: android.content.Intent?) {
    if (intent?.action != android.content.Intent.ACTION_SEND) return
    if (!intent.getCharSequenceExtra(android.content.Intent.EXTRA_TITLE).isNullOrBlank()) return
    val subject = intent.getCharSequenceExtra(android.content.Intent.EXTRA_SUBJECT) ?: return
    intent.putExtra(android.content.Intent.EXTRA_TITLE, subject)
  }

  override fun onNewIntent(intent: android.content.Intent) {
    useShareSubjectAsTitle(intent)
    super.onNewIntent(intent)
  }

`;

module.exports = function withShareSubject(config) {
  return withMainActivity(config, (cfg) => {
    let source = cfg.modResults.contents;
    if (source.includes('useShareSubjectAsTitle')) return cfg;
    if (!source.includes(CLASS) || !source.includes(ON_CREATE) || source.includes('fun onNewIntent')) {
      throw new Error('withShareSubject: MainActivity.kt has an unexpected shape; update the plugin.');
    }
    source = source.replace(CLASS, () => CLASS + METHODS);
    source = source.replace(ON_CREATE, () => `${ON_CREATE}    useShareSubjectAsTitle(intent)\n`);
    cfg.modResults.contents = source;
    return cfg;
  });
};
