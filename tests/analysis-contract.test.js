const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('vision recognition covers all household categories and item aliases', () => {
  ['家具', '家电', '厨卫设施', '门窗结构', '装饰绿植', '风水供奉'].forEach((label) => {
    assert.ok(app.includes(label), `recognition prompt is missing ${label}`);
  });
  assert.match(app, /it\.aliases\.join/);
});

test('pairwise conflict detection is scoped by uploaded image id', () => {
  assert.match(app, /function marksByImage\s*\(/);
  assert.match(app, /byImage\[m\.imgId\]/);
  assert.match(app, /Object\.keys\(byImage\)\.forEach/);
});

test('analysis considers the selected space and item room constraints', () => {
  assert.match(app, /avoidSpaces\.indexOf\(spaceKey\)/);
  assert.match(app, /spaceNameForImage\(imgId\)/);
  assert.match(app, /spaceKey/);
});

test('HTML and Markdown report paths group results by space', () => {
  assert.match(app, /function groupJudgedBySpace\s*\(/);
  assert.match(app, /spaceGroups/);
  assert.match(app, /【空间：/);
});

test('report generation blocks photos with no selected space', () => {
  assert.match(app, /missingSpaces/);
  assert.match(app, /照片未选择所属空间/);
});
