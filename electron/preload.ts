import { contextBridge, ipcRenderer } from 'electron';

// 렌더러 프로세스에 노출할 API
contextBridge.exposeInMainWorld('electronAPI', {
  // 플랫폼 정보
  platform: process.platform,
  
  // IPC 통신 (필요시 확장)
  send: (channel: string, data: unknown) => {
    const validChannels = ['toMain'];
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    }
  },
  
  receive: (channel: string, func: (...args: unknown[]) => void) => {
    const validChannels = ['fromMain'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (_event: any, ...args: any[]) => func(...args));
    }
  },
  
  // 앱 정보
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
});

// 타입 정의
declare global {
  interface Window {
    electronAPI: {
      platform: string;
      send: (channel: string, data: unknown) => void;
      receive: (channel: string, func: (...args: unknown[]) => void) => void;
      getAppVersion: () => Promise<string>;
    };
  }
}
