// === Light/Dark Mode Toggle ===
document.addEventListener('DOMContentLoaded', () => {
  const themeToggle = document.getElementById('theme-toggle');
  if (!themeToggle) return;
  
  const body = document.body;
  const icon = themeToggle.querySelector('i');

  // Check local storage for saved theme
  const savedTheme = localStorage.getItem('sh5_theme');
  if (savedTheme === 'light') {
    body.classList.add('light-mode');
    if (icon) {
      icon.classList.remove('fa-moon');
      icon.classList.add('fa-sun');
    }
  }

  themeToggle.addEventListener('click', () => {
    body.classList.toggle('light-mode');
    const isLight = body.classList.contains('light-mode');
    
    if (icon) {
      if (isLight) {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
        localStorage.setItem('sh5_theme', 'light');
      } else {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
        localStorage.setItem('sh5_theme', 'dark');
      }
    } else {
      localStorage.setItem('sh5_theme', isLight ? 'light' : 'dark');
    }
  });
});
