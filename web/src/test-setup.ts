import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => cleanup());

// jsdom no implementa scroll.
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};
