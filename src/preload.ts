import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
    getSources: () => ipcRenderer.invoke('get-sources'),
    startSession: (sessionName?: string) => ipcRenderer.invoke('start-session', sessionName),
    saveFile: (data: any) => ipcRenderer.invoke('save-file', data),
    openFolder: (folderPath: string) => ipcRenderer.invoke('open-folder', folderPath)
});
