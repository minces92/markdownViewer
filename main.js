const { app, BrowserWindow, ipcMain, dialog, Menu, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // For simplicity in this lite app. In production, use preload script.
    },
    icon: path.join(__dirname, 'icon.png')
  });

  mainWindow.loadFile('index.html');

  // Open the DevTools.
  // mainWindow.webContents.openDevTools();

  // Handle file open from command line (Windows)
  if (process.platform === 'win32' && process.argv.length >= 2) {
    const openFilePath = process.argv[1];
    if (openFilePath && openFilePath !== '.') {
      mainWindow.webContents.on('did-finish-load', () => {
        mainWindow.webContents.send('open-file', openFilePath);
      });
    }
  }
}

app.whenReady().then(() => {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Tab',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            if (mainWindow) mainWindow.webContents.send('new-tab');
          }
        },
        {
          label: 'Open File',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            if (mainWindow) {
              const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
                properties: ['openFile'],
                filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'txt'] }]
              });
              if (!canceled && filePaths.length > 0) {
                mainWindow.webContents.send('open-file', filePaths[0]);
              }
            }
          }
        },
        {
          label: 'Save',
          accelerator: 'CmdOrCtrl+S',
          click: () => {
            if (mainWindow) mainWindow.webContents.send('save-file-command');
          }
        },
        {
          label: 'Save As',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => {
            if (mainWindow) mainWindow.webContents.send('save-as-command');
          }
        },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'delete' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);

  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// macOS open file
app.on('open-file', (event, path) => {
  event.preventDefault();
  if (mainWindow) {
    mainWindow.webContents.send('open-file', path);
  }
});


// IPC Handlers
ipcMain.handle('read-file', async (event, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return { success: true, content };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('save-file', async (event, { filePath, content, forceDialog }) => {
  try {
    let targetPath = filePath;
    if (!targetPath || forceDialog) {
      const { canceled, filePath: savePath } = await dialog.showSaveDialog(mainWindow, {
        defaultPath: targetPath || undefined,
        filters: [{ name: 'Markdown', extensions: ['md'] }]
      });
      if (canceled) return { success: false, canceled: true };
      targetPath = savePath;
    }

    fs.writeFileSync(targetPath, content, 'utf-8');
    return { success: true, filePath: targetPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('show-open-dialog', async (event) => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'txt'] }]
  });

  if (canceled || filePaths.length === 0) {
    return { canceled: true };
  }

  // We could read here, but renderer calls 'read-file' separately or we can return path
  // Renderer expects: just triggering openFile(path)
  // Let's send the path back or send an event.
  // In renderer: ipcRenderer.invoke('show-open-dialog'); -> wait ?
  // Actually renderer implementation:
  // const result = await ipcRenderer.invoke('open-file-dialog'); ... 
  // Wait, I used `ipcRenderer.invoke('show-open-dialog')` in renderer, but I didn't await a return value to do anything with it in the listener.
  // Ah, in renderer: 
  /*
  openFileBtn.addEventListener('click', async () => {
      ipcRenderer.invoke('show-open-dialog');
  });
  */
  // So main process should probably send 'open-file' event back, OR return filepath.
  // Logic in renderer `openFileBtn` listener is simple. 
  // Let's make main process emit 'open-file' to keep it consistent with the menu/CLI way.

  mainWindow.webContents.send('open-file', filePaths[0]);
  return { canceled: false };
});

ipcMain.on('set-theme', (event, theme) => {
  nativeTheme.themeSource = theme;
});
