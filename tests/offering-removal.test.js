const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const dataSource = fs.readFileSync(path.join(root, 'data.js'), 'utf8');

test('standalone offering navigation and page module are removed', () => {
  assert.doesNotMatch(html, /data-module="offering"/);
  assert.doesNotMatch(html, /data-view="offering"/);
  assert.doesNotMatch(html, /神台供奉辅助/);
  assert.match(html, /④ 布局年度轮换预览/);
});

test('standalone offering application state and renderers are removed', () => {
  assert.doesNotMatch(app, /offeringKey/);
  assert.doesNotMatch(app, /function initOffering/);
  assert.doesNotMatch(app, /function renderOfferingResult/);
  assert.doesNotMatch(app, /D\.OFFERINGS|D\.OFFERING_MAP/);
});

test('dedicated offering records are removed while household items remain', () => {
  assert.doesNotMatch(dataSource, /var OFFERINGS\s*=/);
  assert.doesNotMatch(dataSource, /var OFFERING_MAP\s*=/);
  const context = { window: {} };
  vm.runInNewContext(dataSource, context, { filename: 'data.js' });
  const data = context.window.FS_DATA;
  assert.equal(data.OFFERINGS, undefined);
  assert.equal(data.OFFERING_MAP, undefined);
  assert.ok(data.ITEM_MAP.caishen);
  assert.ok(data.ITEM_MAP.shentai);
  assert.ok(data.TABOOS.offering);
});
