import { ips } from "./paged-form-shared";

const ipBlock = "100." + (64 + Math.floor(Math.random() * 64)) + "." + Math.floor(Math.random() * 256) + ".";
let ipCounter = 0;

// A fresh made-up address for each post, so the rate limits of one test never reach another.
export function ipFor(): string {
  ipCounter += 1;
  const ip = ipBlock + ipCounter;
  ips.push(ip);
  return ip;
}
