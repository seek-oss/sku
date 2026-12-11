import { describe, beforeAll, afterAll, it, expect } from 'vitest';
import { getAppSnapshot } from '@sku-private/playwright';
import { rm } from 'node:fs/promises';
import { dirContentsToObject, getPort } from '@sku-private/test-utils';
import { scopeToFixture } from '@sku-private/testing-library';

const { sku, fixturePath, node, exec } = scopeToFixture(
  'typescript-css-modules',
);

const distDir = fixturePath('dist');

describe('typescript-css-modules', () => {
  describe('build', async () => {
    const port = await getPort();
    const url = `http://localhost:${port}`;

    beforeAll(async () => {
      const build = await sku('build');
      await expect(build).toMatchExitCode(0);
    });

    afterAll(async () => {
      // Clean up dist dir to prevent pollution of linted files in lint test
      await rm(distDir, { recursive: true, force: true });
    });

    it('should create valid app', async () => {
      const serve = await sku('serve', ['--strict-port', `--port=${port}`]);
      expect(await serve.findByText('Server started')).toBeInTheConsole();

      const app = await getAppSnapshot({ url });
      expect(app).toMatchSnapshot();
    });

    it('should generate the expected files', async () => {
      const files = await dirContentsToObject(distDir);
      expect(files).toMatchSnapshot();
    });
  });

  describe('build-ssr', async () => {
    const backendUrl = `http://localhost:8010`;

    beforeAll(async () => {
      const buildSsr = await sku('build-ssr', ['--config=sku-ssr.config.ts']);
      await expect(buildSsr).toMatchExitCode(0);
    });

    afterAll(async () => {
      // Clean up dist dir to prevent pollution of linted files in lint test
      await rm(distDir, { recursive: true, force: true });
    });

    it('should create valid app', async () => {
      await node(['dist/server/server.cjs']);
      const assetServer = await exec('pnpm', ['run', 'start:asset-server']);
      expect(await assetServer.findByText('serving dist')).toBeInTheConsole();

      const app = await getAppSnapshot({ url: backendUrl });
      expect(app).toMatchSnapshot();
    });

    it('should generate the expected files', async () => {
      const files = await dirContentsToObject(distDir, ['.cjs', '.js', '.css']);
      expect(files).toMatchSnapshot();
    });
  });

  describe('start', async () => {
    it('should start a development server', async () => {
      const port = await getPort();
      const devServerUrl = `http://localhost:${port}`;

      const start = await sku('start', ['--strict-port', `--port=${port}`]);
      expect(
        await start.findByText('Starting development server'),
      ).toBeInTheConsole();

      const snapshot = await getAppSnapshot({ url: devServerUrl });
      expect(snapshot).toMatchSnapshot();
    });
  });

  describe('test', () => {
    it('should handle Vanilla Extract styles in tests', async () => {
      const test = await sku('test', ['--run']);
      expect(
        await test.findByText('Test Files 1 passed (1)'),
      ).toBeInTheConsole();
      await expect(test).toMatchExitCode(0);
    });
  });

  describe('lint', () => {
    it('should handle tsc and eslint', async () => {
      // run build first to ensure typescript declarations are generated
      const build = await sku('build');
      await expect(build).toMatchExitCode(0);

      const lint = await sku('lint');
      await expect(lint).toMatchExitCode(0);
    });
  });
});
