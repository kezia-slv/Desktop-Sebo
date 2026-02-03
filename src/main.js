import { app, BrowserWindow, ipcMain, nativeTheme } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import UsuarioController from './Main_back/Controllers/UsuarioController.js';
import ServicoController from './Main_back/Controllers/ServicoController.js';
import { initDatabase } from './Main_back/Database/db.js';
import dbConnector from './Main_back/DatabaseConnector.js';
import remoteDataController from './Main_back/RemoteDataController.js';
// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}
const controlerUsuario = new UsuarioController();
const controlerServico = new ServicoController();

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 600,
    transparent: false,
    alwaysOnTop: false,
    resizable: true,
    fullscreen: false,
    frame: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // and load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }

  // Open the DevTools.
  //mainWindow.webContents.openDevTools();
};

app.whenReady().then(async () => {
  createWindow();
  initDatabase();

  // Inicializa conexão com MySQL remoto
  try {
    await dbConnector.init();
    console.log('✅ Banco MySQL remoto conectado!');
  } catch (error) {
    console.error('⚠️  Erro ao conectar MySQL remoto:', error.message);
    console.error('   O PDV funcionará com dados locais apenas');
  }

  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });

  ipcMain.handle('dark-mode:toggle', () => {
    if (nativeTheme.shouldUseDarkColors) {
      nativeTheme.themeSource = 'light'
    } else {
      nativeTheme.themeSource = 'dark'
    }
    return nativeTheme.shouldUseDarkColors
  })

  ipcMain.handle("usuarios:buscarPorId", async (event, uuid) => {
    return await controlerUsuario.buscarUsuarioPorId(uuid);
  })

  ipcMain.handle("usuarios:removerusuario", async (event, uuid) => {
    return await controlerUsuario.removerUsuario(uuid);
  })

  ipcMain.handle("usuarios:listar", async () => {
    return await controlerUsuario.listar();
  })

  ipcMain.handle("usuarios:cadastrar", async (event, usuario) => {
    const resultado = await controlerUsuario.cadastrar(usuario);
    return resultado;
  })

  ipcMain.handle("usuarios:editar", async (event, usuario) => {
    const resultado = await controlerUsuario.atualizarUsuario(usuario);
    return resultado;
  })

  // IPC Handlers para Banco MySQL Remoto
  ipcMain.handle("remote:buscarItens", async (event, filtros) => {
    try {
      console.log('📥 IPC remote:buscarItens chamado. Filtros:', filtros);
      const start = Date.now();

      const itens = await remoteDataController.buscarItens(filtros || {});

      console.log(`📤 IPC remote:buscarItens retornou ${itens.length} itens em ${Date.now() - start}ms`);
      return itens;
    } catch (error) {
      console.error('❌ Erro CRÍTICO no IPC buscarItens:', error);
      return [];
    }
  })

  ipcMain.handle("remote:buscarCategorias", async () => {
    try {
      return await remoteDataController.buscarCategorias();
    } catch (error) {
      console.error('Erro IPC buscarCategorias:', error);
      return [];
    }
  })

  ipcMain.handle("remote:buscarGeneros", async () => {
    try {
      return await remoteDataController.buscarGeneros();
    } catch (error) {
      console.error('Erro IPC buscarGeneros:', error);
      return [];
    }
  })

  ipcMain.handle("remote:buscarConfig", async () => {
    try {
      return await remoteDataController.buscarConfig();
    } catch (error) {
      console.error('Erro IPC buscarConfig:', error);
      return { nome_loja: 'DEskotp Sebo', logo_url: null };
    }
  })

  ipcMain.handle("remote:buscarHistorico", async (event, email) => {
    try {
      return await remoteDataController.buscarHistoricoUsuario(email);
    } catch (error) {
      console.error('Erro IPC buscarHistorico:', error);
      return { error: error.message };
    }
  })

  ipcMain.handle("remote:buscarRecomendacoes", async (event, params) => {
    try {
      const limit = params?.limit || 4;
      return await remoteDataController.buscarRecomendacoes(limit);
    } catch (error) {
      console.error('Erro IPC buscarRecomendacoes:', error);
      return { error: error.message };
    }
  })

});


// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
