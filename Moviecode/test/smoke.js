// Launches the real app with Electron and opens every page, failing on any page script error.
// Run with `npm test` (on Linux CI it runs under xvfb-run).
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { _electron: electron } = require('playwright-core');

const root = path.resolve(__dirname, '..');

(async () => {
  const app = await electron.launch({ cwd: root, args: ['--no-sandbox', '.'], executablePath: require('electron') });
  const win = await app.firstWindow();
  const errors = [];
  win.on('pageerror', (e) => errors.push(String(e)));
  await win.waitForLoadState('domcontentloaded');
  console.log('Electron', await app.evaluate(() => process.versions.electron), '- first page:', await win.title());

  for (const page of fs.readdirSync(root).filter((f) => f.endsWith('.html'))) {
    await win.goto(pathToFileURL(path.join(root, page)).href);
    await win.waitForLoadState('domcontentloaded');
    const title = await win.title();
    if (!title) errors.push(`${page}: page has no title (did it load?)`);
    console.log(`  ok  ${page.padEnd(22)} ${title}`);
  }

  await app.close();
  if (errors.length) {
    console.error('Page script errors:\n' + errors.join('\n'));
    process.exit(1);
  }
  console.log('All pages loaded without script errors.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
