import 'reflect-metadata';

import { buildContainer } from './infrastructure/di/container';
import { createHttpApp } from './interfaces/http/app';

const bootstrap = async () => {
  const { container, orm, config } = await buildContainer();
  const app = await createHttpApp(container);

  app.addHook('onClose', async () => {
    await orm.close(true);
  });

  await app.listen({ port: config.port, host: '0.0.0.0' });
};

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
