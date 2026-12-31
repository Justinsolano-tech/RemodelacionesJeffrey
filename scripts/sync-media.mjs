import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { IMAGE_DIMENSIONS as CURRENT_DIMENSIONS } from '../src/data/mediaMeta.js';

/**
 * SINCRONIZADOR AUTOMÁTICO DE MINIATURAS Y DIMENSIONES (`npm run media:sync`)
 * ===========================================================================
 * 1. Escanea recursivamente todas las imágenes en `public/images/Trabajos/`.
 * 2. Genera en `public/images/optimized/thumbs/` únicamente las miniaturas faltantes
 *    (máximo 680 px en su lado mayor, calidad JPEG 82 %) sin tocar ni recomprimir
 *    miniaturas ya existentes en el repositorio.
 * 3. Lee las dimensiones reales (`width` x `height`) directamente desde las cabeceras
 *    binarias JPEG / PNG / WebP (cero dependencias npm) y actualiza `src/data/mediaMeta.js`.
 */

const ROOT = path.resolve(import.meta.dirname, '..');
const ORIG_DIR = path.join(ROOT, 'public', 'images', 'Trabajos');
const THUMB_DIR = path.join(ROOT, 'public', 'images', 'optimized', 'thumbs');
const META_FILE = path.join(ROOT, 'src', 'data', 'mediaMeta.js');
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_THUMB_SIDE = 680;

/**
 * Lee la etiqueta EXIF Orientation (0x0112) de un segmento APP1 (FFE1) en JPEG.
 * Devuelve un valor entre 1 y 8 (1 si no existe o no aplica).
 * @param {Buffer} buf
 * @returns {number}
 */
function readJpegExifOrientation(buf) {
  if (buf.length < 12 || buf[0] !== 0xff || buf[1] !== 0xd8) return 1;
  let offset = 2;

  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) break;
    while (offset < buf.length && buf[offset] === 0xff) offset++;
    if (offset >= buf.length) break;

    const marker = buf[offset++];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) continue;

    if (offset + 2 > buf.length) break;
    const segLength = buf.readUInt16BE(offset);
    if (segLength < 2 || offset + segLength > buf.length) break;

    // APP1 (0xE1) con cabecera "Exif\0\0"
    if (
      marker === 0xe1 &&
      segLength >= 14 &&
      buf.toString('ascii', offset + 2, offset + 8) === 'Exif\0\0'
    ) {
      const tiffStart = offset + 8;
      const endian = buf.toString('ascii', tiffStart, tiffStart + 2);
      const isLE = endian === 'II';
      if (!isLE && endian !== 'MM') return 1;

      const readU16 = (pos) => (isLE ? buf.readUInt16LE(pos) : buf.readUInt16BE(pos));
      const readU32 = (pos) => (isLE ? buf.readUInt32LE(pos) : buf.readUInt32BE(pos));

      if (tiffStart + 8 > buf.length || readU16(tiffStart + 2) !== 0x002a) return 1;
      const ifd0Offset = readU32(tiffStart + 4);
      const ifd0 = tiffStart + ifd0Offset;
      if (ifd0 + 2 > offset + segLength) return 1;

      const entries = readU16(ifd0);
      for (let i = 0; i < entries; i++) {
        const entryPos = ifd0 + 2 + i * 12;
        if (entryPos + 12 > offset + segLength) break;
        if (readU16(entryPos) === 0x0112) {
          const val = readU16(entryPos + 8);
          return val >= 1 && val <= 8 ? val : 1;
        }
      }
      return 1;
    }

    offset += segLength;
  }

  return 1;
}

/**
 * Extrae ancho y alto intrínsecos leyendo los bytes de cabecera de JPEG, PNG o WebP
 * (respetando la orientación EXIF 5..8 en JPEG, igual que los navegadores modernos).
 * @param {string} filePath
 * @returns {{ w: number, h: number }}
 */
