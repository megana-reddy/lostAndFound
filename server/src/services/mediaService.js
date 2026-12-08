import { getCloudinaryClient, isCloudinaryConfigured } from '../config/cloudinary.js';
import AppError from '../utils/AppError.js';

const CLOUDINARY_FOLDER = 'lost-and-found-detective/items';

/**
 * Uploads an image buffer to Cloudinary when configured.
 * Never fakes uploads or invents credentials when Cloudinary is unconfigured.
 */
export async function uploadItemImage(file, altText = '') {
  if (!file) {
    return null;
  }

  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Image uploads are unavailable because Cloudinary credentials are not configured. Submit the item without an image or configure Cloudinary in server/.env.',
      503
    );
  }

  const cloudinary = getCloudinaryClient();

  const uploadResult = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: CLOUDINARY_FOLDER,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          reject(new AppError(`Cloudinary image upload failed: ${error.message}`, 502));
          return;
        }
        resolve(result);
      }
    );

    stream.end(file.buffer);
  });

  return {
    url: uploadResult.secure_url,
    publicId: uploadResult.public_id,
    altText: altText || 'Reported item image',
  };
}

/**
 * Best-effort cleanup of a previously uploaded Cloudinary asset.
 */
export async function deleteItemImage(publicId) {
  if (!publicId || !isCloudinaryConfigured()) {
    return { deleted: false };
  }

  try {
    const cloudinary = getCloudinaryClient();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return { deleted: true };
  } catch (error) {
    console.warn('[Media] Failed to delete Cloudinary image:', error.message);
    return { deleted: false };
  }
}
