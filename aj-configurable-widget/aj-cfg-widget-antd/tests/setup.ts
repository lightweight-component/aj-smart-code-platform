import { vi } from "vitest";

Object.defineProperty(window, "matchMedia", {
  configurable: true,
  value: (media: string) => ({
    matches: false, media, addListener: vi.fn(), removeListener: vi.fn(),
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }),
});
// jsdom 不提供伪元素布局。表格只需要读取宿主元素的计算样式。
const computedStyle = window.getComputedStyle.bind(window);
window.getComputedStyle = element => computedStyle(element);
