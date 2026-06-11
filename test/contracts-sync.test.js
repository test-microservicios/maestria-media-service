// Test: the local contracts/ directory in maestria-media-service must
// be a byte-equal copy of the corresponding .proto from
// maestria-grpc-contracts. This is a defensive gate against the local copy
// silently drifting from the source of truth.
//
// Note on the missing-source branch: per-service CI runs without the
// maestria-grpc-contracts sibling checked out, so the canonical
// source is intentionally not present in that environment. The test
// therefore skips the byte-equal assertion in that case but emits a
// visible warning so the skip is never silent. Run this test in an
// environment where ../maestria-grpc-contracts is available to
// actually enforce drift detection.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const GRPC_CONTRACTS = path.resolve(ROOT, '..', 'maestria-grpc-contracts');

describe('maestria-media-service contracts/ sync with maestria-grpc-contracts', () => {
 it('the local contracts/media.proto is a byte-equal copy of the source', () => {
 const localPath = path.join(ROOT, 'contracts', 'media.proto');
 const sourcePath = path.join(GRPC_CONTRACTS, 'media.proto');

 if (!fs.existsSync(sourcePath)) {
 // eslint-disable-next-line no-console
 console.warn(
 `[contracts-sync] canonical source not found at ${sourcePath} — skipping drift check. ` +
 'Run with ../maestria-grpc-contracts present to enforce sync.',
 );
 return;
 }

 const local = fs.readFileSync(localPath, 'utf8');
 const source = fs.readFileSync(sourcePath, 'utf8');
 expect(local).toBe(source);
 });

 it('the local contracts/catalog.proto is a byte-equal copy of the source (consumed via gRPC client)', () => {
 const localPath = path.join(ROOT, 'contracts', 'catalog.proto');
 const sourcePath = path.join(GRPC_CONTRACTS, 'catalog.proto');

 if (!fs.existsSync(sourcePath)) {
 // eslint-disable-next-line no-console
 console.warn(
 `[contracts-sync] canonical source not found at ${sourcePath} — skipping drift check. ` +
 'Run with ../maestria-grpc-contracts present to enforce sync.',
 );
 return;
 }

 const local = fs.readFileSync(localPath, 'utf8');
 const source = fs.readFileSync(sourcePath, 'utf8');
 expect(local).toBe(source);
 });

 it('the local contracts/index.ts is a byte-equal copy of the source', () => {
 const localPath = path.join(ROOT, 'contracts', 'index.ts');
 const sourcePath = path.join(GRPC_CONTRACTS, 'index.ts');

 if (!fs.existsSync(sourcePath)) {
 // eslint-disable-next-line no-console
 console.warn(
 `[contracts-sync] canonical source not found at ${sourcePath} — skipping drift check. ` +
 'Run with ../maestria-grpc-contracts present to enforce sync.',
 );
 return;
 }

 const local = fs.readFileSync(localPath, 'utf8');
 const source = fs.readFileSync(sourcePath, 'utf8');
 expect(local).toBe(source);
 });
});
