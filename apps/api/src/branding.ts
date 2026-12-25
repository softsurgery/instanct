import { Logger } from '@nestjs/common';

export const branding = (logger: Logger, version?: string) => {
  logger.log(`██ ▄▄  ▄▄  ▄▄▄▄ ▄▄▄▄▄▄ ▄▄▄  ▄▄  ▄▄  ▄▄▄▄ ▄▄▄▄▄▄ `);
  logger.log(`██ ███▄██ ███▄▄   ██  ██▀██ ███▄██ ██▀▀▀   ██   `);
  logger.log(
    `██ ██ ▀██ ▄▄██▀   ██  ██▀██ ██ ▀██ ▀████   ██   ${version ? `v${version}` : ''}`,
  );
};
