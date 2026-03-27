import * as esbuild from 'esbuild';

esbuild.build({
  entryPoints: ['server.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  outfile: 'dist/server.cjs',
  format: 'cjs',
  external: ['better-sqlite3', 'bcryptjs', 'express', 'cors', 'jsonwebtoken', 'qrcode'],
}).catch(() => process.exit(1));
