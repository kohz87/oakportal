// Oakcloud's stable key for a year of assessment: YA<year>.
export function assessmentYearKey(yearOfAssessment: number): string {
  return "YA" + String(yearOfAssessment);
}
