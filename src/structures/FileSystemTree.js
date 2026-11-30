(function (root, factory) {
  const { FileNode } = typeof module !== 'undefined' && module.exports
    ? require('./FileNode')
    : { FileNode: root.FileNode };
  const api = factory(FileNode);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FileSystemTree = api.FileSystemTree;
})(globalThis, function (FileNode) {
  /**
   * N-ary tree with indexed node lookup and guarded file-system operations.
   */
  class FileSystemTree {
    /**
     * @param {string} [rootName='root'] Root folder name.
     */
    constructor(rootName) {
      this.root = new FileNode({ name: rootName || 'root', type: 'folder', id: 'root' });
      this.nodes = new Map([[this.root.id, this.root]]);
    }

    /**
     * Finds a node by identifier.
     * @param {string} id Node identifier.
     * @returns {FileNode|null}
     */
    getNode(id) {
      return this.nodes.get(id) || null;
    }

    /**
     * Adds a node beneath a folder.
     * @param {string|FileNode} parent Parent id or node.
     * @param {FileNode} node New unattached node.
     * @returns {FileNode}
     */
    addNode(parent, node) {
      const parentNode = typeof parent === 'string' ? this.getNode(parent) : parent;
      if (!parentNode || parentNode.type !== 'folder') throw new Error('Parent folder was not found.');
      if (this.nodes.has(node.id)) throw new Error(`Duplicate node id: ${node.id}`);
      parentNode.addChild(node);
      this._indexSubtree(node);
      return node;
    }

    /**
     * Removes a non-root node and all indexed descendants.
     * @param {string} id Node identifier.
     * @returns {FileNode|null} The detached node, or null if not found.
     */
    removeNode(id) {
      const node = this.getNode(id);
      if (!node || node === this.root) return null;
      const parent = node.parent;
      parent.removeChild(id);
      this._unindexSubtree(node);
      return node;
    }

    /**
     * Moves a node to another folder, rejecting cycles and root moves.
     * @param {string} id Node identifier.
     * @param {string} destinationId Destination folder id.
     * @returns {FileNode}
     */
    moveNode(id, destinationId) {
      const node = this.getNode(id);
      const destination = this.getNode(destinationId);
      if (!node || node === this.root) throw new Error('Node cannot be moved.');
      if (!destination || destination.type !== 'folder') throw new Error('Destination folder was not found.');
      if (node === destination || node.contains(destination)) {
        throw new Error('A folder cannot be moved into itself or one of its descendants.');
      }
      if (node.parent === destination) return node;
      const oldParent = node.parent;
      oldParent.removeChild(node.id);
      destination.addChild(node);
      return node;
    }

    /**
     * Renames a node and updates its modification timestamp.
     * @param {string} id Node identifier.
     * @param {string} name New non-empty name.
     * @returns {FileNode}
     */
    renameNode(id, name) {
      const node = this.getNode(id);
      if (!node) throw new Error('Node was not found.');
      if (typeof name !== 'string' || !name.trim()) throw new TypeError('Name must not be empty.');
      node.name = name.trim();
      if (node.type === 'file') node.extension = FileNode.extensionFromName(node.name);
      node.updatedAt = new Date();
      return node;
    }

    _indexSubtree(node) {
      const stack = [node];
      while (stack.length) {
        const current = stack.pop();
        this.nodes.set(current.id, current);
        if (current.type === 'folder') {
          for (const child of current.children) stack.push(child);
        }
      }
    }

    _unindexSubtree(node) {
      const stack = [node];
      while (stack.length) {
        const current = stack.pop();
        this.nodes.delete(current.id);
        if (current.type === 'folder') {
          for (const child of current.children) stack.push(child);
        }
      }
    }
  }

  return { FileSystemTree };
});
