const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

test('object palette provides a dedicated category tab container', () => {
  assert.match(html, /id="itemCategoryTabs"/);
  assert.match(html, /id="itemPalette"/);
});

test('application tracks and renders the active object category', () => {
  assert.match(app, /activeCategory:\s*'common'/);
  assert.match(app, /function renderCategoryTabs\s*\(/);
  assert.match(app, /function renderItemPalette\s*\(/);
  assert.match(app, /D\.COMMON_ITEM_KEYS/);
});

test('uploaded images own a space key and render a space selector', () => {
  assert.match(app, /spaceKey:\s*''/);
  assert.match(app, /D\.SPACES\.forEach/);
  assert.match(app, /space-select/);
  assert.match(app, /D\.SPACE_NAME/);
});

test('whole-home upload copy explicitly says examples are not limiting', () => {
  assert.match(html, /全屋各空间实拍照片/);
  assert.match(html, /不限于/);
});

test('the long whole-home description sits below the upload heading', () => {
  assert.match(html, /flex flex-col gap-1 mb-3[\s\S]*① 图片上传识别[\s\S]*全屋各空间实拍照片/);
});
