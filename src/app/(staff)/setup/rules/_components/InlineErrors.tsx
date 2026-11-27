// Messages for one field or one milestone. Renders nothing when there are none.
export function InlineErrors({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <>
      {messages.map((message) => (
        <p key={message} className="form-error full">{message}</p>
      ))}
    </>
  );
}
