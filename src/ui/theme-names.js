'use strict';

/**
 * Docs UI theme names. Kept apart from the renderer so `normalizeConfig` can
 * validate a theme without loading any markup.
 */

const DEFAULT_THEME = 'reference';

/** Order here is the order of the theme picker. */
const THEME_NAMES = ['reference', 'workbench', 'contract', 'tree', 'path', 'console'];

/**
 * Resolve the `ui` config block. An unknown theme falls back to the default
 * with a warning instead of throwing: a typo must not take the host app down.
 *
 * @param {{ theme?: string }|undefined} input
 * @returns {{ theme: string }}
 */
function normalizeUiConfig(input) {
  const theme = input && typeof input === 'object' ? input.theme : undefined;
  if (theme === undefined || theme === null) return { theme: DEFAULT_THEME };
  if (THEME_NAMES.indexOf(theme) !== -1) return { theme: theme };

  console.warn(
    '[doctreen] Unknown ui.theme ' + JSON.stringify(theme) + ', using "' + DEFAULT_THEME +
    '". Available: ' + THEME_NAMES.join(', ') + '.'
  );
  return { theme: DEFAULT_THEME };
}

module.exports = { DEFAULT_THEME, THEME_NAMES, normalizeUiConfig };
