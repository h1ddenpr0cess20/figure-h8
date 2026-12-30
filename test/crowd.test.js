import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = readFileSync(new URL('../src/assets/crowd.bin', import.meta.url));
const start = data.readUInt32LE() + 4, pieces = JSON.parse(data.toString('utf8', 4, start));
const meshes = new Map(pieces.map((m) => [[m.who, m.pose, m.level, m.part].join(' '), m]));

test('each crowd pose has a complete outfit at three decreasing levels of detail', () => {
  for (const who of ['varsity', 'henley', 'knit']) for (const pose of ['sit', 'cheer', 'yell']) {
    const counts = ['near', 'far', 'high'].map((level) => {
      const name = [who, pose, level].join(' ');
      return meshes.get(name + ' top').tris + meshes.get(name + ' rest').tris;
    });
    assert.ok(counts[0] > counts[1] && counts[1] > counts[2] && counts[2] > 0);
  }
});

test('the crowd buffer contains valid triangles and normals', () => {
  assert.equal(meshes.size, pieces.length);
  for (const [key, m] of meshes) {
    assert.ok(m.points > 0 && m.tris > 0, key);
    const at = data.byteOffset + start;
    const indices = new Uint16Array(data.buffer, at + m.idx, m.tris * 3);
    assert.ok(indices.every((i) => i < m.points), key);
    const normals = new Int8Array(data.buffer, at + m.nor, m.points * 3);
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
      assert.ok(Math.abs(length - 127) < 2, key);
    }
  }
});

test('the judging table and coaches have both seated models', () => {
  for (const who of ['judge', 'dame']) for (const part of ['top', 'rest']) {
    assert.ok(meshes.has(who + ' sit near ' + part));
  }
});
