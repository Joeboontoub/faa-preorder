// Converts the original photos in assets/images-original/ into small WebP files
// in public/images/. Originals stay out of public/ so they are never deployed.
// Run with: npm run images
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { menu } from "./menu-images.mjs";

const SRC = "assets/images-original";
const OUT = "public/images";

await mkdir(path.join(OUT, "menu"), { recursive: true });

// Menu photos: [source file, output id] — ids match data/menu.ts.
for (const [file, id] of menu) {
  const info = await sharp(path.join(SRC, "menu", file))
    .rotate()
    .resize({ width: 640, height: 640, fit: "cover", withoutEnlargement: true })
    .webp({ quality: 74 })
    .toFile(path.join(OUT, "menu", `${id}.webp`));
  console.log(`menu/${id}.webp  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);

  // Portrait 3:4 crop used as a framed print on the 3D gallery walls.
  await sharp(path.join(SRC, "menu", file))
    .rotate()
    .resize({ width: 480, height: 640, fit: "cover", position: "attention" })
    .webp({ quality: 72 })
    .toFile(path.join(OUT, "menu", `${id}-p.webp`));
}

// Shop logo: crop the round badge out of the original poster.
const logo = await sharp(path.join(SRC, "logo.jpg"))
  .extract({ left: 180, top: 1080, width: 1800, height: 1800 })
  .resize(512, 512)
  .webp({ quality: 82 })
  .toFile(path.join(OUT, "logo.webp"));
console.log(`logo.webp  ${(logo.size / 1024).toFixed(0)} KB`);

await sharp(path.join(SRC, "logo.jpg"))
  .extract({ left: 180, top: 1080, width: 1800, height: 1800 })
  .resize(64, 64)
  .png()
  .toFile("app/icon.png");
console.log("app/icon.png  64x64");
