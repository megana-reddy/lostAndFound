import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';

let configured = false;

/**
 * Checks whether all required Cloudinary credentials are set.
 */
export function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  return Boolean(cloudName && apiKey && apiSecret);
}

/**
 * Configures and returns the Cloudinary v2 client.
 * Media upload and deletion workflows are implemented in Phase 2.
 */
export function getCloudinaryClient() {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary environment variables are not fully configured.');
  }

  if (!configured) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
    configured = true;
  }

  return cloudinary;
}
