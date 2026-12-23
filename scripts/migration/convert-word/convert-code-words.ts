// The codes a person may set aside for one version with --approve: they ask for a person's judgment, and somebody has looked. Every other code is a
// fact that has to change first.
export const APPROVABLE_CODES: ReadonlySet<string> = new Set([
  "MISSING_PARTS", "WORDS_DIFFER", "WORDS_NOT_COMPARED", "CONDITIONS_NOT_ALL_TRIED", "PRINTS_DIFFERENTLY", "PRINT_NOT_COMPARED", "PRINT_DIFFERS", "CONDITION_NOT_PRINTED", "ONE_REFUSED", "CHANGED_SINCE_CONVERTED", "WENT_BACK_TO_WORD", "WORD_TEMPLATE_CHANGED",
]);

// What each code of a template says, in plain words.
export const CODE_WORDS: Readonly<Record<string, string>> = {
  MISSING_PARTS: "Parts of the Word template did not carry over.",
  WORDS_DIFFER: "The two do not print the same words.",
  WORDS_NOT_COMPARED: "The Word file could not be filled in, so nobody knows whether the words are the same.",
  CONDITIONS_NOT_ALL_TRIED: "There are too many conditions to try them all.",
  PRINTS_DIFFERENTLY: "Something prints or is filled in differently.",
  PRINT_NOT_COMPARED: "The two prints were not compared when the version was made, so nobody knows whether lines stand where they do in Word. --apply --again --compare-print makes one that is.",
  PRINT_DIFFERS: "Printed side by side, lines do not stand or look as they do in Word.",
  CONDITION_NOT_PRINTED: "Something that prints only on a condition was printed in none of the cases that were compared, so nobody knows whether it stands as in Word.",
  ONE_REFUSED: "When a detail of a person is not known, a condition that asks for it makes only one of the two refuse the document.",
  COMPARED_BY_OTHER_VERSION: "Another version of the comparison compared the two prints, so its result cannot be relied on. --apply --again --compare-print makes one that is compared now.",
  WORD_FILE_REPLACED: "The Word template has another file now than the one the version in its place was made from. Go back to the Word template, and make a new version of it.",
  CHANGED_SINCE_CONVERTED: "Somebody changed the version after it was made and before it was in use, so its report is out of date.",
  WENT_BACK_TO_WORD: "The version was in use, and somebody went back to the Word template.",
  WORD_TEMPLATE_CHANGED: "The Word template was changed after the version was made, though its file is the same.",
  MADE_BY_OLDER_CONVERTER: "Another converter than this one made the version, so its report cannot be relied on. --apply --again makes a new one.",
  VERSION_IN_BIN: "Somebody moved the version to the recycle bin, which counts as a no. Restore it, or make another one on screen.",
  VERSION_ALREADY_ON: "An Oakportal version is on beside the Word template. Turn one of the two off.",
  WORD_TEMPLATE_OFF: "The Word template is off, so nothing is switched in for it.",
  WORD_TEMPLATE_IN_BIN: "The Word template is in the recycle bin. Restore it first.",
  AUTOMATION_DOES_NOT_FIT: "An automation that is on does not fit the template that would be on.",
  AUTOMATION_RUN: "An automation that is running now still has a document to make from it. Wait until it is done.",
  SWITCH_STOPPED: "The switch is stopped. The template's own page says why.",
  WORD_FILE_MISSING: "The Word file is not in storage.",
  WORD_FILE_DOES_NOT_MATCH: "The Word file in storage is not the one the template was saved with.",
  OPEN_AGREEMENT: "The letter of an agreement that is not signed yet was made from it.",
  DRAFT_ENVELOPE: "A document made from it is in a draft envelope.",
  AUTOMATION: "An automation names it.",
  PRESET: "A preset names it.",
  WIZARD_DRAFT: "A saved wizard draft names it. Whoever continues that draft has to choose the template again.",
  UNFINISHED_DOCUMENT: "A document from it was started and not made yet.",
  RUN_STARTED_MEANWHILE: "An automation run started just before the switch and names the Word template. It may ask for attention.",
  CHANGED_SINCE_SWITCHED: "The version was changed after the switch. Going back would leave those changes behind.",
  NOT_IN_PLACE: "The version is no longer on in the Word template's place, so there is nothing safe to undo.",
  CONFLICT: "Something changed while it was being looked at. Run the step again.",
  UNEXPECTED_ERROR: "It failed in a way nobody expected. Nothing of this step was done, unless the next run says otherwise.",
};
