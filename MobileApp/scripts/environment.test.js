import {execFileSync} from 'node:child_process';
import path from 'node:path';

const cwd = path.resolve(__dirname, '..');

function runModule(source, env) {
  return execFileSync(
    process.execPath,
    ['--input-type=module', '--eval', source],
    {cwd, env, encoding: 'utf8'},
  );
}

test('hosted account responses and offline startup use different cache policies', () => {
  runModule(
    `
      import assert from 'node:assert/strict';
      import {config} from './vercel.mjs';
      const cachePolicy = source => config.headers.find(
        rule => rule.source === source,
      )?.headers[0].value;
      for (const path of ['/', '/index.html', '/manifest.webmanifest', '/offline-startup.js', '/sw.js']) {
        assert.equal(cachePolicy(path), 'no-cache');
      }
      for (const path of ['/api/:path*', '/advice/:path*']) {
        assert.equal(cachePolicy(path), 'private, no-store');
      }
      assert.equal(cachePolicy('/assets/icon.png'), undefined);
    `,
    {},
  );
});

test('hosted API forwarding uses only the fixed production services', () => {
  runModule(
    `
      import assert from 'node:assert/strict';
      import {config} from './vercel.mjs';
      assert.deepEqual(config.rewrites, [
        {source: '/api/:path*', destination: 'https://nila-shoshsho-account-production.onrender.com/api/:path*'},
        {source: '/advice/:path*', destination: 'https://nila-shoshsho-advice-production.onrender.com/:path*'},
      ]);
    `,
    {},
  );
});

test.each([
  ['development', 'http://127.0.0.1:5001/api', 'http://127.0.0.1:5002'],
  ['production', '/api', '/advice'],
])('web uses the correct service addresses in %s', (mode, account, advice) => {
  const result = runModule(
    `
      import {BACKEND_URL, AIBACKEND_URL} from './backendConfig.web.js';
      console.log(JSON.stringify([BACKEND_URL, AIBACKEND_URL]));
    `,
    {NODE_ENV: mode},
  );
  expect(JSON.parse(result)).toEqual([account, advice]);
});

test.each([
  ['android', 'development', 'http://10.0.2.2:5001/api', 'http://10.0.2.2:5002'],
  ['ios', 'development', 'http://localhost:5001/api', 'http://localhost:5002'],
  ['android', 'production', 'https://nila-shoshsho-pwa.vercel.app/api', 'https://nila-shoshsho-pwa.vercel.app/advice'],
  ['ios', 'production', 'https://nila-shoshsho-pwa.vercel.app/api', 'https://nila-shoshsho-pwa.vercel.app/advice'],
])('native %s uses the correct services in %s', (os, mode, account, advice) => {
  const env = jest.replaceProperty(process, 'env', {NODE_ENV: mode});
  jest.doMock('react-native', () => ({Platform: {OS: os}}));
  try {
    jest.isolateModules(() => {
      const {BACKEND_URL, AIBACKEND_URL} = require('../backendConfig.js');
      expect([BACKEND_URL, AIBACKEND_URL]).toEqual([account, advice]);
    });
  } finally {
    jest.dontMock('react-native');
    env.restore();
  }
});
