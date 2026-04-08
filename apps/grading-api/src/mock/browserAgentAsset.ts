import { access, readFile } from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function resolveBrowserAgentBundlePath(): string {
  const currentFilePath = fileURLToPath(import.meta.url);
  const currentDir = path.dirname(currentFilePath);
  const projectRoot = path.resolve(currentDir, "../../../../");

  return path.resolve(
    projectRoot,
    "apps",
    "browser-agent",
    "dist",
    "yunhen-grading.user.js",
  );
}

export async function browserAgentBundleExists(): Promise<boolean> {
  try {
    await access(resolveBrowserAgentBundlePath(), fsConstants.R_OK);
    return true;
  } catch {
    return false;
  }
}

export async function readBrowserAgentBundle(): Promise<string> {
  return readFile(resolveBrowserAgentBundlePath(), "utf8");
}
