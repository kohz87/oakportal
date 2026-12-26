// Raise it whenever converting, or comparing the words afterwards, would find something else for the same Word file: a version made by an older
// converter keeps the report of that one, which can no longer be relied on (scripts/migration/convert-word/read-word-template-stage.ts).
// 2: engagement letters; words compared with their capitals and dates, and with two and three people in a post.
// 3: spacing, lines, tables, dates and letters carried as they are in Word; officers as a list; the subject line of the resolutions.
// 4: page margins, tabs, lists and headings as they stand in Word, tables that are cut keep their outer lines, any date pattern, justified lines, and a note for everything else that prints differently.
// 5: empty details of a person print nothing; every space is kept; tables as wide as they say, and rows that stay whole; numbers such as (a) and i.; underlined tabs; the space between two sections settled when a document prints.
// 6: an empty line that prints only on a condition, or for each person, stays an empty line.
// 7: a field about a listed person that Oakportal has not is noted, and has to be filled.
// 8: a place to sign stands on its own line of the Word file, as long as there; the fee table has its place and width, and a scope of work the letters of its slot; plain colours of text; the rows of a table as high as in Word, a too long word goes on
// in the next line, a struck tab has its line, and a detail of a person Oakportal has not is left out.
// 9: a detail Oakportal has not of a signer, a representative or a resolution stays and is missing; a line to sign on a template cannot hold is the usual block, and its room ends at a page break; what a scope of work leaves out is told.
// 10: a day or a year in capitals in a date pattern (DD, YYYY) prints as in Word.
export const CONVERTER_VERSION = 10;

// The first converter that carries the look of a date and the capitals of a name. What one before it made prints dates whole, so somebody has to know (OlderConversionNote).
export const FIRST_EXACT_CONVERTER = 3;
