import { app, BrowserWindow, ipcMain, desktopCapturer, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

function createWindow() {
    const win = new BrowserWindow({
        width: 1000,
        height: 700,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    win.loadFile('index.html');
}

app.whenReady().then(createWindow);

// IPC handler for screen sources
ipcMain.handle('get-sources', async () => {
    const sources = await desktopCapturer.getSources({
        types: ['screen', 'window'],
        thumbnailSize: { width: 300, height: 200 }
    });

    return sources.map((s) => ({
        id: s.id,
        name: s.name,
        thumbnail: s.thumbnail.toDataURL()
    }));
});

let currentSessionId: string | null = null;
let currentFolderName: string | null = null;

ipcMain.handle('start-session', (_, sessionName?: string) => {
    currentSessionId = uuidv4();

    currentFolderName = sessionName ? `${sessionName}_${currentSessionId.slice(0, 8)}` : currentSessionId;

    const folder = path.join(app.getPath('videos'), currentFolderName);

    fs.mkdirSync(folder, { recursive: true });

    return { sessionId: currentSessionId, folderName: currentFolderName };
});

ipcMain.handle('save-file', (_, { buffer, name }) => {
    if (!currentFolderName) throw new Error('No session');

    const folder = path.join(app.getPath('videos'), currentFolderName);

    const filePath = path.join(folder, name);

    fs.writeFileSync(filePath, Buffer.from(buffer));

    return filePath;
});

ipcMain.handle('open-folder', (_, folderPath: string) => {
    shell.openPath(folderPath);
});
