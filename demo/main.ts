import { start } from '../src/index';

document.querySelector('#visit form')?.addEventListener('submit', (event) => {
  event.preventDefault();
});

start({
  enabled: true,
  screenshot: true,
});
