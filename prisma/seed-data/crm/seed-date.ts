// "12 Feb 2016" as midnight in Asia/Singapore.
export function sgDate(text: string): Date {
  return new Date(Date.parse(text + " 00:00 GMT+0800"));
}
