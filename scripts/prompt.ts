import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

const terminalOutput = { muted: false };
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!terminalOutput.muted) process.stdout.write(chunk);
    done();
  },
});
const prompt = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const answers = prompt[Symbol.asyncIterator]();

export async function ask(question: string, { isSecret = false } = {}) {
  process.stdout.write(question);
  terminalOutput.muted = isSecret;
  const { value } = await answers.next();
  terminalOutput.muted = false;
  if (isSecret) process.stdout.write("\n");
  return value ?? "";
}

export function closePrompt() {
  prompt.close();
}
