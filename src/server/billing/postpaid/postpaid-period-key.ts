// A postpaid entry is stored once per year of assessment, under the key "YA2026".
export function postpaidPeriodKey(yearOfAssessment: number): string {
  return "YA" + String(yearOfAssessment);
}
