// Renders each page of public/amir-aliu-resume.pdf to a WebP image for the
// resume viewer on the homepage. Phone browsers can't show a PDF inside a page,
// so the viewer shows these images instead and links to the PDF itself.
//
//   npm run resume:preview          regenerate the images after updating the PDF
//   npm run resume:preview check    fail if the images don't match the PDF (runs before every build)
//
// Generating needs pdftoppm (poppler-utils). The check only needs Node.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pdfPath = path.join(root, "public/amir-aliu-resume.pdf");
const outDir = path.join(root, "public/resume");
const manifestPath = path.join(root, "data/resume-pages.json");

const pdfHash = createHash("sha256").update(readFileSync(pdfPath)).digest("hex");

if (process.argv[2] === "check") {
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch {
    manifest = null;
  }
  if (manifest?.pdfHash !== pdfHash) {
    console.error(
      "\nThe resume PDF changed but its preview images did not.\n" +
        "Run `npm run resume:preview` and commit public/resume and data/resume-pages.json.\n"
    );
    process.exit(1);
  }
  console.log("Resume preview images match the PDF.");
  process.exit(0);
}

const { default: sharp } = await import("sharp");

const tmp = mkdtempSync(path.join(tmpdir(), "resume-"));
try {
  // 150 dpi gives a 1240px wide A4 page, sharp enough for a 2x screen at viewer width.
  execFileSync("pdftoppm", ["-r", "150", "-png", pdfPath, path.join(tmp, "page")]);

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const pngs = readdirSync(tmp)
    .filter((name) => name.endsWith(".png"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const pages = [];
  for (const [index, name] of pngs.entries()) {
    const file = `page-${index + 1}.webp`;
    const info = await sharp(path.join(tmp, name))
      .webp({ quality: 82 })
      .toFile(path.join(outDir, file));
    pages.push({ src: `/resume/${file}`, width: info.width, height: info.height });
  }

  writeFileSync(manifestPath, `${JSON.stringify({ pdfHash, pages }, null, 2)}\n`);
  console.log(`Wrote ${pages.length} resume page images to public/resume.`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
