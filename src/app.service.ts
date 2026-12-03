import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'Finance API',
      version: '1.0.0',
      docs: '/docs',
      stack: ['NestJS 12', 'Prisma 6', 'PostgreSQL (Neon)', 'JWT + argon2'],
    };
  }
}
