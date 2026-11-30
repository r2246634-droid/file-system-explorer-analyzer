const test = require('node:test');
const assert = require('node:assert/strict');
const { FileNode } = require('../src/structures/FileNode');
const { FileSystemTree } = require('../src/structures/FileSystemTree');
const { CustomQueue } = require('../src/structures/CustomQueue');
const { CustomStack } = require('../src/structures/CustomStack');
const {
  calculateSizesPostOrder,
  searchBFS,
  searchDFS,
  topLargest,
  calculateStats
} = require('../src/algorithms/traversal');

function fixture() {
  const tree = new FileSystemTree();
  const projects = tree.addNode(tree.root, new FileNode({ name: 'Projeler', type: 'folder' }));
  const lessons = tree.addNode(projects, new FileNode({ name: 'Dersler', type: 'folder' }));
  const source = tree.addNode(lessons, new FileNode({ name: 'model.py', size: 1200 }));
  tree.addNode(projects, new FileNode({ name: 'video.mp4', size: 5000 }));
  tree.addNode(lessons, new FileNode({ name: 'guide.pdf', size: 800 }));
  return { tree, projects, lessons, source };
}

test('nodes expose correct paths, depth, and extension', () => {
  const { source } = fixture();
  assert.equal(source.getPath(), '/root/Projeler/Dersler/model.py');
  assert.equal(source.getDepth(), 3);
  assert.equal(source.extension, '.py');
});

test('adding and removing nodes updates parent sizes recursively', () => {
  const { tree, projects, lessons, source } = fixture();
  assert.equal(lessons.size, 2000);
  assert.equal(projects.size, 7000);
  tree.removeNode(source.id);
  assert.equal(lessons.size, 800);
  assert.equal(projects.size, 5800);
  assert.equal(tree.getNode(source.id), null);
});

test('folder size is recomputed in post-order', () => {
  const { tree, projects } = fixture();
  projects.size = -1;
  assert.equal(calculateSizesPostOrder(tree.root), 7000);
  assert.equal(projects.size, 7000);
});

test('moving a folder into itself or a descendant is rejected', () => {
  const { tree, projects, lessons } = fixture();
  assert.throws(() => tree.moveNode(projects.id, lessons.id), /descendants/);
  assert.throws(() => tree.moveNode(projects.id, projects.id), /descendants/);
  assert.equal(projects.parent, tree.root);
});

test('moving between folders updates both sizes and paths', () => {
  const { tree, projects, lessons, source } = fixture();
  tree.moveNode(source.id, tree.root.id);
  assert.equal(source.getPath(), '/root/model.py');
  assert.equal(lessons.size, 800);
  assert.equal(projects.size, 5800);
  assert.equal(tree.root.size, 7000);
});

test('BFS and DFS return the same matching nodes', () => {
  const { tree } = fixture();
  const bfs = searchBFS(tree.root, { extension: '.pdf' }).map((node) => node.id).sort();
  const dfs = searchDFS(tree.root, { extension: '.pdf' }).map((node) => node.id).sort();
  assert.deepEqual(bfs, dfs);
  assert.equal(bfs.length, 1);
});

test('name and minimum-size filters return matching paths', () => {
  const { tree } = fixture();
  assert.deepEqual(searchBFS(tree.root, { name: 'model' }).map((node) => node.getPath()), [
    '/root/Projeler/Dersler/model.py'
  ]);
  assert.equal(searchDFS(tree.root, { minSize: 1000 }).length, 5);
});

test('statistics count files, folders, depths, and extension bytes', () => {
  const { tree } = fixture();
  const stats = calculateStats(tree.root);
  assert.equal(stats.fileCount, 3);
  assert.equal(stats.folderCount, 3);
  assert.equal(stats.maxDepth, 3);
  assert.equal(stats.extensionStats['.mp4'], 5000);
  assert.equal(stats.extensionStats['.pdf'], 800);
});

test('largest result set is ordered by descending size', () => {
  const { tree } = fixture();
  assert.deepEqual(topLargest(tree.root, 2).map((node) => node.size), [7000, 7000]);
});

test('queue preserves FIFO order and clears its tail', () => {
  const queue = new CustomQueue();
  queue.enqueue('a');
  queue.enqueue('b');
  assert.equal(queue.dequeue(), 'a');
  assert.equal(queue.dequeue(), 'b');
  assert.equal(queue.isEmpty(), true);
  assert.equal(queue.dequeue(), undefined);
  queue.enqueue('c');
  assert.equal(queue.peek(), 'c');
});

test('stack preserves LIFO order', () => {
  const stack = new CustomStack();
  stack.push(1);
  stack.push(2);
  assert.equal(stack.pop(), 2);
  assert.equal(stack.pop(), 1);
  assert.equal(stack.pop(), undefined);
});

test('10,000-node tree remains searchable and computes exact totals', () => {
  const tree = new FileSystemTree();
  for (let i = 0; i < 10000; i += 1) {
    tree.addNode(tree.root, new FileNode({
      id: `scale-${i}`,
      name: `record-${i}.json`,
      size: i + 1
    }));
  }
  assert.equal(tree.nodes.size, 10001);
  assert.equal(calculateSizesPostOrder(tree.root), 50005000);
  assert.equal(searchBFS(tree.root, { extension: '.json' }).length, 10000);
});
