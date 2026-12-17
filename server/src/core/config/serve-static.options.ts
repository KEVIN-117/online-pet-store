import type { ServeStaticModuleOptions } from '@nestjs/serve-static';
import { join } from 'path';

export const serveStaticOptions: ServeStaticModuleOptions = {
  rootPath: join(__dirname, '..', '..', '..', 'public'),
  // La API no debe caer en el fallback SPA (index.html con 200).
  exclude: ['/api{/*path}'],
};
