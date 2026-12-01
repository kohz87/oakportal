import { spawn } from "node:child_process";

// Runs LibreOffice (or a stand-in) as the leader of its own process group, so a run that hangs can be stopped with everything it
// started. Resolves "missing" when the command does not exist, "timeout" after the time limit (the whole group is killed), else
// "done" with the exit code.
export function runSoffice(command: string, args: string[], options: { timeoutMs: number; cwd: string }): Promise<"missing" | "timeout" | { exitCode: number | null }> {
  return new Promise((resolve) => {
    const proxyFree = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(https?|ftp|all)_proxy$/i.test(key)));
    const child = spawn(command, args, { detached: true, stdio: "ignore", cwd: options.cwd, env: { ...proxyFree, HOME: options.cwd } as unknown as NodeJS.ProcessEnv });
    let settled = false;
    const finish = (result: "missing" | "timeout" | { exitCode: number | null }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => {
      try {
        if (child.pid) process.kill(-child.pid, "SIGKILL");
      } catch {
        child.kill("SIGKILL");
      }
      finish("timeout");
    }, options.timeoutMs);
    child.on("error", (err: NodeJS.ErrnoException) => finish(err.code === "ENOENT" ? "missing" : { exitCode: null }));
    child.on("exit", (exitCode) => finish({ exitCode }));
  });
}