export function readImageDimensions(filePath) {
  const buf = fs.readFileSync(filePath);

  // PNG: firma 89 50 4E 47 0D 0A 1A 0A + chunk IHDR
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return {
      w: buf.readUInt32BE(16),
      h: buf.readUInt32BE(20),
    };
  }

  // WebP: RIFF....WEBP
  if (
    buf.length >= 30 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const chunkType = buf.toString('ascii', 12, 16);
    if (chunkType === 'VP8 ') {
      return {
        w: buf.readUInt16LE(26) & 0x3fff,
        h: buf.readUInt16LE(28) & 0x3fff,
      };
    }
    if (chunkType === 'VP8L') {
      const b0 = buf[21];
      const b1 = buf[22];
      const b2 = buf[23];
      const b3 = buf[24];
      return {
        w: 1 + (((b1 & 0x3f) << 8) | b0),
        h: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
      };
    }
    if (chunkType === 'VP8X') {
      return {
        w: 1 + buf.readUIntLE(24, 3),
        h: 1 + buf.readUIntLE(27, 3),
      };
    }
  }

  // JPEG: FF D8 ... marcadores SOFn (C0..CF excepto C4, C8, CC)
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    const orientation = readJpegExifOrientation(buf);
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset++;
        continue;
      }
      // Saltar bytes de relleno 0xFF consecutivos
      while (offset < buf.length && buf[offset] === 0xff) {
        offset++;
      }
      if (offset >= buf.length) break;

      const marker = buf[offset];
      offset++;

      // Marcadores sin longitud de segmento
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        continue;
      }

      if (offset + 2 > buf.length) break;
      const segLength = buf.readUInt16BE(offset);
      if (segLength < 2 || offset + segLength > buf.length) break;

      const isSof =
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc;

      if (isSof) {
        const rawH = buf.readUInt16BE(offset + 3);
        const rawW = buf.readUInt16BE(offset + 5);
        // Orientaciones EXIF 5, 6, 7 y 8 intercambian ancho y alto al mostrarse
        return orientation >= 5 ? { w: rawH, h: rawW } : { w: rawW, h: rawH };
      }

      offset += segLength;
    }
  }

  throw new Error(`No se pudieron leer las dimensiones de imagen: ${filePath}`);
}

/**
 * Recorre recursivamente un directorio devolviendo rutas relativas con `/`.
 * @param {string} baseDir
 * @param {string} [subDir='']
 * @returns {string[]}
 */
function walkImages(baseDir, subDir = '') {
  const absDir = path.join(baseDir, subDir);
  if (!fs.existsSync(absDir)) return [];

  const results = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const relPath = subDir ? `${subDir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (entry.name === 'videos') continue;
      results.push(...walkImages(baseDir, relPath));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (IMAGE_EXTENSIONS.has(ext)) {
        results.push(relPath);
      }
    }
  }
  return results;
}

/**
 * Genera miniaturas faltantes usando herramientas nativas del sistema operativo
 * (`System.Drawing` en Windows, `sips` en macOS o `magick`/`cwebp` si están instalados)
 * sin agregar dependencias pesadas al proyecto ni recomprimir miniaturas existentes.
 *
 * @param {Array<{ origAbs: string, thumbAbs: string }>} missingList
 */
function generateMissingThumbnails(missingList) {
  if (missingList.length === 0) return;

  for (const item of missingList) {
    fs.mkdirSync(path.dirname(item.thumbAbs), { recursive: true });
  }

  if (process.platform === 'win32') {
    const payloadJson = JSON.stringify(missingList);
    const psScript = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$items = @(ConvertFrom-Json $env:SYNC_MEDIA_ITEMS)
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 82L)

foreach ($it in $items) {
  $img = [System.Drawing.Image]::FromFile($it.origAbs)
  # Aplicar rotación física si la imagen trae etiqueta EXIF Orientation (0x0112 = 274)
  if ($img.PropertyIdList -contains 274) {
    $orient = [int]$img.GetPropertyItem(274).Value[0]
    switch ($orient) {
      2 { $img.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX) }
      3 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
      4 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipX) }
      5 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipX) }
      6 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
      7 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipX) }
      8 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
    }
    $img.RemovePropertyItem(274)
  }
  $ow = $img.Width
  $oh = $img.Height
  $max = ${MAX_THUMB_SIDE}.0
  if ($ow -le $max -and $oh -le $max) {
    $tw = $ow; $th = $oh
  } elseif ($ow -ge $oh) {
    $tw = ${MAX_THUMB_SIDE}
    $th = [int][math]::Round($oh * ($max / $ow))
  } else {
    $th = ${MAX_THUMB_SIDE}
    $tw = [int][math]::Round($ow * ($max / $oh))
  }
  $bmp = New-Object System.Drawing.Bitmap($tw, $th)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.DrawImage($img, 0, 0, $tw, $th)
  $ext = [System.IO.Path]::GetExtension($it.thumbAbs).ToLowerInvariant()
  if ($ext -eq '.png') {
    $bmp.Save($it.thumbAbs, [System.Drawing.Imaging.ImageFormat]::Png)
  } else {
    $bmp.Save($it.thumbAbs, $jpegCodec, $encParams)
  }
  $g.Dispose()
  $bmp.Dispose()
  $img.Dispose()
}
`;
    execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
      env: { ...process.env, SYNC_MEDIA_ITEMS: payloadJson },
      stdio: 'inherit',
    });
    return;
  }

  if (process.platform === 'darwin') {
    for (const item of missingList) {
      fs.copyFileSync(item.origAbs, item.thumbAbs);
      execFileSync('sips', ['-Z', String(MAX_THUMB_SIDE), item.thumbAbs], { stdio: 'ignore' });
    }
    return;
  }

  for (const item of missingList) {
    execFileSync('magick', [item.origAbs, '-resize', `${MAX_THUMB_SIDE}x${MAX_THUMB_SIDE}>`, '-quality', '82', item.thumbAbs], {
      stdio: 'inherit',
    });
  }
}

