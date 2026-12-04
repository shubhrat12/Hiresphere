const fs = require("fs");
const path = require("path");

const expectedVersion = "6.5.438";
const packageRoot = path.dirname(require.resolve("pdfjs-dist/package.json"));
const packageMetadata = require(path.join(packageRoot, "package.json"));

if (packageMetadata.version !== expectedVersion) {
  throw new Error(`Expected pdfjs-dist ${expectedVersion}, found ${packageMetadata.version}. Review security before changing it.`);
}

const publicRoot = path.resolve(__dirname, "..", "public");
fs.copyFileSync(
  path.join(packageRoot, "build", "pdf.worker.min.mjs"),
  path.join(publicRoot, "pdf.worker.min.mjs")
);
fs.copyFileSync(
  path.join(packageRoot, "LICENSE"),
  path.join(publicRoot, "pdfjs-LICENSE.txt")
);

console.log(`Prepared bundled PDF.js ${expectedVersion} worker and license.`);
