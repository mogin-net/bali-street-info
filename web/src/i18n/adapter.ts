type Dictionary = Record<string, Record<string, string>>;

/**
 * Screens call t() with the Indonesian text itself, while the dictionaries are keyed by
 * "section.key". This re-keys a dictionary by its Indonesian text so i18next can look it up.
 */
export function byIndonesianText(indonesian: Dictionary, target: Dictionary) {
  return Object.fromEntries(
    Object.entries(indonesian).flatMap(([section, entries]) =>
      Object.entries(entries).map(([key, text]) => [text, target[section][key]]),
    ),
  );
}
