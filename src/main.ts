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

    console.log('=== START SESSION ===');
    console.log('Received sessionName:', sessionName);
    console.log('Generated UUID:', currentSessionId);

    currentFolderName = sessionName ? `${sessionName}_${currentSessionId.slice(0, 8)}` : currentSessionId;

    console.log('Final folderName:', currentFolderName);

    const folder = path.join(app.getPath('videos'), currentFolderName);
    console.log('Full folder path:', folder);

    fs.mkdirSync(folder, { recursive: true });
    console.log('Folder created successfully');

    return { sessionId: currentSessionId, folderName: currentFolderName };
});

ipcMain.handle('save-file', (_, { buffer, name }) => {
    console.log('=== SAVE FILE ===');
    console.log('File name:', name);
    console.log('currentFolderName:', currentFolderName);
    console.log('currentSessionId:', currentSessionId);

    if (!currentFolderName) throw new Error('No session');

    const folder = path.join(app.getPath('videos'), currentFolderName);
    console.log('Saving to folder:', folder);

    const filePath = path.join(folder, name);
    console.log('Full file path:', filePath);

    fs.writeFileSync(filePath, Buffer.from(buffer));
    console.log('File saved successfully');

    return filePath;
});

ipcMain.handle('open-folder', (_, folderPath: string) => {
    shell.openPath(folderPath);
});
