import { Test, TestingModule } from '@nestjs/testing';
import { ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { StorageService } from '@softsurgery/nsa-storage/services/storage.service';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;
  let dataSource: { isInitialized: boolean; query: jest.Mock };

  beforeEach(async () => {
    dataSource = {
      isInitialized: true,
      query: jest.fn().mockResolvedValue([{ '1': 1 }]),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: StorageService, useValue: { getStorageType: jest.fn() } },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('health', () => {
    it('should return ok when database responds', async () => {
      await expect(appController.getHealth()).resolves.toEqual({
        message: 'ok',
        database: 'up',
        timestamp: expect.any(String),
      });
      expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
    });

    it('should throw ServiceUnavailableException when database ping fails', async () => {
      dataSource.query.mockRejectedValueOnce(new Error('connection refused'));

      await expect(appController.getHealth()).rejects.toThrow(
        ServiceUnavailableException,
      );
    });
  });
});
