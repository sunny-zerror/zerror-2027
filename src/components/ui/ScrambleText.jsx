/**
 * Text set up for the IGLOO clone's reveal (src/lib/text-scramble.js, `createScramble` on this
 * element): its lines, each a block from md up (on phones they run on and wrap), each character hidden till the reveal reaches it — the
 * character, and over it the atlas glyph it flicks through meanwhile; `accent`, the last time it
 * appears, in the accent italics (or `accentClassName`). A line is a string, or a list of parts:
 * strings, and anything else (a picture) shown as it is — hidden, or faded, till the reveal reaches
 * its place. Screen readers get the lines' words as they are.
 */
export default function ScrambleText({ lines, accent, accentClassName = "accent-font", className }) {
  const rows = lines.map((line) => (Array.isArray(line) ? line : [line]));
  const words = rows.map((parts) => parts.filter((part) => typeof part === "string").join(""));
  const last = Array.from(words.join("")).length - 1;
  const accentLine = accent ? words.findLastIndex((line) => line.includes(accent)) : -1;
  const accentPart =
    accentLine < 0 ? -1 : rows[accentLine].findLastIndex((part) => typeof part === "string" && part.includes(accent));

  const char = (text, at) =>
    text.trim() ? (
      <span key={at} data-scramble-char={at} className="invisible relative">
        <span>{text}</span>
        <span className="absolute top-0 left-1/2 -translate-x-1/2" />
      </span>
    ) : (
      text
    );

  // Each character's place in the whole text, spaces counted
  let at = 0;
  return (
    <span data-scramble={last} className={className}>
      {rows.map((parts, row) => (
        // A line of its own from md up; on phones the lines run on and wrap to the screen's width
        <span key={row} className="md:block">
          {row > 0 && <span className="md:hidden"> </span>}
          <span className="sr-only">{words[row]}</span>
          <span aria-hidden="true">
            {parts.map((part, index) => {
              if (typeof part !== "string") {
                return (
                  <span key={`part-${index}`} data-scramble-part={at} className="invisible">
                    {part}
                  </span>
                );
              }
              const chars = Array.from(part, (text) => char(text, at++));
              if (row !== accentLine || index !== accentPart) return chars;
              const from = Array.from(part.slice(0, part.lastIndexOf(accent))).length;
              const to = from + Array.from(accent).length;
              return [
                ...chars.slice(0, from),
                <em key="accent" className={accentClassName}>
                  {chars.slice(from, to)}
                </em>,
                ...chars.slice(to),
              ];
            })}
          </span>
        </span>
      ))}
    </span>
  );
}
