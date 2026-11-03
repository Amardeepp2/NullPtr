import swaggerJSDoc from 'swagger-jsdoc';
import { env } from '../config/env.js';

const options: swaggerJSDoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Null Pointer (∅*) API',
      version: '1.0.0',
      description: 'Production API specification for Null Pointer placement & interview prep platform.',
      contact: {
        name: 'Null Pointer Team',
        url: env.APP_URL,
      },
    },
    servers: [
      {
        url: `${env.API_URL}/api/v1`,
        description: 'Primary API server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your 15-minute access JWT token',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/modules/**/*.ts', './src/server.ts'],
};

export const swaggerSpec = swaggerJSDoc(options);

