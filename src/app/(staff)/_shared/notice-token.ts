/** What is stored for a hidden notice: its id and its text, so a notice that comes back different (another count of failed jobs) shows again. */
export function noticeToken(notice: { id: string; text: string }): string {
  return notice.id + "|" + notice.text.replace(/\n/g, " ");
}
