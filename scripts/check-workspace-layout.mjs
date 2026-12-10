import assert from 'node:assert/strict';
import process from 'node:process';
import { PANES, MODES, preset, parseLayout, shown, conceal, reveal, dock, resize, geometry } from '../src/atlas/workspaceLayout.ts';

let count = 0;
function check(layout, visible, size) {
  const { panes, dividers } = geometry(layout.tree, visible, size);
  const rects = Object.values(panes);
  assert.equal(rects.length, visible.length);
  assert.equal(dividers.length, visible.length - 1);
  assert.ok(Math.abs(rects.reduce((sum, r) => sum + r.w * r.h, 0) - 1) < 1e-8);
  for (const [i, a] of rects.entries()) {
    assert.ok(a.w > 0 && a.h > 0 && a.x >= 0 && a.y >= 0 && a.x + a.w <= 1 + 1e-8 && a.y + a.h <= 1 + 1e-8);
    if (size) {
      assert.ok(a.w * size.width + 1e-6 >= Math.min(190, size.width / visible.length));
      assert.ok(a.h * size.height + 1e-6 >= Math.min(100, size.height / visible.length));
    }
    for (const b of rects.slice(i + 1)) {
      assert.ok(Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) < 1e-8 ||
        Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) < 1e-8);
    }
  }
  count++;
}

const sizes = [undefined, { width: 1366, height: 650 }, { width: 1920, height: 950 },
  { width: 2560, height: 1300 }, { width: 3840, height: 2000 }];
for (const mode of MODES) {
  const layout = preset(mode);
  assert.deepEqual(parseLayout(JSON.stringify(layout)), layout);
  for (const size of sizes) {
    check(layout, shown(layout, PANES), size);
    for (let mask = 1; mask < 64; mask++) check(layout, PANES.filter((_, i) => mask & (1 << i)), size);
    for (const id of PANES) for (const target of PANES) if (id !== target) {
      for (const edge of ['left', 'right', 'top', 'bottom']) {
        const d = dock(layout, id, target, edge);
        assert.deepEqual(parseLayout(JSON.stringify(d)), d);
        check(d, PANES, size);
        for (const div of geometry(d.tree, PANES, size).dividers) for (const value of [-1, .5, 2]) {
          const r = resize(d, div.path, value);
          assert.deepEqual(parseLayout(JSON.stringify(r)), r);
          check(r, PANES, size);
        }
      }
    }
  }
}
for (const id of PANES) {
  const l = conceal(preset('libre'), id, true);
  assert.ok(l.collapsed.includes(id));
  assert.ok(!shown(l, PANES).includes(id));
  assert.ok(shown(reveal(l, id), PANES).includes(id));
}
for (const invalid of ['{', 'null', '{"version":1,"mode":"libre","tree":"carte","hidden":[],"collapsed":[]}'])
  assert.deepEqual(parseLayout(invalid), preset('libre'));
process.stdout.write(count + ' configurations géométriques vérifiées, tailles minimales incluses.\n');
