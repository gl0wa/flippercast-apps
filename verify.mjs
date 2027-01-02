import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync, lstatSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { compatibility, limits, makeRelease, parse, verifyPackage } from './.sdk/dist/sdk.js';

// Digests of the published v1.0.0 files, independent of the current packer.
const packages = {
  controller: {
    permission: 'controller.input', view: {type: 'controller', players: 2},
    sha256: '517820e884f5f16695d310cef8a7f32dd62b6a79b830d3793434763e84582e72',
  },
  player: {
    permission: 'player.sd', view: {type: 'player'},
    sha256: 'ed53e70fdad1b058dc36892dedfc590fc58f24a2dd1d060c98690afaba9c78ad',
  },
  signal: {
    permission: 'signal.wifi', view: {type: 'signal', bands: ['wifi']},
    sha256: 'b86d871a01e56f4f06e92d7dca15eaf686380ffc22060361a1aef61aced8c2d8',
  },
  subghz: {
    permission: 'signal.subghz', view: {type: 'signal', bands: ['subghz']},
    sha256: '2dd9a8985e3b62eccdab7cbac62135b05d5647869b6801d972640fa349aa2e6e',
  },
};
const ids = Object.keys(packages);
const host = parse('capabilities', readFileSync('.sdk/examples/capabilities.json'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const encode = obj => Buffer.from(JSON.stringify(obj));
const commit = dir => execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD']);

function checkDirectory(dir, names) {
  assert.ok(lstatSync(dir).isDirectory(), 'Expected directory: ' + dir);
  assert.deepEqual(readdirSync(dir).sort(), names.toSorted(), 'Unexpected contents: ' + dir);
}

function readFile(path, limit = Infinity) {
  const stat = lstatSync(path);
  assert.ok(stat.isFile() && stat.size <= limit, 'Expected regular file within size limit: ' + path);
  return readFileSync(path);
}

test('four original reference packages and the pinned SDK', () => {
  checkDirectory('packages', ids.map(id => id + '.fcp.json'));
  assert.deepEqual(readFile('sdk.lock'), commit('.sdk'));
});

for (const [id, {permission, view, sha256}] of Object.entries(packages)) {
  const name = id + '.fcp.json';
  test(name, async t => {
    const bytes = readFile('packages/' + name, limits.package);
    assert.equal(digest(bytes), sha256, 'Published package bytes changed');
    const release = await makeRelease(bytes, name);
    const pkg = await verifyPackage(bytes, release);
    const {manifest} = pkg;
    assert.deepEqual(release, {schemaVersion: '1.0.0', manifest, path: name, size: bytes.length, sha256});
    assert.equal(manifest.id, 'io.github.gl0wa.' + id);
    assert.equal(manifest.version, '1.0.0');
    assert.equal(manifest.source, 'https://github.com/gl0wa/flippercast-apps');
    assert.equal(manifest.license, 'MIT');
    assert.deepEqual(manifest.permissions, [permission]);
    assert.deepEqual(pkg.main, view);
    t.diagnostic(sha256 + '  ' + name);

    const unrelated = Object.values(packages).map(p => p.permission).filter(p => p !== permission);
    for (const mode of ['local', 'hybrid']) {
      await t.test(mode + ' requires the matching capability and compatible host', () => {
        const caps = {...host, mode, permissions: [permission]};
        assert.deepEqual(compatibility(manifest, caps), []);
        for (const permissions of [[], unrelated]) {
          assert.deepEqual(compatibility(manifest, {...caps, permissions}), ['Missing capability ' + permission]);
        }
        for (const key of ['runtime', 'sdk']) {
          assert.deepEqual(compatibility(manifest, {...caps, [key]: '2.0.0'}), [key + ' requires ^1.0.0']);
        }
      });
    }

    await t.test('rejects executable fields and missing, substituted or surplus permissions', async () => {
      assert.throws(() => parse('package', encode({...pkg, main: {...view, script: 'forbidden'}})), /main/);
      for (const permissions of [[], ...unrelated.map(p => [p]), [permission, ...unrelated]]) {
        const changed = encode({...pkg, manifest: {...manifest, permissions}});
        await assert.rejects(makeRelease(changed, name), /manifest\/permissions expected/);
      }
    });

    await t.test('rejects changed bytes, sizes, digests and release metadata', async () => {
      // Equivalent JSON of the same length must still fail the digest check.
      const damaged = Buffer.from(bytes.toString().replace('\n', ' '));
      assert.deepEqual(parse('package', damaged), pkg);
      await assert.rejects(verifyPackage(damaged, release), /SHA-256 mismatch/);
      await assert.rejects(verifyPackage(bytes, {...release, size: bytes.length + 1}), /Size mismatch/);
      await assert.rejects(verifyPackage(bytes, {...release, sha256: '0'.repeat(64)}), /SHA-256 mismatch/);
      for (const change of [{name: 'Changed'}, {version: '1.0.1'}, {permissions: []}]) {
        await assert.rejects(verifyPackage(bytes, {...release, manifest: {...manifest, ...change}}), /Manifest mismatch/);
      }
      await assert.rejects(makeRelease(bytes, '../' + name), /path/);
    });
  });
}

// The original index pins release order, metadata and the digest of each package.
const workshopDigest = '45a835771a275c38ee1b30c63d0a222a88d3681a9ac4a904decf83315dc4d2c8';
const workshop = parse('catalog', readFile('workshop/catalog.json', limits.catalog));
const workshopFiles = ['catalog.json', ...workshop.releases.map(release => release.path)];

test('Workshop is a standalone, permission-free snapshot of 16 built-in activities', async () => {
  checkDirectory('workshop', workshopFiles);
  assert.equal(digest(readFile('workshop/catalog.json', limits.catalog)), workshopDigest);
  assert.equal(workshop.id, 'io.github.gl0wa.workshop');
  assert.equal(workshop.source, 'https://github.com/gl0wa/flippercast-apps');
  assert.equal(workshop.publisher, 'gl0wa');
  assert.equal(workshop.releases.length, 16);
  for (const release of workshop.releases) {
    const bytes = readFile(join('workshop', release.path), limits.package);
    const {manifest, main} = await verifyPackage(bytes, release);
    assert.deepEqual(await makeRelease(bytes, release.path), release);
    assert.equal(main.type, 'workshop');
    assert.equal(release.path, main.activity + '.fcp.json');
    assert.equal(manifest.id, workshop.id + '.' + main.activity);
    assert.equal(manifest.version, '1.0.0');
    assert.equal(manifest.author, workshop.publisher);
    assert.equal(manifest.source, workshop.source);
    assert.equal(manifest.license, 'MIT');
    assert.deepEqual(manifest.permissions, []);
    for (const mode of ['local', 'hybrid']) {
      const caps = {...host, mode, permissions: [], sdk: '1.1.0', runtime: '1.1.0'};
      assert.deepEqual(compatibility(manifest, caps), []);
      for (const key of ['sdk', 'runtime']) {
        assert.deepEqual(compatibility(manifest, {...caps, [key]: '1.0.0'}), [key + ' requires ^1.1.0']);
      }
    }
  }
});

// Validate the actual CLI output, including files outside the SDK's package contract.
async function checkArtifact(dir) {
  checkDirectory(dir, [...ids, 'workshop', 'LICENSE', 'sdk.lock', 'apps.commit', 'SHA256SUMS']);
  const sums = new Map();
  function read(path, limit) {
    const bytes = readFile(join(dir, path), limit);
    sums.set(path, digest(bytes));
    return bytes;
  }

  for (const id of ids) {
    const name = id + '.fcp.json';
    checkDirectory(join(dir, id), [name, 'release.json']);
    const bytes = read(id + '/' + name, limits.package);
    assert.deepEqual(bytes, readFile('packages/' + name, limits.package), 'Packed bytes changed: ' + name);
    const release = parse('release', read(id + '/release.json', limits.release));
    assert.equal(release.path, name, 'Wrong release path: ' + id);
    await verifyPackage(bytes, release);
    assert.deepEqual(release, await makeRelease(bytes, name));
  }
  checkDirectory(join(dir, 'workshop'), workshopFiles);
  for (const file of workshopFiles) {
    const path = 'workshop/' + file;
    const limit = file === 'catalog.json' ? limits.catalog : limits.package;
    assert.deepEqual(read(path, limit), readFile(path, limit), 'Changed Workshop file: ' + file);
  }
  // Match the C-locale glob order in pack.sh, then the three provenance files.
  const paths = [...sums.keys()].sort().concat('LICENSE', 'sdk.lock', 'apps.commit');
  for (const file of ['LICENSE', 'sdk.lock']) {
    assert.deepEqual(read(file), readFile(file), 'Wrong ' + file);
  }
  assert.deepEqual(read('apps.commit'), commit('.'), 'Wrong apps.commit');
  const checksums = readFile(join(dir, 'SHA256SUMS')).toString();
  const expected = paths.map(path => sums.get(path) + '  ' + path + '\n').join('');
  assert.equal(checksums, expected, 'Wrong SHA256SUMS');
  return checksums;
}

test('reproducible CLI assembly and artifact integrity', async t => {
  const temp = mkdtempSync(join(tmpdir(), 'reference-apps-'));
  t.after(() => rmSync(temp, {recursive: true, force: true}));
  function pack(name) {
    const dir = join(temp, name);
    execFileSync('sh', ['pack.sh', dir]);
    return dir;
  }
  const first = process.env.REFERENCE_DIST ?? pack('first');
  const second = pack('second');
  const expected = await checkArtifact(first);
  assert.equal(await checkArtifact(second), expected);

  await t.test('refuses to overwrite a build', async () => {
    const result = spawnSync('sh', ['pack.sh', second], {encoding: 'utf8'});
    assert.equal(result.status, 1, result.stderr);
    assert.equal(await checkArtifact(second), expected);
  });

  const mutations = [
    ['extra file', dir => writeFileSync(join(dir, 'player/extra'), ''), /Unexpected contents/],
    ...['relay.fcp.json', 'catalog.json'].map(file =>
      ['changed Workshop ' + file, dir => writeFileSync(join(dir, 'workshop', file), '{}'), /Changed Workshop/]),
    ['missing file', dir => rmSync(join(dir, 'controller/release.json')), /Unexpected contents/],
    ['symlink', dir => {
      const file = join(dir, 'signal/signal.fcp.json');
      rmSync(file);
      symlinkSync(join(second, 'signal/signal.fcp.json'), file);
    }, /Expected regular file/],
    ['wrong package', dir => {
      cpSync('packages/player.fcp.json', join(dir, 'subghz/subghz.fcp.json'));
    }, /Packed bytes changed/],
    ['valid but misdirected path', dir => {
      const file = join(dir, 'player/release.json');
      const release = parse('release', readFile(file));
      writeFileSync(file, encode({...release, path: 'controller.fcp.json'}));
    }, /Wrong release path/],
    ...['LICENSE', 'sdk.lock', 'apps.commit', 'SHA256SUMS'].map(file =>
      ['empty ' + file, dir => writeFileSync(join(dir, file), ''), /Wrong /]),
  ];
  for (const [label, mutate, reason] of mutations) {
    await t.test('rejects ' + label, async () => {
      const copy = mkdtempSync(join(temp, 'copy-'));
      cpSync(second, copy, {recursive: true});
      mutate(copy);
      await assert.rejects(checkArtifact(copy), reason);
    });
  }
});
