// Prompts on the terminal and reads the password with echo off. Ctrl-C cancels, Ctrl-D or Enter ends the input.
export function readPasswordFromTty(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    let typed = "";
    const finish = (error?: Error) => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stderr.write("\n");
      if (error) reject(error);
      else resolve(typed);
    };
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") return finish();
        if (ch === "\x03") return finish(new Error("Cancelled."));
        if (ch === "\x04") return finish(); // Ctrl-D ends the input
        if (ch === "\x7f" || ch === "\b") typed = Array.from(typed).slice(0, -1).join(""); // one character, not one UTF-16 unit
        else typed += ch;
      }
    };
    process.stderr.write(prompt);
    input.setRawMode(true);
    input.setEncoding("utf8");
    input.on("data", onData);
    input.resume();
  });
}
