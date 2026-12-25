import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { v4 as uuid } from 'uuid';
import { AppError } from '../utils/errors';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB max
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new AppError('Only JPEG, PNG, WebP, and AVIF images are allowed', 400, 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});

export async function saveOptimizedImage(
  buffer: Buffer,
  folder: 'products' | 'returns' | 'avatars',
  width = 1200
): Promise<string> {
  const dir = path.resolve(process.cwd(), 'uploads', folder);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const filename = `${uuid()}.webp`;
  const outputPath = path.join(dir, filename);

  await sharp(buffer)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 86 })
    .toFile(outputPath);

  return `/uploads/${folder}/${filename}`;
}
