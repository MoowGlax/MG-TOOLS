import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  ping: () => ipcRenderer.invoke('ping'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  saveCredentials: (key: string, value: string) => ipcRenderer.invoke('save-credentials', key, value),
  getCredentials: (key: string) => ipcRenderer.invoke('get-credentials', key),
  saveData: (key: string, value: any) => ipcRenderer.invoke('save-data', key, value),
  getData: (key: string) => ipcRenderer.invoke('get-data', key),
  
  // Advanced Settings
  openUserData: () => ipcRenderer.invoke('app:open-user-data'),
  resetConfig: () => ipcRenderer.invoke('app:reset-config'),
  exportConfig: (mode?: 'clear' | 'encrypted') => ipcRenderer.invoke('app:export-config', mode),
  importConfig: () => ipcRenderer.invoke('app:import-config'),

  proxyRequest: (url: string, options: RequestInit) => ipcRenderer.invoke('proxy-request', url, options),
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),
  downloadFile: (url: string, filename: string, id: string, options?: any) => ipcRenderer.invoke('download-file', url, filename, id, options),
  copyLocalFile: (sourcePath: string, filename: string, id: string) => ipcRenderer.invoke('copy-local-file', sourcePath, filename, id),
  onDownloadProgress: (callback: (data: { id: string, progress: number, total: number, downloaded: number }) => void) => {
      const wrapper = (_event: any, data: any) => callback(data);
      ipcRenderer.on('download-progress', wrapper);
      return () => ipcRenderer.removeListener('download-progress', wrapper);
  },
  
  // Update API
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  quitAndInstall: () => ipcRenderer.invoke('quit-and-install'),
  notify: (title: string, body: string) => ipcRenderer.invoke('app:notify', title, body),
  log: (level: string, message: string) => ipcRenderer.invoke('log', level, message),
  onUpdateStatus: (callback: (status: string, message?: string) => void) => {
      const wrapper = (_event: any, status: string, message?: string) => callback(status, message);
      ipcRenderer.on('update-status', wrapper);
      return () => ipcRenderer.removeListener('update-status', wrapper);
  },
  onUpdateProgress: (callback: (percent: number) => void) => {
      const wrapper = (_event: any, percent: number) => callback(percent);
      ipcRenderer.on('update-download-progress', wrapper);
      return () => ipcRenderer.removeListener('update-download-progress', wrapper);
  },
  removeUpdateListeners: () => {
      ipcRenderer.removeAllListeners('update-status');
      ipcRenderer.removeAllListeners('update-download-progress');
  },

  // Youtube API
  youtube: {
      checkBinaries: () => ipcRenderer.invoke('youtube:check-binaries'),
      getBinariesPath: () => ipcRenderer.invoke('youtube:get-binaries-path'),
      getInfo: (url: string) => ipcRenderer.invoke('youtube:get-info', url),
      download: (url: string, options: any, id?: string) => ipcRenderer.invoke('youtube:download', url, options, id),
      cancel: (id?: string) => ipcRenderer.invoke('youtube:cancel', id),
      openDownloads: () => ipcRenderer.invoke('youtube:open-downloads'),
      onBinaryProgress: (callback: (status: string) => void) => {
          const wrapper = (_event: any, status: string) => callback(status);
          ipcRenderer.on('youtube:binary-progress', wrapper);
          return () => ipcRenderer.removeListener('youtube:binary-progress', wrapper);
      },
      onDownloadProgress: (callback: (data: any) => void) => {
          const wrapper = (_event: any, data: any) => callback(data);
          ipcRenderer.on('youtube:download-progress', wrapper);
          return () => ipcRenderer.removeListener('youtube:download-progress', wrapper);
      }
  },

  // Synology API
  synology: {
      login: (url: string, user: string, pass: string) => ipcRenderer.invoke('synology:login', url, user, pass),
      getSystemData: () => ipcRenderer.invoke('synology:get-system-data'),
      executeAction: (action: string) => ipcRenderer.invoke('synology:execute-action', action),
      openSsh: (user: string, host: string) => ipcRenderer.invoke('synology:open-ssh', user, host),
  },

  // SSH Terminal API
  ssh: {
    connect: (sessionId: string, config: any) => ipcRenderer.invoke('ssh:connect', sessionId, config),
    write: (sessionId: string, data: string) => ipcRenderer.invoke('ssh:write', sessionId, data),
    resize: (sessionId: string, cols: number, rows: number) => ipcRenderer.invoke('ssh:resize', sessionId, cols, rows),
    disconnect: (sessionId: string) => ipcRenderer.invoke('ssh:disconnect', sessionId),
    onData: (callback: (sessionId: string, data: string) => void) => {
        const wrapper = (_event: any, sessionId: string, data: string) => callback(sessionId, data);
        ipcRenderer.on('ssh:data', wrapper);
        return () => ipcRenderer.removeListener('ssh:data', wrapper);
    },
    onStatus: (callback: (sessionId: string, status: string) => void) => {
        const wrapper = (_event: any, sessionId: string, status: string) => callback(sessionId, status);
        ipcRenderer.on('ssh:status', wrapper);
        return () => ipcRenderer.removeListener('ssh:status', wrapper);
    },
    onError: (callback: (sessionId: string, error: string) => void) => {
        const wrapper = (_event: any, sessionId: string, error: string) => callback(sessionId, error);
        ipcRenderer.on('ssh:error', wrapper);
        return () => ipcRenderer.removeListener('ssh:error', wrapper);
    }
  },

  // IPTV API
  iptv: {
      check: (host: string, user?: string, pass?: string) => ipcRenderer.invoke('iptv:check', host, user, pass),
      getCategories: (host: string, user: string, pass: string, type: 'vod' | 'series') => ipcRenderer.invoke('iptv:get-categories', host, user, pass, type),
      getVodStreams: (host: string, user: string, pass: string, categoryId?: string) => ipcRenderer.invoke('iptv:get-vod-streams', host, user, pass, categoryId),
      getSeries: (host: string, user: string, pass: string, categoryId?: string) => ipcRenderer.invoke('iptv:get-series', host, user, pass, categoryId)
  },

  // STRM API
  strm: {
      generate: (options: any) => ipcRenderer.invoke('strm:generate', options),
      onProgress: (callback: (progress: any) => void) => {
          const wrapper = (_event: any, progress: any) => callback(progress);
          ipcRenderer.on('strm:progress', wrapper);
          return () => ipcRenderer.removeListener('strm:progress', wrapper);
      }
  },

  modules: {
      listInstalled: () => ipcRenderer.invoke('modules:list'),
      installFromManifest: (manifestUrl: string) => ipcRenderer.invoke('modules:install', manifestUrl),
      remove: (id: string) => ipcRenderer.invoke('modules:remove', id),
      getEntryCode: (id: string) => ipcRenderer.invoke('modules:get-entry-code', id),
      getSettingsCode: (id: string) => ipcRenderer.invoke('modules:get-settings-code', id)
  },

  selectFolder: () => ipcRenderer.invoke('app:select-folder')
});
