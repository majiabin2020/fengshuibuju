const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

test('download control identifies Markdown output', () => {
  assert.match(html, /title="下载 Markdown"/);
  assert.match(html, />下载 MD</);
  assert.doesNotMatch(html, /下载 TXT/);
});

test('report serializer emits structured Markdown headings and lists', () => {
  assert.match(app, /function buildReportMarkdown\s*\(/);
  assert.match(app, /'# 居家风水智能布局勘测报告'/);
  assert.match(app, /'## 一、物件方位吉凶判定'/);
  assert.match(app, /'### 空间：'\s*\+/);
  assert.match(app, /\(i \+ 1\) \+ '\. '/);
  assert.match(app, /'- '\s*\+/);
});

test('copy and download share Markdown state', () => {
  assert.match(app, /lastReportMarkdown/);
  assert.doesNotMatch(app, /lastReportText/);
  assert.match(app, /navigator\.clipboard\.writeText\(state\.lastReportMarkdown\)/);
});

test('download uses Markdown MIME and extension', () => {
  assert.match(app, /text\/markdown;charset=utf-8/);
  assert.match(app, /居家风水勘测报告_'\s*\+\s*state\.year\s*\+\s*'\.md/);
  assert.doesNotMatch(app, /\.txt'/);
});
