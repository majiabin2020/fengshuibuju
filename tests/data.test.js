const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadData() {
  const source = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: 'data.js' });
  return context.window.FS_DATA;
}

test('defines the complete whole-home space registry', () => {
  const data = loadData();
  assert.equal(data.SPACES.length, 14);
  assert.deepEqual(
    Array.from(data.SPACES, (space) => space.key),
    ['entry', 'living', 'dining', 'master_bed', 'second_bed', 'kids_room', 'study', 'kitchen', 'bathroom', 'balcony', 'shrine', 'hallway', 'storage', 'other']
  );
  data.SPACES.forEach((space) => assert.equal(data.SPACE_NAME[space.key], space.name));
});

test('defines 56 unique items with the agreed category counts', () => {
  const data = loadData();
  assert.equal(data.ITEMS.length, 56);
  assert.equal(new Set(data.ITEMS.map((item) => item.key)).size, 56);

  const counts = Object.fromEntries(data.ITEM_CATEGORIES.map((category) => [category.key, 0]));
  data.ITEMS.forEach((item) => { counts[item.category] += 1; });
  assert.deepEqual(counts, {
    furniture: 10,
    appliance: 10,
    kitchen_bath: 8,
    structure: 8,
    decor_plant: 8,
    fengshui: 12
  });
});

test('every item exposes complete recognition and room metadata', () => {
  const data = loadData();
  const spaceKeys = new Set(data.SPACES.map((space) => space.key));

  data.ITEMS.forEach((item) => {
    assert.match(item.key, /^[a-z][a-z0-9_]*$/);
    assert.ok(item.name);
    assert.ok(item.icon);
    assert.ok(item.category);
    assert.ok(Array.isArray(item.like));
    assert.ok(Array.isArray(item.dislike));
    assert.ok(Array.isArray(item.spaces) && item.spaces.length > 0);
    assert.ok(Array.isArray(item.avoidSpaces));
    assert.ok(Array.isArray(item.aliases) && item.aliases.length > 0);
    assert.ok(item.tips && item.tips.length >= 12);
    item.spaces.concat(item.avoidSpaces).forEach((key) => assert.ok(spaceKeys.has(key), `${item.key} has invalid space ${key}`));
  });
});

test('common item keys all resolve to known items', () => {
  const data = loadData();
  assert.ok(data.COMMON_ITEM_KEYS.length >= 16);
  data.COMMON_ITEM_KEYS.forEach((key) => assert.ok(data.ITEM_MAP[key], `unknown common item ${key}`));
});
