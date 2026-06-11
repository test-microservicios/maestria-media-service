import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { existsSync } from 'fs';
import { join } from 'path';
import { AppController } from './app.controller';
import { MediaService } from './media.service';

// Proto files are committed in-repo at contracts/ (synced from
// maestria-grpc-contracts). PROTO_PATH can override at runtime.
const PROTO_FILENAME = 'catalog.proto';

function resolveProtoPath(): string {
  const env = process.env.PROTO_PATH;
  if (env) return env;
  const devPath = join(process.cwd(), 'contracts');
  if (existsSync(join(devPath, PROTO_FILENAME))) return devPath;
  return '/app/protos';
}

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'CATALOG_SERVICE',
        transport: Transport.GRPC,
        options: {
          package: 'catalog',
          protoPath: join(resolveProtoPath(), PROTO_FILENAME),
          url: process.env.CATALOG_SERVICE_URL || 'localhost:50052',
        },
      },
    ]),
  ],
  controllers: [AppController],
  providers: [MediaService],
})
export class AppModule {}
