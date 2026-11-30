(function (root, factory) {
  const { CustomQueue } = typeof module !== 'undefined' && module.exports
    ? require('../structures/CustomQueue')
    : root;
  const { CustomStack } = typeof module !== 'undefined' && module.exports
    ? require('../structures/CustomStack')
    : root;
  const api = factory(CustomQueue, CustomStack);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FileSystemAlgorithms = api;
})(globalThis, function (CustomQueue, CustomStack) {
  /**
   * Calculates folder sizes using iterative post-order DFS in O(N) time.
   * @param {object} rootNode Tree root.
   * @returns {number} Total size in bytes.
   */
  function calculateSizesPostOrder(rootNode) {
    if (!rootNode) return 0;
    const stack = [[rootNode, false]];
    while (stack.length) {
      const [node, visited] = stack.pop();
      if (node.type === 'file') continue;
      if (!visited) {
        stack.push([node, true]);
        for (let i = node.children.length - 1; i >= 0; i -= 1) {
          stack.push([node.children[i], false]);
        }
      } else {
        node.size = node.children.reduce((sum, child) => sum + child.size, 0);
      }
    }
    return rootNode.size;
  }

  function matches(node, filters) {
    const name = (filters.name || '').trim().toLocaleLowerCase();
    const extension = (filters.extension || '').trim().toLocaleLowerCase();
    const minSize = filters.minSize === '' || filters.minSize === undefined || filters.minSize === null
      ? null
      : Number(filters.minSize);
    if (name && !node.name.toLocaleLowerCase().includes(name)) return false;
    if (extension && String(node.extension || '').toLocaleLowerCase() !== extension) return false;
    if (minSize !== null && Number.isFinite(minSize) && node.size < minSize) return false;
    return name !== '' || extension !== '' || minSize !== null;
  }

  /**
   * Searches nodes in level order using a linked FIFO queue.
   * @param {object} rootNode Tree root.
   * @param {object} [filters] Optional name, extension, and minSize filters.
   * @param {Function} [onVisit] Called once for each visited node.
   * @returns {object[]} Matching nodes.
   */
  function searchBFS(rootNode, filters, onVisit) {
    if (!rootNode) return [];
    const queue = new CustomQueue();
    const results = [];
    queue.enqueue(rootNode);
    while (!queue.isEmpty()) {
      const node = queue.dequeue();
      if (onVisit) onVisit(node);
      if (matches(node, filters || {})) results.push(node);
      if (node.type === 'folder') {
        for (const child of node.children) queue.enqueue(child);
      }
    }
    return results;
  }

  /**
   * Searches nodes in depth-first pre-order using a linked LIFO stack.
   * @param {object} rootNode Tree root.
   * @param {object} [filters] Optional name, extension, and minSize filters.
   * @param {Function} [onVisit] Called once for each visited node.
   * @returns {object[]} Matching nodes.
   */
  function searchDFS(rootNode, filters, onVisit) {
    if (!rootNode) return [];
    const stack = new CustomStack();
    const results = [];
    stack.push(rootNode);
    while (!stack.isEmpty()) {
      const node = stack.pop();
      if (onVisit) onVisit(node);
      if (matches(node, filters || {})) results.push(node);
      if (node.type === 'folder') {
        for (let i = node.children.length - 1; i >= 0; i -= 1) stack.push(node.children[i]);
      }
    }
    return results;
  }

  /**
   * Returns the largest files and folders by calculated size.
   * @param {object} rootNode Tree root.
   * @param {number} [limit=5] Maximum number of results.
   * @returns {object[]}
   */
  function topLargest(rootNode, limit) {
    if (!rootNode) return [];
    const nodes = [];
    searchDFS(rootNode, {}, (node) => nodes.push(node));
    const count = limit === undefined ? 5 : Math.max(0, Math.floor(Number(limit)));
    return nodes.sort((a, b) => b.size - a.size).slice(0, Number.isFinite(count) ? count : 0);
  }

  /**
   * Produces file/folder counts, max depth, and bytes grouped by extension.
   * @param {object} rootNode Tree root.
   * @returns {{fileCount:number,folderCount:number,maxDepth:number,extensionStats:object}}
   */
  function calculateStats(rootNode) {
    const stats = { fileCount: 0, folderCount: 0, maxDepth: 0, extensionStats: {} };
    if (!rootNode) return stats;
    const stack = [[rootNode, 0]];
    while (stack.length) {
      const [node, depth] = stack.pop();
      stats.maxDepth = Math.max(stats.maxDepth, depth);
      if (node.type === 'folder') {
        stats.folderCount += 1;
        for (const child of node.children) stack.push([child, depth + 1]);
      } else {
        stats.fileCount += 1;
        const extension = node.extension || '(uzantısız)';
        stats.extensionStats[extension] = (stats.extensionStats[extension] || 0) + node.size;
      }
    }
    return stats;
  }

  return { calculateSizesPostOrder, searchBFS, searchDFS, topLargest, calculateStats };
});
