class Configuracao {
  constructor() {
    this.verificarConexao();
  }

  async modoEscuro() {
    const toggle = document.getElementById('toggle-dark-mode');
    if (toggle) {
      toggle.addEventListener('click', async () => {
        if (window.darkMode) {
          const isDarkMode = await window.darkMode.toggle();
          const themeSource = document.getElementById('theme-source');
          if (themeSource) themeSource.innerHTML = isDarkMode ? 'Dark' : 'Light';
        }
      });
    }
  }

  verificarConexao() {
    const updateOnlineStatus = () => {
      const statusEl = document.getElementById('status');
      if (statusEl) {
        statusEl.innerHTML = navigator.onLine ? 'online' : 'offline';
      }
    };
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
  }
}

export default Configuracao;