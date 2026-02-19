import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ComponentType } from 'react';
import * as React from 'react';
import {
  Home,
  FileVideo,
  Folder,
  Film,
  Tv,
  CheckCircle,
  FileText,
  Loader2,
  Database,
  Link as LinkIcon,
  Upload,
  Server,
  User,
  XCircle,
  Globe,
  Clock,
  Shield,
  Download,
  FileSpreadsheet,
  PlayCircle,
  MonitorPlay,
  Play,
  Pause,
  Trash2,
  Plus,
  AlertCircle,
  HardDrive,
  File as FileIcon,
  X,
  FolderOpen,
  TerminalSquare,
  Edit2,
  Mic,
  Speaker,
  Wand2,
  Volume2,
  Headphones,
  Baby,
  Skull,
  Ghost,
  Zap,
  Radio,
  Megaphone,
  Phone,
  Bot,
  Smile,
  Youtube,
  Search,
  Music,
  Video,
  ListVideo,
  Settings2,
  BarChart3,
  History,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ModuleConfig } from '../types/module';
import { Terminal } from '../components/ui/Terminal';
import { DownloadManagerService } from '../components/DownloadManager';
import { confirmAction } from '../utils/confirm';

interface LoadedModule {
  config: ModuleConfig;
  Component: ComponentType;
}

export interface ModuleContextValue {
  modules: LoadedModule[];
  hasModuleUpdates?: boolean;
  moduleUpdatesCount?: number;
}

const ModuleContext = createContext<ModuleContextValue>({ modules: [], hasModuleUpdates: false, moduleUpdatesCount: 0 });

interface InstalledModuleInfo {
  id: string;
  name: string;
  description: string;
  version: string;
  route?: string;
  iconName?: string;
  entryPath: string;
  manifestPath: string;
}

function mapIcon(name: string) {
  if (name === 'Home') return Home;
  if (name === 'FileVideo') return FileVideo;
  if (name === 'Tv') return Tv;
  if (name === 'Download') return Download;
  if (name === 'Database') return Database;
  if (name === 'Server') return Server;
  if (name === 'MonitorPlay') return MonitorPlay;
  if (name === 'TerminalSquare') return TerminalSquare;
  if (name === 'Mic') return Mic;
  if (name === 'Youtube') return Youtube;
  return Home;
}

export function ModuleProvider({ children }: { children: ReactNode }) {
  const [modules, setModules] = useState<LoadedModule[]>([]);
  const [hasModuleUpdates, setHasModuleUpdates] = useState(false);
  const [moduleUpdatesCount, setModuleUpdatesCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const loaded: LoadedModule[] = [];
        const api = {
          toast,
          Terminal,
          downloadManager: DownloadManagerService,
          confirm: confirmAction,
          icons: {
            Folder,
            Film,
            Tv,
            CheckCircle,
            FileText,
            Loader2,
            Database,
            LinkIcon,
            Upload,
            Server,
            User,
            XCircle,
            Globe,
            Clock,
            Shield,
            Download,
            FileSpreadsheet,
            PlayCircle,
            MonitorPlay,
            Play,
            Pause,
            Trash2,
            Plus,
            AlertCircle,
            HardDrive,
            FileIcon,
            X,
            FolderOpen,
            TerminalSquare,
            Edit2,
            Mic,
            Speaker,
            Wand2,
            Volume2,
            Headphones,
            Baby,
            Skull,
            Ghost,
            Zap,
            Radio,
            Megaphone,
            Phone,
            Bot,
            Smile,
            Youtube,
            Search,
            Music,
            Video,
            ListVideo,
            Settings2,
            BarChart3,
            History,
            CheckCircle2,
          },
        };

        const installed = (await window.electronAPI.modules.listInstalled()) as InstalledModuleInfo[] || [];
        console.log('[ModuleContext] installed count', installed.length);
        for (const info of installed) {
          try {
            const res = await window.electronAPI.modules.getEntryCode(info.id);
            if (!res.success || !res.code) {
              throw new Error(res.error || 'Unable to read entry code');
            }
            const blobUrl = URL.createObjectURL(new Blob([res.code], { type: 'text/javascript' }));
            console.log('[ModuleContext] import blob url', blobUrl);
            const remote = await import(/* @vite-ignore */ blobUrl);
            URL.revokeObjectURL(blobUrl);
            const factory = (remote as any).createModule;
            if (typeof factory !== 'function') continue;
            const Component = factory(React, api) as ComponentType;

            const config: ModuleConfig = {
              id: info.id,
              name: info.name,
              description: info.description,
              icon: mapIcon(info.iconName || ''),
              path: (info.route || `/${info.id}`).replace(/^\//, '/'),
              version: info.version,
              isEnabled: true,
            };

            loaded.push({
              config,
              Component,
            });
            console.log('[ModuleContext] loaded module', info.id);
          } catch (e: any) {
            console.error('[ModuleContext] import failed', info.id, String(e?.message || e));
          }
        }

        try {
          const env = (import.meta as any).env || {};
          const baseUrl = env.VITE_MODULES_URL || 'https://tools.moowglax.fr';
          const registryUrl = `${String(baseUrl).replace(/\/$/, '')}/modules/index.json`;
          const res = await fetch(registryUrl);
          if (res.ok) {
            const registry: { id: string; version: string; enabled?: boolean }[] = await res.json();
            const filtered = registry.filter(r => r.enabled !== false);
            const rmap = new Map(filtered.map(r => [r.id, r.version]));
            const count = installed.reduce((acc, inst) => {
              const rv = rmap.get(inst.id);
              if (rv && rv !== inst.version) return acc + 1;
              return acc;
            }, 0);
            if (!cancelled) {
              setHasModuleUpdates(count > 0);
              setModuleUpdatesCount(count);
            }
          } else {
            if (!cancelled) {
              setHasModuleUpdates(false);
              setModuleUpdatesCount(0);
            }
          }
        } catch {
          if (!cancelled) {
            setHasModuleUpdates(false);
            setModuleUpdatesCount(0);
          }
        }

        if (!cancelled) {
          setModules(loaded);
          console.log('[ModuleContext] setModules size', loaded.length);
        }
      } catch {
        if (!cancelled) {
          setModules([]);
          console.log('[ModuleContext] load failed, set empty');
        }
      }
    };

    load();
    const onChanged = () => load();
    window.addEventListener('modules:changed', onChanged);

    return () => {
      cancelled = true;
      window.removeEventListener('modules:changed', onChanged);
    };
  }, []);

  return (
    <ModuleContext.Provider value={{ modules, hasModuleUpdates, moduleUpdatesCount }}>
      {children}
    </ModuleContext.Provider>
  );
}

export function useModules() {
  return useContext(ModuleContext);
}
