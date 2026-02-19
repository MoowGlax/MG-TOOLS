import { useEffect, useMemo, useState } from 'react';
import { Package, RefreshCw, Search, Download, Trash2, ArrowUpCircle } from 'lucide-react';
import { toast } from 'sonner';

interface RemoteIndexItem {
  id: string;
  name: string;
  description: string;
  version: string;
  route: string;
  iconName: string;
  manifestUrl: string;
  enabled?: boolean;
}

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

function toAbsolute(baseUrl: string, url: string) {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (!url.startsWith('/')) return `${baseUrl.replace(/\/$/, '')}/${url}`;
  return `${baseUrl.replace(/\/$/, '')}${url}`;
}

export function Modules() {
  const [registry, setRegistry] = useState<RemoteIndexItem[]>([]);
  const [installed, setInstalled] = useState<InstalledModuleInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [showManual, setShowManual] = useState(false);

  const env = (import.meta as any).env || {};
  const baseUrl = env.VITE_MODULES_URL || 'https://tools.moowglax.fr';
  const registryUrl = `${baseUrl.replace(/\/$/, '')}/modules/index.json`;

  const addLog = (label: string, data?: unknown) => {
    try {
      console.log('[Modules]', label, data);
    } catch {
      console.log('[Modules]', label);
    }
  };

  const installedMap = useMemo(() => {
    const m = new Map<string, InstalledModuleInfo>();
    for (const item of installed) m.set(item.id, item);
    return m;
  }, [installed]);
  
  const registryMap = useMemo(() => {
    const m = new Map<string, RemoteIndexItem>();
    for (const item of registry) {
      if (item.enabled === false) continue;
      m.set(item.id, item);
    }
    return m;
  }, [registry]);
  
  const updatesCount = useMemo(() => {
    let c = 0;
    for (const inst of installed) {
      const r = registryMap.get(inst.id);
      if (r && inst.version && r.version && inst.version !== r.version) c++;
    }
    return c;
  }, [installed, registryMap]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return registry;
    return registry.filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q)
    );
  }, [registry, query]);

  const load = async () => {
    setLoading(true);
    addLog('load:start', { registryUrl });
    try {
      const res = await fetch(registryUrl);
      addLog('load:registry:status', { ok: res.ok, status: res.status });
      if (res.ok) {
        const data: RemoteIndexItem[] = await res.json();
        setRegistry(data);
        addLog('load:registry:success', { count: data.length });
      } else {
        setRegistry([]);
        addLog('load:registry:failed');
      }
    } catch (e: any) {
      setRegistry([]);
      addLog('load:registry:error', { error: String(e?.message || e) });
    }
    try {
      const list = await window.electronAPI.modules.listInstalled();
      setInstalled(Array.isArray(list) ? list : []);
      addLog('load:installed:success', { count: Array.isArray(list) ? list.length : 0 });
    } catch (e: any) {
      setInstalled([]);
      addLog('load:installed:error', { error: String(e?.message || e) });
    }
    setLoading(false);
    addLog('load:end');
  };

  useEffect(() => {
    load();
  }, []);

  const installManifest = async (manifestUrl: string) => {
    const isBlocked = registry.some(r => r.manifestUrl === manifestUrl && r.enabled === false);
    if (isBlocked) {
      toast.error('Module non disponible');
      addLog('install:blocked', { manifestUrl });
      return;
    }
    const url = toAbsolute(baseUrl, manifestUrl);
    addLog('install:request', { url });
    try {
      const result = await window.electronAPI.modules.installFromManifest(url);
      addLog('install:result', result);
      if ((result as any)?.success === false) {
        toast.error('Installation échouée');
        addLog('install:failed', { error: (result as any)?.error });
      } else {
        toast.success('Module installé');
        await load();
        addLog('install:load:done');
        window.dispatchEvent(new Event('modules:changed'));
        addLog('event:modules:changed:dispatched');
      }
    } catch (e: any) {
      toast.error('Installation échouée');
      addLog('install:error', { error: String(e?.message || e) });
    }
  };

  const removeModule = async (id: string) => {
    addLog('remove:request', { id });
    try {
      const result = await window.electronAPI.modules.remove(id);
      addLog('remove:result', result);
      if ((result as any)?.success === false) {
        toast.error('Suppression échouée');
        addLog('remove:failed');
      } else {
        toast.success('Module supprimé');
        await load();
        addLog('remove:load:done');
        window.dispatchEvent(new Event('modules:changed'));
        addLog('event:modules:changed:dispatched');
      }
    } catch (e: any) {
      toast.error('Suppression échouée');
      addLog('remove:error', { error: String(e?.message || e) });
    }
  };

  const handleManualInstall = async () => {
    const url = manualUrl.trim();
    if (!url) return;
    await installManifest(url);
    addLog('manual:url', { url });
    setManualUrl('');
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-200">
      <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Modules</h1>
              <p className="text-sm text-muted-foreground">Installer, mettre à jour ou supprimer des modules.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                const prevIds = new Set(registry.map(r => r.id));
                await load();
                const newModulesCount = registry.filter(r => !prevIds.has(r.id)).length;
                const msg = `Actualisé (installés: ${installed.length}, mises à jour: ${updatesCount}${newModulesCount ? `, nouveaux: ${newModulesCount}` : ''})`;
                toast.success(msg);
              }}
              className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
              disabled={loading}
            >
              <span className="flex items-center gap-2">
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Actualiser
              </span>
            </button>
            <button
              onClick={() => setShowManual(true)}
              className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              disabled={loading}
            >
              Installation manuelle
            </button>
          </div>
      </div>
      
      <div className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <span className="mr-4">Installés: {installed.length}</span>
        <span className="mr-4">Mises à jour: {updatesCount}</span>
        <span>Catalogue: {registry.length}</span>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="bg-card border rounded-xl p-4 shadow-sm">
          <div className="text-sm font-bold uppercase tracking-wider mb-4 text-muted-foreground">Recherche</div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-muted rounded-lg text-muted-foreground">
              <Search className="h-4 w-4" />
            </div>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un module…"
              className="flex-1 bg-transparent outline-none text-sm rounded-md border px-3 py-2"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((item) => {
          const inst = installedMap.get(item.id);
          const isInstalled = !!inst;
          const needsUpdate = isInstalled && inst!.version && item.version && inst!.version !== item.version;
          const isBlocked = item.enabled === false;
          return (
            <div key={item.id} className="group relative overflow-hidden rounded-xl border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">{item.name}</h3>
                    <p className="text-xs text-muted-foreground">v{item.version}</p>
                  </div>
                </div>
                {isBlocked ? (
                  <span className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-500">
                    Indisponible
                  </span>
                ) : isInstalled ? (
                  <span className="text-xs px-2 py-1 rounded bg-green-500/10 text-green-500">
                    Installé
                  </span>
                ) : (
                  <span className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">
                    Disponible
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground mb-4">{item.description}</p>
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span>{isInstalled ? `Installé: v${inst!.version}` : 'Non installé'}</span>
                  {isBlocked && (
                    <span className="text-red-500">
                      Module non disponible
                    </span>
                  )}
                  {needsUpdate && (
                    <>
                      <span className="text-primary">Mise à jour disponible</span>
                      <button
                        onClick={() => installManifest(item.manifestUrl)}
                        className="flex items-center gap-2 rounded-full bg-blue-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-600 shadow-sm"
                        disabled={loading || isBlocked}
                      >
                        <ArrowUpCircle className="h-3 w-3" />
                        Mettre à jour
                      </button>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!isInstalled && (
                    <button
                      onClick={() => installManifest(item.manifestUrl)}
                      className="flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                      disabled={loading || isBlocked}
                    >
                      <Download className="h-4 w-4" />
                      Installer
                    </button>
                  )}
                  {isInstalled && (
                    <>
                      <button
                        onClick={() => removeModule(item.id)}
                        className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
                        disabled={loading}
                      >
                        <Trash2 className="h-4 w-4" />
                        Désinstaller
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {showManual && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border bg-card p-4 shadow-lg">
            <div className="text-sm font-bold uppercase tracking-wider mb-4 text-muted-foreground">Installation manuelle</div>
            <div className="space-y-3">
              <input
                value={manualUrl}
                onChange={(e) => setManualUrl(e.target.value)}
                placeholder="URL du manifest.json"
                className="w-full bg-transparent outline-none text-sm rounded-md border px-3 py-2"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowManual(false)}
                  className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
                >
                  Annuler
                </button>
                <button
                  onClick={async () => { await handleManualInstall(); setShowManual(false); }}
                  className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  disabled={loading}
                >
                  Installer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
