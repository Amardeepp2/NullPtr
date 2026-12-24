import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { env } from '../config/env.js';
import fs from 'fs';
import path from 'path';
import { logger } from './logger.js';

export interface UploadResult {
  fileUrl: string;
  filePublicId: string;
  fileSize: number;
  fileType: string;
}

export interface StorageProvider {
  uploadFile(filePath: string, originalName: string, mimeType: string): Promise<UploadResult>;
  deleteFile(publicId: string, mimeType?: string): Promise<boolean>;
  getDownloadUrl(fileUrl: string, publicId?: string): Promise<string>;
}

// 1. Cloudinary Storage Provider
export class CloudinaryStorageProvider implements StorageProvider {
  constructor() {
    if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
      cloudinary.config({
        cloud_name: env.CLOUDINARY_CLOUD_NAME,
        api_key: env.CLOUDINARY_API_KEY,
        api_secret: env.CLOUDINARY_API_SECRET,
      });
    }
  }

  async uploadFile(filePath: string, originalName: string, mimeType: string): Promise<UploadResult> {
    try {
      const isImage = mimeType.startsWith('image/');
      const resourceType = isImage ? 'image' : 'raw';

      const ext = path.extname(originalName).toLowerCase();
      const safeBase =
        path
          .basename(originalName, ext)
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .replace(/_+/g, '_')
          .replace(/^_|_$/g, '')
          .slice(0, 60) || 'resource';
      // Cloudinary preserves the extension for `raw` resources only when included in public_id
      const publicId = resourceType === 'raw' ? `${safeBase}_${Date.now()}${ext}` : `${safeBase}_${Date.now()}`;

      const stats = fs.statSync(filePath);
      const result: UploadApiResponse = await cloudinary.uploader.upload(filePath, {
        folder: 'nullpointer_knest',
        resource_type: resourceType,
        public_id: publicId,
        overwrite: false,
      });

      // Cleanup local temp file after upload
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        logger.warn({ err, filePath }, 'Failed to delete local temp file after Cloudinary upload');
      }

      return {
        fileUrl: result.secure_url,
        filePublicId: result.public_id,
        fileSize: stats.size,
        fileType: mimeType,
      };
    } catch (error) {
      logger.error({ error, filePath }, 'Cloudinary upload error');
      throw error;
    }
  }

  async deleteFile(publicId: string, mimeType?: string): Promise<boolean> {
    try {
      const isImage = mimeType?.startsWith('image/');
      const resourceType = isImage ? 'image' : 'raw';
      const res = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
      return res.result === 'ok';
    } catch (error) {
      logger.error({ error, publicId }, 'Cloudinary delete error');
      return false;
    }
  }

  async getDownloadUrl(fileUrl: string): Promise<string> {
    return fileUrl;
  }
}

// 2. Local Disk Storage Provider (Fallback for local dev without Cloudinary keys)
export class LocalStorageProvider implements StorageProvider {
  private uploadsDir: string;

  constructor() {
    this.uploadsDir = path.resolve(process.cwd(), 'uploads');
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  async uploadFile(filePath: string, originalName: string, mimeType: string): Promise<UploadResult> {
    const stats = fs.statSync(filePath);
    const fileName = `${Date.now()}-${originalName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const destPath = path.join(this.uploadsDir, fileName);

    fs.copyFileSync(filePath, destPath);
    try {
      fs.unlinkSync(filePath);
    } catch {
      // Ignore
    }

    const fileUrl = `${env.API_URL}/uploads/${fileName}`;

    return {
      fileUrl,
      filePublicId: fileName,
      fileSize: stats.size,
      fileType: mimeType,
    };
  }

  async deleteFile(publicId: string): Promise<boolean> {
    try {
      const filePath = path.join(this.uploadsDir, publicId);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return true;
    } catch {
      return false;
    }
  }

  async getDownloadUrl(fileUrl: string): Promise<string> {
    return fileUrl;
  }
}

// Factory instantiation
export const storageProvider: StorageProvider =
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ? new CloudinaryStorageProvider()
    : new LocalStorageProvider();

