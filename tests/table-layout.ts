/** jsdom dimensions for virtual table behavior, not browser positioning evidence. */
export function installTableLayout() {
  const height = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() {
    if (this.hasAttribute('data-continuous-viewport')) return 360;
    if (this.tagName === 'TBODY' && this.closest('[data-continuous-viewport]')) return this.children.length * 34;
    return height?.get?.call(this) ?? 0;
  } });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() {
    return this.hasAttribute('data-continuous-viewport') ? 800 : width?.get?.call(this) ?? 0;
  } });
}
