import multer from 'multer';
import AppError from '../utils/AppError.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError('Only JPEG, PNG, and WebP images are allowed.', 400));
      return;
    }
    cb(null, true);
  },
});

/**
 * Parses an optional single image upload (`multipart/form-data`) while still
 * allowing standard `application/json` requests without a file.
 */
export function uploadSingleImage(fieldName = 'image') {
  const middleware = upload.single(fieldName);

  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) {
        next();
        return;
      }

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          next(new AppError('Image file size must not exceed 5 MB.', 400));
          return;
        }
        next(new AppError(`Image upload error: ${err.message}`, 400));
        return;
      }

      next(err);
    });
  };
}
