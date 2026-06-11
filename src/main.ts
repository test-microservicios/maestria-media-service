import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { existsSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';

// Proto files are committed in-repo at contracts/ (synced from
// maestria-grpc-contracts). PROTO_PATH can override at runtime.
//
// Resolution order for the proto path:
//   1. $PROTO_PATH (explicit override, used by docker-compose)
//   2. <cwd>/contracts (local dev: `npm run start:dev` from repo root)
//   3. /app/protos (Docker image, where the Dockerfile copies contracts/)
//
// The third fallback is what makes `docker run` self-bootstrapping — the
// service starts cleanly with no env vars set. PROTO_PATH still wins when
// set, so docker-compose and any other orchestrator can override.
const PROTO_FILENAME = 'media.proto';

function resolveProtoPath(): string {
  const env = process.env.PROTO_PATH;
  if (env) return env;
  const devPath = join(process.cwd(), 'contracts');
  if (existsSync(join(devPath, PROTO_FILENAME))) return devPath;
  // Docker image: contracts/ is laid out at /app/protos/media.proto by
  // the standalone Dockerfile. This is the raw-`docker run` fallback.
  return '/app/protos';
}

async function bootstrap() {
  const protoPath = resolveProtoPath();
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.GRPC,
    options: {
      package: 'media',
      protoPath: join(protoPath, PROTO_FILENAME),
      url: '0.0.0.0:50053',
    },
  });
  await app.listen();
  console.log(`Media gRPC Service listening on 50053 (protoPath=${protoPath})`);
}
bootstrap();
