// Run from a library checkout with its development dependencies installed.
// The documentation CI consumes the committed snapshot and checks its hashes.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const webpack = require(path.join(root, 'node_modules/webpack'));
const output = path.join(root, 'manual/static/runtime');
function sources(dir) {
  return fs.readdirSync(path.join(root, dir), {withFileTypes: true}).flatMap(e =>
    e.isDirectory() ? sources(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
}
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n')).digest('hex');
webpack({
  mode: 'production', context: root, entry: './manual/scripts/runtime-entry.ts', devtool: false,
  output: {path: output, filename: 'feature27.js', library: {name: 'Feature27Runtime', type: 'window'}},
  resolve: {extensions: ['.ts', '.tsx', '.js'], alias: {'@tuo/topological-core-frontend$': path.join(root, 'node_modules/@tuo/topological-core-frontend/dist/tuo-topological-core-frontend.js')}},
  module: {rules: [{test: /\.[jt]sx?$/, exclude: /node_modules/, use: {loader: require.resolve(path.join(root, 'node_modules/babel-loader')), options: {presets: [require.resolve(path.join(root, 'node_modules/@babel/preset-env')), [require.resolve(path.join(root, 'node_modules/@babel/preset-typescript')), {allowDeclareFields: true}]]}}}]},
  externals: {three: 'window __FEATURE27_THREE__'},
  performance: {hints: false}, optimization: {minimize: true},
}, (error, stats) => {
  if (error || stats.hasErrors()) { console.error(error || stats.toString({all:false, errors:true})); process.exitCode = 1; return; }
  const files = [...sources('src'), 'package.json', 'manual/scripts/runtime-entry.ts', 'manual/scripts/build-modeling-runtime.cjs'];
  fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify({
    version: require(path.join(root, 'package.json')).version,
    topologyVersion: require(path.join(root, 'node_modules/@tuo/topological-core-frontend/package.json')).version,
    sourceHashes: Object.fromEntries(files.map(f => [f, hash(f)])),
    bundleHash: hash('manual/static/runtime/feature27.js'),
  }, null, 2) + '\n');
  console.log(stats.toString({all:false, assets:true}));
});
