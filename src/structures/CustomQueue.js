/**
 * Singly linked FIFO queue with constant-time enqueue and dequeue.
 */
class CustomQueue {
  constructor() {
    this.head = null;
    this.tail = null;
    this.length = 0;
  }

  /** @param {*} value Value to append. @returns {void} */
  enqueue(value) {
    const node = { value, next: null };
    if (this.tail) this.tail.next = node;
    else this.head = node;
    this.tail = node;
    this.length += 1;
  }

  /** @returns {*} First value, or undefined when empty. */
  dequeue() {
    if (!this.head) return undefined;
    const value = this.head.value;
    this.head = this.head.next;
    this.length -= 1;
    if (!this.head) this.tail = null;
    return value;
  }

  /** @returns {*} First value, or undefined when empty. */
  peek() {
    return this.head ? this.head.value : undefined;
  }

  /** @returns {boolean} Whether the queue has no values. */
  isEmpty() {
    return this.length === 0;
  }

  /** @returns {number} Number of queued values. */
  size() {
    return this.length;
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { CustomQueue };
else globalThis.CustomQueue = CustomQueue;