export function syncMedia({ write = true } = {}) {
  const discovered = walkImages(ORIG_DIR);
  const missingThumbs = [];

  for (const relPath of discovered) {
    const origAbs = path.join(ORIG_DIR, ...relPath.split('/'));
    const thumbAbs = path.join(THUMB_DIR, ...relPath.split('/'));
    if (!fs.existsSync(thumbAbs)) {
      missingThumbs.push({ relPath, origAbs, thumbAbs });
    }
  }

  if (missingThumbs.length > 0 && write) {
    console.log(`Generando ${missingThumbs.length} miniatura(s) faltante(s)...`);
    generateMissingThumbnails(missingThumbs);
  }

  // Preservar el orden previo de claves en mediaMeta.js y añadir nuevas ordenadas al final
  const existingKeys = Object.keys(CURRENT_DIMENSIONS || {});
  const discoveredSet = new Set(discovered);
  const orderedKeys = [
    ...existingKeys.filter((k) => discoveredSet.has(k)),
    ...discovered.filter((k) => !existingKeys.includes(k)).sort((a, b) => a.localeCompare(b)),
  ];

  const entries = orderedKeys.map((relPath) => {
    const origAbs = path.join(ORIG_DIR, ...relPath.split('/'));
    const thumbAbs = path.join(THUMB_DIR, ...relPath.split('/'));
    const orig = readImageDimensions(origAbs);
    const thumb = fs.existsSync(thumbAbs) ? readImageDimensions(thumbAbs) : orig;
    return { relPath, orig, thumb };
  });

  const lines = [
    '/**',
    ' * DIMENSIONES INTRÍNSECAS DE LAS FOTOGRAFÍAS DEL PORTAFOLIO',
    ' * =========================================================',
    ' * Calculadas directamente de las cabeceras JPEG en /public/images/Trabajos y',
    ' * /public/images/optimized/thumbs para reservar el espacio exacto (evitar CLS)',
    ' * y construir atributos srcset precisos sin dependencias externas.',
    ' */',
    'export const IMAGE_DIMENSIONS = Object.freeze({',
    ...entries.map(
      ({ relPath, orig, thumb }) =>
        `  '${relPath}': { orig: { w: ${orig.w}, h: ${orig.h} }, thumb: { w: ${thumb.w}, h: ${thumb.h} } },`
    ),
    '});',
  ];

  const nextContent = lines.join('\n');
  const currentContent = fs.existsSync(META_FILE)
    ? fs.readFileSync(META_FILE, 'utf8').replace(/\r\n/g, '\n').trimEnd()
    : '';

  if (write && currentContent !== nextContent) {
    fs.writeFileSync(META_FILE, `${nextContent}\n`, 'utf8');
    console.log(`Actualizado src/data/mediaMeta.js con ${entries.length} entradas.`);
  } else if (write) {
    console.log(
      `Sincronización verificada: ${entries.length} imágenes al día (0 miniaturas nuevas requeridas, mediaMeta.js sin cambios).`
    );
  }

  return {
    totalImages: entries.length,
    generatedThumbnails: missingThumbs.length,
    entries,
  };
}

// Ejecutar si se invoca directamente por CLI (`node scripts/sync-media.mjs`)
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  syncMedia({ write: true });
}
