import apiFetch from '@wordpress/api-fetch';

export const APPEARANCE_PATH = '/tangible/v1/appearance';

/**
 * @return {Promise<Object>} the stored sparse theme
 */
export function fetchTheme() {
  return apiFetch({ path: APPEARANCE_PATH });
}

/**
 * Replace the stored theme with the draft. Resolves with what the server
 * stored (normalised); rejects with the REST error, whose
 * `data.errors` is a `{ 'colors.primary.base': 'message' }` map when
 * validation failed.
 *
 * @param {Object} theme the complete sparse draft
 * @return {Promise<Object>} the theme as stored
 */
export function saveTheme(theme) {
  return apiFetch({ path: APPEARANCE_PATH, method: 'PUT', data: theme });
}
