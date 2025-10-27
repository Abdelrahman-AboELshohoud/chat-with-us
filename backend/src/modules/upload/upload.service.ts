import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UploadService {
  constructor(private configService: ConfigService) {}

  validateFile(file: Express.Multer.File, allowedTypes: string[]): void {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const maxSize = this.configService.get<number>('MAX_FILE_SIZE') || 5242880;

    if (file.size > maxSize) {
      throw new BadRequestException(`File size exceeds ${maxSize / 1024 / 1024}MB limit`);
    }

    const fileExt = extname(file.originalname).toLowerCase();
    if (!allowedTypes.includes(fileExt)) {
      throw new BadRequestException(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`);
    }
  }

  generateFileName(originalName: string): string {
    const fileExt = extname(originalName);
    return `${uuidv4()}${fileExt}`;
  }

  getFileUrl(filename: string): string {
    const port = this.configService.get<number>('PORT') || 3001;
    return `http://localhost:${port}/uploads/${filename}`;
  }
}
