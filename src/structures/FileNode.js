(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FileNode = api.FileNode;
})(globalThis, function () {
  let generatedId = 0;

  /**
   * A single file or folder in the in-memory file system.
   */
  class FileNode {
    /**
     * @param {object} options Node properties.
     * @param {string} [options.id] Stable identifier; generated when omitted.
     * @param {string} options.name Display name.
     * @param {'folder'|'file'} [options.type='file'] Node type.
     * @param {string|null} [options.extension] File extension, including the dot.
     * @param {number} [options.size=0] File size in bytes.
     * @param {Date|string} [options.createdAt] Creation timestamp.
     * @param {Date|string} [options.updatedAt] Last update timestamp.
     */
    constructor(options) {
      if (!options || typeof options.name !== 'string' || !options.name.trim()) {
        throw new TypeError('Node name must be a non-empty string.');
      }

      const type = options.type || 'file';
      if (type !== 'file' && type !== 'folder') {
        throw new TypeError("Node type must be 'file' or 'folder'.");
      }

      const size = options.size === undefined ? 0 : Number(options.size);
      if (!Number.isFinite(size) || size < 0) {
        throw new RangeError('Node size must be a non-negative finite number.');
      }

      this.id = options.id || `node-${++generatedId}`;
      this.name = options.name.trim();
      this.type = type;
      this.extension = type === 'file'
        ? (options.extension === undefined ? FileNode.extensionFromName(this.name) : options.extension)
        : null;
      this.size = type === 'file' ? size : 0;
      this.createdAt = new Date(options.createdAt || Date.now());
      this.updatedAt = new Date(options.updatedAt || this.createdAt);
      this.parent = null;
      this.children = type === 'folder' ? [] : null;
    }

    /**
     * Derives a dotted extension from a file name.
     * @param {string} name File name.
     * @returns {string|null}
     */
    static extensionFromName(name) {
      const dot = name.lastIndexOf('.');
      return dot > 0 && dot < name.length - 1 ? name.slice(dot).toLowerCase() : null;
    }

    /**
     * Returns the absolute path from the tree root.
     * @returns {string}
     */
    getPath() {
      const parts = [];
      let current = this;
      while (current) {
        parts.push(current.name);
        current = current.parent;
      }
      return `/${parts.reverse().join('/')}`;
    }

    /**
     * Returns the number of parent links between this node and the root.
     * @returns {number}
     */
    getDepth() {
      let depth = 0;
      let current = this.parent;
      while (current) {
        depth += 1;
        current = current.parent;
      }
      return depth;
    }

    /**
     * Recalculates this folder and every ancestor from child sizes.
     * @returns {void}
     */
    refreshSizeUpward() {
      let current = this;
      while (current) {
        if (current.type === 'folder') {
          current.size = current.children.reduce((total, child) => total + child.size, 0);
          current.updatedAt = new Date();
        }
        current = current.parent;
      }
    }

    /**
     * Appends an unattached node to this folder.
     * @param {FileNode} child Node to attach.
     * @returns {FileNode}
     */
    addChild(child) {
      if (this.type !== 'folder') throw new TypeError('Files cannot contain children.');
      if (!(child instanceof FileNode)) throw new TypeError('Child must be a FileNode.');
      if (child.parent) throw new Error('Node is already attached to a parent.');
      if (child === this || child.contains(this)) throw new Error('A node cannot be attached beneath itself.');
      this.children.push(child);
      child.parent = this;
      this._adjustAncestors(child.size);
      return child;
    }

    /**
     * Detaches and returns a direct child.
     * @param {string} childId Child identifier.
     * @returns {FileNode|null}
     */
    removeChild(childId) {
      if (this.type !== 'folder') throw new TypeError('Files cannot contain children.');
      const index = this.children.findIndex((child) => child.id === childId);
      if (index < 0) return null;
      const [child] = this.children.splice(index, 1);
      child.parent = null;
      this._adjustAncestors(-child.size);
      return child;
    }

    _adjustAncestors(delta) {
      let current = this;
      while (current) {
        if (current.type === 'folder') {
          current.size += delta;
          current.updatedAt = new Date();
        }
        current = current.parent;
      }
    }

    /**
     * Tests whether this node contains the given node in its subtree.
     * @param {FileNode} node Candidate descendant.
     * @returns {boolean}
     */
    contains(node) {
      let current = node;
      while (current) {
        if (current === this) return true;
        current = current.parent;
      }
      return false;
    }
  }

  return { FileNode };
});
