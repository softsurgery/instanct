import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as fsp from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { OtaUpdatesService } from '@softsurgery/ota-updates';

describe('OtaUpdatesService', () => {
  let tempDir: string;
  let service: OtaUpdatesService;

  beforeEach(async () => {
    tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'expo-updates-test-'));
    service = new OtaUpdatesService({
      storageDir: tempDir,
      uploadToken: 'test-secret-token',
      appName: 'Instanct',
      appSlug: 'instanct-mobile-app',
    });
  });

  afterEach(async () => {
    await fsp.rm(tempDir, { recursive: true, force: true });
  });

  it('verifies upload tokens strictly', () => {
    expect(() => service.verifyUploadToken('test-secret-token')).not.toThrow();
    expect(() => service.verifyUploadToken('wrong-token')).toThrow(
      UnauthorizedException,
    );
    expect(() => service.verifyUploadToken(undefined)).toThrow(
      UnauthorizedException,
    );
  });

  it('rejects path traversal in asset paths and segments', () => {
    expect(() => service.validateSegment('../etc', 'channel')).toThrow(
      BadRequestException,
    );
    expect(() =>
      service.resolveSafeRelativePath(tempDir, '../../secret.txt'),
    ).toThrow(BadRequestException);
    expect(() =>
      service.resolveSafeRelativePath(tempDir, '/etc/passwd'),
    ).toThrow(BadRequestException);
  });

  it('returns noUpdateAvailable directive when no release exists', async () => {
    const res = await service.getManifestResponse({
      platformHeader: 'ios',
      runtimeVersionHeader: '1.2.1',
      channelHeader: 'production',
      protocolVersionHeader: '1',
      baseUrl: 'https://api.instanct.com',
    });

    expect(res.kind).toBe('noUpdateAvailable');
    expect(res.protocolVersion).toBe(1);
    expect(res.body).toContain('"type":"noUpdateAvailable"');
  });

  it('publishes, activates, serves manifest, and skips identical currentUpdateId', async () => {
    const metadata = {
      version: 0,
      bundler: 'metro',
      fileMetadata: {
        ios: {
          bundle: '_expo/static/js/ios/entry.hbc',
          assets: [{ path: 'assets/logohash', ext: 'png' }],
        },
      },
    };

    await service.saveReleaseFile({
      channel: 'preview',
      runtimeVersion: '1.2.1',
      releaseId: 'rel-1',
      relativePath: 'metadata.json',
      content: Buffer.from(JSON.stringify(metadata)),
    });
    await service.saveReleaseFile({
      channel: 'preview',
      runtimeVersion: '1.2.1',
      releaseId: 'rel-1',
      relativePath: '_expo/static/js/ios/entry.hbc',
      content: Buffer.from('hermes-bytecode-v1'),
    });
    await service.saveReleaseFile({
      channel: 'preview',
      runtimeVersion: '1.2.1',
      releaseId: 'rel-1',
      relativePath: 'assets/logohash',
      content: Buffer.from('fake-png-bytes'),
    });

    await service.activateRelease({
      channel: 'preview',
      runtimeVersion: '1.2.1',
      releaseId: 'rel-1',
    });

    const manifestRes = await service.getManifestResponse({
      platformHeader: 'ios',
      runtimeVersionHeader: '1.2.1',
      channelHeader: 'preview',
      protocolVersionHeader: '1',
      acceptHeader: 'application/json',
      baseUrl: 'https://api.instanct.com',
    });

    expect(manifestRes.kind).toBe('manifest');
    const parsed = JSON.parse(manifestRes.body);
    expect(parsed.runtimeVersion).toBe('1.2.1');
    expect(parsed.launchAsset.url).toContain('/api/updates/assets?');
    expect(parsed.assets).toHaveLength(1);
    expect(parsed.assets[0].fileExtension).toBe('.png');

    const upToDateRes = await service.getManifestResponse({
      platformHeader: 'ios',
      runtimeVersionHeader: '1.2.1',
      channelHeader: 'preview',
      protocolVersionHeader: '1',
      currentUpdateIdHeader: parsed.id,
      baseUrl: 'https://api.instanct.com',
    });
    expect(upToDateRes.kind).toBe('noUpdateAvailable');
  });
});
