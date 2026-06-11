// Test: maestria-media-service must be a standalone polyrepo
// (service-autonomy spec, scenario "Independent service repo").
//
// Encodes the contract for slice4 (PR 4):
// - repo has its own Dockerfile, docker-compose.yml, CI workflow
// - proto loading is repo-local (contracts/ directory, not ../grpc-contracts)
// - main.ts reads contracts from join(process.cwd(), 'contracts')
// - Dockerfile copies contracts/ -> /app/protos/
// - docker-compose joins the external maestria_network from maestria-infra
// - README explicitly declares `maestria-media-service` as the media
//   ownership boundary (service-autonomy spec, "Explicit autonomy
//   exceptions" scenario — Auth0 lives at gateway; media is owned here).
//
// The polyrepo design states that each service repo is independently
// buildable and deployable. A monorepo-only artifact (e.g. ../grpc-contracts
// proto path) is a regression.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const FORBIDDEN_MONOREPO_HINTS = [
 '../grpc-contracts',
];

function readIfExists(p) {
 if (!fs.existsSync(p)) return null;
 return fs.readFileSync(p, 'utf8');
}

describe('maestria-media-service standalone autonomy', () => {
 describe('repo layout', () => {
 it('has its own Dockerfile at the repo root', () => {
 expect(fs.existsSync(path.join(ROOT, 'Dockerfile'))).toBe(true);
 });

 it('has its own docker-compose.yml at the repo root', () => {
 expect(fs.existsSync(path.join(ROOT, 'docker-compose.yml'))).toBe(true);
 });

 it('has a CI workflow under .github/workflows/ci.yml', () => {
 expect(fs.existsSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'))).toBe(true);
 });

 it('has its own README at the repo root', () => {
 expect(fs.existsSync(path.join(ROOT, 'README.md'))).toBe(true);
 });

 it('has a local contracts/ directory for proto consumption', () => {
 expect(fs.existsSync(path.join(ROOT, 'contracts'))).toBe(true);
 });
 });

 describe('proto consumption (grpc-contracts-distribution)', () => {
 it('contracts/ contains media.proto (the proto this service implements)', () => {
 expect(fs.existsSync(path.join(ROOT, 'contracts', 'media.proto'))).toBe(true);
 });

 it('contracts/ contains catalog.proto (proto of the catalog gRPC client this service consumes)', () => {
 // media-service uses a CATALOG_SERVICE gRPC client (it calls
 // UpdateLessonVideo on confirmVideoUpload). The catalog.proto is its
 // compiled-by-grpc-loader dependency. Mirroring it here is the
 // local-copy pattern from grpc-contracts-distribution.
 expect(fs.existsSync(path.join(ROOT, 'contracts', 'catalog.proto'))).toBe(true);
 });

 it('contracts/ contains the generated index.ts from grpc-contracts', () => {
 expect(fs.existsSync(path.join(ROOT, 'contracts', 'index.ts'))).toBe(true);
 });
 });

 describe('runtime proto path is repo-local', () => {
 let mainTs;
 beforeAll(() => {
 mainTs = readIfExists(path.join(ROOT, 'src', 'main.ts'));
 });

 it('src/main.ts exists', () => {
 expect(mainTs).not.toBeNull();
 });

 it('src/main.ts uses join(process.cwd(), "contracts") as the default proto path', () => {
 expect(mainTs).toMatch(/join\s*\(\s*process\.cwd\(\)\s*,\s*['"]contracts['"]\s*\)/);
 });

 it('src/main.ts does NOT reference "../grpc-contracts" (monorepo-relative path)', () => {
 const stripped = (mainTs || '').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
 for (const hint of FORBIDDEN_MONOREPO_HINTS) {
 expect(stripped).not.toContain(hint);
 }
 });
 });

 describe('Dockerfile is standalone (no monorepo prefix paths)', () => {
 let dockerfile;
 beforeAll(() => {
 dockerfile = readIfExists(path.join(ROOT, 'Dockerfile'));
 });

 it('Dockerfile exists', () => {
 expect(dockerfile).not.toBeNull();
 });

 it('Dockerfile does not COPY with monorepo prefix paths like media-service/package*.json', () => {
 expect(dockerfile).not.toMatch(/COPY\s+media-service\//);
 expect(dockerfile).not.toMatch(/COPY\s+\.\/media-service\//);
 });

 it('Dockerfile copies contracts/ to /app/protos/', () => {
 expect(dockerfile).toMatch(/COPY\s+contracts\/\s*\/app\/protos\//);
 });

 it('Dockerfile exposes 50053 (media gRPC port)', () => {
 expect(dockerfile).toMatch(/EXPOSE\s+50053/);
 });
 });

 describe('docker-compose joins the external maestria_network', () => {
 let compose;
 beforeAll(() => {
 compose = readIfExists(path.join(ROOT, 'docker-compose.yml'));
 });

 it('docker-compose.yml exists', () => {
 expect(compose).not.toBeNull();
 });

 it('declares the external maestria_network', () => {
 expect(compose).toMatch(/maestria_network/);
 expect(compose).toMatch(/external:\s*true/);
 });

 it('attaches media-service to maestria_network', () => {
 expect(compose).toMatch(/media-service:[\s\S]*?networks:[\s\S]*?maestria_network/);
 });

 it('does NOT include sibling service blocks (user/catalog/enrollment/sales/api-gateway)', () => {
 // A "sibling service block" is a top-level `services:` child. We detect
 // them by looking for the block name at the start of a line with 2-space
 // indentation under `services:`. References like `CATALOG_SERVICE_URL:
 // catalog-service:50052` (a runtime env var) are allowed because they
 // are NOT a service block — they're a string value.
 const forbidden = ['user-service', 'catalog-service', 'enrollment-service', 'sales-service', 'api-gateway'];
 for (const block of forbidden) {
 // Block form: newline + exactly 2 spaces + block name + colon
 expect(compose).not.toMatch(new RegExp('\\n {2}' + block.replace('-', '\\-') + ':'));
 }
 });
 });

 describe('media ownership declaration (service-autonomy spec)', () => {
 let readme;
 beforeAll(() => {
 readme = readIfExists(path.join(ROOT, 'README.md'));
 });

 it('README exists', () => {
 expect(readme).not.toBeNull();
 });

 it('README explicitly declares media-service as the media owner', () => {
 expect(readme).toMatch(/media/i);
 expect(readme).toMatch(/owner/i);
 });

 it('README clarifies that Auth0 validation lives at the api-gateway only (not here)', () => {
 // The media service must NOT do auth — the gateway does. README should
 // document that this service trusts the caller (gRPC clients in the
 // platform) and does not validate Auth0 tokens.
 expect(readme).toMatch(/Auth0/i);
 expect(readme).toMatch(/gateway/i);
 });
 });
});
