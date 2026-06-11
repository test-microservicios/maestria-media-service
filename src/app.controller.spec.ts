import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { MediaService } from './media.service';

// AppController injects MediaService (which depends on a CATALOG_SERVICE
// gRPC client + an S3Client). The default `useValue: {}` provider is
// enough to satisfy DI for the shape tests below — none of the gRPC
// methods are actually invoked, so we don't need a real catalog gRPC
// client or S3 backend in the unit suite.
describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: MediaService,
          useValue: {},
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('gRPC controller shape', () => {
    it('should be defined', () => {
      expect(appController).toBeDefined();
    });
  });
});
