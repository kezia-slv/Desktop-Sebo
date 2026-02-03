import { contextBridge, ipcRenderer } from 'electron/renderer';

contextBridge.exposeInMainWorld(
    'darkMode', {
    toggle: () => ipcRenderer.invoke('dark-mode:toggle')
}
)

contextBridge.exposeInMainWorld(
    // window.api.listar()
    'api', {
    listar: () => ipcRenderer.invoke('usuarios:listar'),
    cadastrar: (usuario) => ipcRenderer.invoke('usuarios:cadastrar', usuario),
    buscarporid: (uuid) => ipcRenderer.invoke("usuarios:buscarPorId", uuid),
    editarUsuario: (usuario) => ipcRenderer.invoke("usuarios:editar", usuario),
    removerUsuario: (uuid) => ipcRenderer.invoke("usuarios:removerusuario", uuid),
    // APIs para banco MySQL remoto
    remote: {
        buscarItens: (filtros) => ipcRenderer.invoke('remote:buscarItens', filtros),
        buscarCategorias: () => ipcRenderer.invoke('remote:buscarCategorias'),
        buscarGeneros: () => ipcRenderer.invoke('remote:buscarGeneros'),
        buscarConfig: () => ipcRenderer.invoke('remote:buscarConfig'),
        buscarHistorico: (email) => ipcRenderer.invoke('remote:buscarHistorico', email),
        buscarRecomendacoes: (params) => ipcRenderer.invoke('remote:buscarRecomendacoes', params)
    }
}
)