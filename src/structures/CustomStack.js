/**
 * Singly linked LIFO stack with constant-time push and pop.
 */
class CustomStack {
  constructor() {
    this.topNode = null;
    this.length = 0;
  }

  /** @param {*} value Value to push. @returns {void} */
  push(value) {
    this.topNode = { value, next: this.topNode };
    this.length += 1;
  }

  /** @returns {*} Last pushed value, or undefined when empty. */
  pop() {
    if (!this.topNode) return undefined;
    const value = this.topNode.value;
    this.topNode = this.topNode.next;
    this.length -= 1;
    return value;
  }

  /** @returns {*} Last pushed value, or undefined when empty. */
  peek() {
    return this.topNode ? this.topNode.value : undefined;
  }

  /** @returns {boolean} Whether the stack has no values. */
  isEmpty() {
    return this.length === 0;
  }

  /** @returns {number} Number of stored values. */
  size() {
    return this.length;
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { CustomStack };
else globalThis.CustomStack = CustomStack;
