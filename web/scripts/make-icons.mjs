// Genera le icone PNG dell'app (cuore bianco su sfondo rosa) senza dipendenze.
// Lancia: npm run icons  -> public/icons/*.png
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const BG = [233, 30, 99];
const FG = [255, 255, 255];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) {
    c = (crc ^ b) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

// Cuore: (x² + y² - 1)³ - x² y³ <= 0. "scale" = quanta parte dell'icona occupa.
function insideHeart(px, py, size, scale) {
  const x = ((px + 0.5) / size - 0.5) * (2.6 / scale);
  const y = -((py + 0.5) / size - 0.5) * (2.6 / scale) + 0.15;
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
}

function png(size, scale) {
  const ss = 4; // supersampling per bordi morbidi
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      let hits = 0;
      for (let sy = 0; sy < ss; sy++)
        for (let sx = 0; sx < ss; sx++)
          if (insideHeart(x * ss + sx, y * ss + sy, size * ss, scale)) hits++;
      const t = hits / (ss * ss);
      for (let c = 0; c < 3; c++) row[1 + x * 3 + c] = Math.round(BG[c] * (1 - t) + FG[c] * t);
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const out = new URL("../public/icons/", import.meta.url);
writeFileSync(new URL("icon-192.png", out), png(192, 0.62));
writeFileSync(new URL("icon-512.png", out), png(512, 0.62));
writeFileSync(new URL("maskable-512.png", out), png(512, 0.45)); // più margine: Android ritaglia a cerchio
writeFileSync(new URL("apple-touch-icon.png", out), png(180, 0.6));
console.log("Icone scritte in public/icons/");
