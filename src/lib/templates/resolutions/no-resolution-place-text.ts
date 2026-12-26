// Why resolutions given for a document of this template stop it: without a place for them they would be left out in silence, and others print.
export function noResolutionPlaceText(templateName: string): string {
  return templateName + " has no place for the resolutions given, so nothing was made. Give none, or open the template in Setup and set the section where they belong to print “For each resolution”.";
}
