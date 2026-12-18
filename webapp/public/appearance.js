// Run before the body is painted, including when the app bundle is still loading.
try {
  document.documentElement.dataset.scheme =
    localStorage.getItem('tensor-lab-appearance') === 'dark' ? 'dark' : 'light';
} catch { /* The stylesheet defaults to light when storage is unavailable. */ }
