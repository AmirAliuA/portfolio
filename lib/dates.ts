/**
 * Day first dates such as "9 Sep 2025" or "Sep 2025". Built on en-US month names
 * because en-GB writes September as "Sept".
 */
export function createDateFormatter(options: Intl.DateTimeFormatOptions) {
  const formatter = new Intl.DateTimeFormat("en-US", options);

  return {
    format(date: Date) {
      const parts = Object.fromEntries(
        formatter.formatToParts(date).map((part) => [part.type, part.value])
      );
      return [parts.day, parts.month, parts.year].filter(Boolean).join(" ");
    },
  };
}
