const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sourcePath = path.join(__dirname, '..', 'js', 'community-content.js');
const source = fs.readFileSync(sourcePath, 'utf8');

async function loadChances(publishedChances) {
  const window = {
    siteFirebaseReady: Promise.resolve({
      loadPublished(collection) {
        return Promise.resolve(collection === 'chances' ? publishedChances : []);
      }
    }),
    dispatchEvent() {}
  };
  const document = {
    body: { getAttribute: () => 'chances' },
    querySelector: () => null
  };

  vm.runInNewContext(source, { window, document, Event, console });
  const content = await window.communityContentReady;
  return content.chances;
}

async function run() {
  const chances = await loadChances([
    { id: 'test-chance', title: 'Test chance', summary: 'A new chance.' }
  ]);
  assert.deepEqual(
    Array.from(chances, (chance) => chance.id),
    ['youcode', 'test-chance']
  );

  const updatedYouCode = await loadChances([
    { id: 'youcode', title: 'Updated YouCode', summary: 'Updated details.' }
  ]);
  assert.equal(updatedYouCode.length, 1);
  assert.equal(updatedYouCode[0].title, 'Updated YouCode');

  const builtInChances = await loadChances([]);
  assert.deepEqual(Array.from(builtInChances, (chance) => chance.id), ['youcode']);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
