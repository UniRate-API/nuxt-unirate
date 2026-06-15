import { cp, mkdir, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);

const src = join(root, "src", "runtime", "components");
const dst = join(root, "dist", "runtime", "components");
await mkdir(dst, { recursive: true });
for (const entry of await readdir(src, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith(".vue")) {
    await cp(join(src, entry.name), join(dst, entry.name));
    console.log(`copied ${entry.name}`);
  }
}
