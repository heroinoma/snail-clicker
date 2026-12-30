// CommonJS bootstrap. The application itself is implemented in server.mjs.
(async () => {
  try {
    await import('./server.mjs');
  } catch (error) {
    console.error('Не удалось запустить Snail Clicker:', error);
    process.exit(1);
  }
})();
