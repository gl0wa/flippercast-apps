import assert from 'node:assert/strict';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { compatibility, makeRelease, parse, verifyPackage } from './.sdk/dist/sdk.js';

const packages = {
  signal: ['signal.wifi', {type: 'signal', bands: ['wifi']}],
  subghz: ['signal.subghz', {type: 'signal', bands: ['subghz']}],
  player: ['player.sd', {type: 'player'}],
  controller: ['controller.input', {type: 'controller', players: 2}],
};
const host = parse('capabilities', readFileSync('.sdk/examples/capabilities.json'));
assert.deepEqual(readdirSync('packages').sort(), Object.keys(packages).map(id => id + '.fcp.json').sort());

for (const [id, [permission, view]] of Object.entries(packages)) {
  const name = id + '.fcp.json';
  const file = 'packages/' + name;
  test(name, async t => {
    const stat = lstatSync(file);
    assert.ok(stat.isFile() && stat.size <= 16384);
    const bytes = readFileSync(file);
    const release = await makeRelease(bytes, name);
    assert.equal(release.sha256, createHash('sha256').update(bytes).digest('hex'));
    assert.equal(release.size, bytes.length);
    const pkg = await verifyPackage(bytes, release);
    const {manifest} = pkg;
    assert.equal(manifest.id, 'io.github.gl0wa.' + id);
    assert.equal(manifest.source, 'https://github.com/gl0wa/flippercast-apps');
    assert.equal(manifest.license, 'MIT');
    assert.deepEqual(manifest.permissions, [permission]);
    assert.deepEqual(pkg.main, view);
    for (const mode of ['local', 'hybrid']) {
      const caps = {...host, mode, permissions: [permission]};
      assert.deepEqual(compatibility(manifest, caps), []);
      assert.ok(compatibility(manifest, {...caps, permissions: []}).length);
      assert.ok(compatibility(manifest, {...caps, runtime: '2.0.0'}).length);
    }
    const encode = obj => Buffer.from(JSON.stringify(obj));
    assert.throws(() => parse('package', encode({...pkg, main: {...view, script: 'forbidden'}})));
    assert.throws(() => parse('package', encode({...pkg, manifest: {...manifest, permissions: []}})));
    const damaged = Buffer.from(bytes);
    damaged[1] ^= 1;
    await assert.rejects(verifyPackage(damaged, release));
    await assert.rejects(verifyPackage(bytes, {...release, manifest: {...manifest, name: 'Changed'}}));
    t.diagnostic(release.sha256 + '  ' + name);
  });
}
