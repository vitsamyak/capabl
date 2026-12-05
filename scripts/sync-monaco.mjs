import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();
const sourceDir = path.join(projectRoot, "node_modules", "monaco-editor", "min", "vs");
const targetDir = path.join(projectRoot, "public", "monaco", "vs");

if (!fs.existsSync(sourceDir)) {
  console.warn(`[sync-monaco] Skipping: ${sourceDir} does not exist yet.`);
  process.exit(0);
}

fs.mkdirSync(path.dirname(targetDir), { recursive: true });
fs.rmSync(targetDir, { recursive: true, force: true });
fs.cpSync(sourceDir, targetDir, { recursive: true });

console.log(`[sync-monaco] Synced Monaco assets to ${path.relative(projectRoot, targetDir)}`);
