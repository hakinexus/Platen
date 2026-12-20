import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_COMPRESSION_SETTINGS,
  resolveOptimalOutput,
  resolveProfileSettings,
  aggregateBatchStats,
} from './guard';

test('resolveProfileSettings switches preset DPI and quality cleanly', () => {
  const aggressive = resolveProfileSettings(DEFAULT_COMPRESSION_SETTINGS, 'aggressive');
  assert.equal(aggressive.profile, 'aggressive');
  assert.equal(aggressive.targetDpi, 72);
  assert.ok(aggressive.imageQuality < DEFAULT_COMPRESSION_SETTINGS.imageQuality);

  const lossless = resolveProfileSettings(aggressive, 'lossless');
  assert.equal(lossless.profile, 'lossless');
  assert.equal(lossless.imageQuality, 1);

  const custom = resolveProfileSettings({ ...aggressive, targetDpi: 180 }, 'custom');
  assert.equal(custom.profile, 'custom');
  assert.equal(custom.targetDpi, 180);
});

test('resolveOptimalOutput preserves original bytes when candidate is larger or equal', () => {
  const original = new Uint8Array(1000);
  const larger = new Uint8Array(1100);
  const equal = new Uint8Array(1000);
  const smaller = new Uint8Array(350);

  const resLarger = resolveOptimalOutput(original, larger);
  assert.equal(resLarger.isAlreadyOptimal, true);
  assert.equal(resLarger.bytes, original);
  assert.equal(resLarger.savedBytes, 0);

  const resEqual = resolveOptimalOutput(original, equal);
  assert.equal(resEqual.isAlreadyOptimal, true);
  assert.equal(resEqual.savedPercent, 0);

  const resSmaller = resolveOptimalOutput(original, smaller);
  assert.equal(resSmaller.isAlreadyOptimal, false);
  assert.equal(resSmaller.bytes, smaller);
  assert.equal(resSmaller.savedBytes, 650);
  assert.equal(resSmaller.savedPercent, 65);
});

test('aggregateBatchStats totals completed and pending items accurately', () => {
  const summary = aggregateBatchStats([
    { originalSize: 1000, finalSize: 400, status: 'done' },
    { originalSize: 500, finalSize: 500, status: 'optimal' },
    { originalSize: 500, status: 'processing' },
  ]);
  assert.equal(summary.originalBytes, 2000);
  assert.equal(summary.finalBytes, 1400);
  assert.equal(summary.savedBytes, 600);
  assert.equal(summary.savedPercent, 30);
  assert.equal(summary.completedCount, 2);
});
