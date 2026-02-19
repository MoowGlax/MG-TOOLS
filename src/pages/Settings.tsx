import { useState, useEffect } from 'react';
import * as React from 'react';
import { useLocation } from 'react-router-dom';
import { Save, Check, AlertCircle, Loader2, Download, Database, ChevronDown, ChevronRight, Bell, MessageSquare, ExternalLink, ArrowUp, ArrowDown, Eye, EyeOff, LayoutTemplate, Server } from 'lucide-react';
import { NotificationsService } from '../services/notifications';
import { toast } from 'sonner';

import { confirmAction } from '../utils/confirm';
import { useModules } from '../contexts/ModuleContext';

export function Settings() {
  const location = useLocation();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    deluge: false,
    prowlarr: false,
    synology: false,
    tmdb: false,
    notifications: false,
    advanced: false,
    sidebar: false,
    modules: false,
  });

  useEffect(() => {
    // Ouvrir la section demandée via la navigation state
    if (location.state && location.state.section) {
      setOpenSections(prev => ({ ...prev, [location.state.section]: true }));
    }
  }, [location]);

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Paramètres</h1>
      
      <div className="space-y-4">
        <SidebarSettings isOpen={openSections.sidebar} onToggle={() => toggleSection('sidebar')} />
        <ExternalModuleSettings isOpen={openSections.modules} onToggle={() => toggleSection('modules')} />
        <NotificationSettings isOpen={openSections.notifications} onToggle={() => toggleSection('notifications')} />
        <AdvancedSettings isOpen={openSections.advanced} onToggle={() => toggleSection('advanced')} />
        
      </div>
    </div>
  );
}

function ExternalModuleSettings({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  const { modules } = useModules();
  const [selected, setSelected] = useState<string | null>(null);
  const [Comp, setComp] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [availableIds, setAvailableIds] = useState<string[]>([]);
  const [configuredIds, setConfiguredIds] = useState<string[]>([]);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancel = false;
    const run = async () => {
      setScanning(true);
      const available: string[] = [];
      const configured: string[] = [];
      for (const m of modules) {
        try {
          const res = await window.electronAPI.modules.getSettingsCode(m.config.id);
          if (res.success && res.code) {
            available.push(m.config.id);
            try {
              const blobUrl = URL.createObjectURL(new Blob([res.code], { type: 'text/javascript' }));
              const remote = await import(/* @vite-ignore */ blobUrl);
              URL.revokeObjectURL(blobUrl);
              const fn = (remote as any).isConfigured;
              if (typeof fn === 'function') {
                const ok = await Promise.resolve(fn(window.electronAPI));
                if (ok) configured.push(m.config.id);
              }
            } catch {}
          }
        } catch {}
      }
      if (!cancel) {
        setAvailableIds(available);
        setConfiguredIds(configured);
        setScanning(false);
      }
    };
    run();
    return () => { cancel = true; };
  }, [isOpen, modules]);

  const openFor = async (id: string) => {
    setSelected(id);
    setLoading(true);
    try {
      const res = await window.electronAPI.modules.getSettingsCode(id);
      if (!res.success || !res.code) {
        toast.error('Ce module ne fournit pas de paramètres');
        setSelected(null);
        setComp(null);
      } else {
        const blobUrl = URL.createObjectURL(new Blob([res.code], { type: 'text/javascript' }));
        const remote = await import(/* @vite-ignore */ blobUrl);
        URL.revokeObjectURL(blobUrl);
        const factory = (remote as any).createSettings;
        if (typeof factory !== 'function') {
          toast.error('Paramètres invalides pour ce module');
          setSelected(null);
          setComp(null);
        } else {
          const api = { toast };
          const C = factory(React, api);
          setComp(() => C);
        }
      }
    } catch (e: any) {
      toast.error('Impossible de charger les paramètres');
      setSelected(null);
      setComp(null);
    }
    setLoading(false);
  };
  
  if (!isOpen) {
    return (
      <div 
        onClick={onToggle}
        className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm hover:bg-accent/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className="p-2 bg-primary/10 rounded-full">
            <Server className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Paramètres des modules externes</h2>
            <p className="text-sm text-muted-foreground">Configurer uniquement les modules installés</p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-muted-foreground" />
      </div>
    );
  }
  
  return (
    <div className="rounded-lg border bg-card shadow-sm overflow-hidden transition-all">
      <div 
        onClick={onToggle}
        className="flex items-center justify-between p-4 border-b bg-muted/30 cursor-pointer hover:bg-muted/50"
      >
        <div className="flex items-center gap-4">
          <div className="p-2 bg-primary/10 rounded-full">
            <Server className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Paramètres des modules externes</h2>
            <p className="text-sm text-muted-foreground">Affiche uniquement les modules installés</p>
          </div>
        </div>
        <ChevronDown className="h-5 w-5 text-muted-foreground" />
      </div>
      
      <div className="p-6 space-y-4">
        {modules.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun module installé.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {modules
              .filter(m => availableIds.includes(m.config.id))
              .map(m => {
                const ok = configuredIds.includes(m.config.id);
                return (
                  <div key={m.config.id} className="rounded-lg border p-4 flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{m.config.name}</div>
                      <div className="text-xs text-muted-foreground truncate">v{m.config.version}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${ok ? 'bg-green-500/10 text-green-600' : 'bg-amber-500/10 text-amber-600'}`}>
                        {ok ? <Check className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                        {ok ? 'Configuré' : 'À configurer'}
                      </div>
                      <button
                        onClick={() => openFor(m.config.id)}
                        className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                        disabled={loading || scanning}
                      >
                        Configurer
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
      
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40">
          <div className="w-full max-w-2xl rounded-xl border bg-card p-4 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Paramètres du module</div>
              <button
                onClick={() => { setSelected(null); setComp(null); }}
                className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
              >
                Fermer
              </button>
            </div>
            <div className="min-h-48">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : Comp ? (
                <Comp />
              ) : (
                <p className="text-sm text-muted-foreground">Aucun paramètre disponible pour ce module.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdvancedSettings({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
    const handleOpenUserData = async () => {
        await window.electronAPI.openUserData();
    };

    const handleReset = async () => {
        if (await confirmAction('Êtes-vous sûr de vouloir tout réinitialiser ? Cette action est irréversible.')) {
            const success = await window.electronAPI.resetConfig();
            if (!success) toast.error("Erreur lors de la réinitialisation");
        }
    };

    const handleExport = async () => {
        toast.custom((t) => (
            <div className="flex flex-col gap-4 w-full bg-background border border-border rounded-lg p-4 shadow-lg max-w-md">
                <div className="flex flex-col gap-1">
                    <h3 className="font-semibold text-base">Format d'exportation</h3>
                    <p className="text-sm text-muted-foreground">Choisissez le type de sauvegarde :</p>
                </div>

                <div className="space-y-3">
                    <div className="p-3 rounded-md bg-amber-500/10 border border-amber-500/20 space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-amber-600 dark:text-amber-500 font-medium text-sm">⚠️ Clair (Portable)</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Les mots de passe sont lisibles. Restaurable sur <span className="font-medium">n'importe quel PC</span>.
                            <br/><span className="text-destructive font-medium">À conserver en lieu sûr !</span>
                        </p>
                    </div>

                    <div className="p-3 rounded-md bg-primary/10 border border-primary/20 space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-primary font-medium text-sm">🔒 Chiffré (Ce PC)</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Sécurisé avec la clé système. Restaurable <span className="font-medium">UNIQUEMENT sur ce PC</span>.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 justify-end pt-2">
                    <button
                        onClick={() => toast.dismiss(t)}
                        className="px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        Annuler
                    </button>
                    <button
                        onClick={async () => {
                            toast.dismiss(t);
                            const success = await window.electronAPI.exportConfig('clear');
                            if (success) toast.success('Configuration exportée (Portable)');
                            else toast.error("Échec de l'exportation");
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-amber-500 text-white rounded hover:bg-amber-600 transition-colors"
                    >
                        Portable
                    </button>
                    <button
                        onClick={async () => {
                            toast.dismiss(t);
                            const success = await window.electronAPI.exportConfig('encrypted');
                            if (success) toast.success('Configuration exportée (Sécurisée)');
                            else toast.error("Échec de l'exportation");
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
                    >
                        Sécurisé (Recommandé)
                    </button>
                </div>
            </div>
        ), {
            duration: Infinity,
        });
    };

    const handleImport = async () => {
        if (await confirmAction('Importer une configuration écrasera les données actuelles. Continuer ?')) {
            const success = await window.electronAPI.importConfig();
            if (success) toast.success('Configuration importée avec succès');
            else toast.error("Échec de l'importation");
        }
    };

    return (
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div 
                className="flex items-center justify-between p-6 cursor-pointer hover:bg-accent/50 transition-colors"
                onClick={onToggle}
            >
                <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/10 rounded-full">
                        <Database className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold">Avancé</h2>
                        <p className="text-sm text-muted-foreground">Gestion des données et configuration</p>
                    </div>
                </div>
                {isOpen ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
            </div>

            {isOpen && (
                <div className="p-6 border-t space-y-6">
                    <div className="space-y-4">
                        <h3 className="font-medium">Données de l'application</h3>
                        <div className="flex flex-col gap-2">
                            <button 
                                onClick={handleOpenUserData}
                                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit"
                            >
                                <ExternalLink className="h-4 w-4" />
                                Ouvrir le dossier de données (AppData)
                            </button>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="font-medium">Sauvegarde et Restauration</h3>
                        <div className="flex gap-4">
                            <button
                                onClick={handleExport}
                                className="flex items-center gap-2 rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80"
                            >
                                <Download className="h-4 w-4" />
                                Exporter la configuration
                            </button>
                            <button
                                onClick={handleImport}
                                className="flex items-center gap-2 rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80"
                            >
                                <LayoutTemplate className="h-4 w-4" />
                                Importer une configuration
                            </button>
                        </div>
                    </div>

                    <div className="pt-4 border-t">
                        <h3 className="font-medium text-destructive mb-4">Zone de danger</h3>
                        <button
                            onClick={handleReset}
                            className="flex items-center gap-2 rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90"
                        >
                            <AlertCircle className="h-4 w-4" />
                            Réinitialiser l'application
                        </button>
                        <p className="mt-2 text-xs text-muted-foreground">
                            Cette action effacera toutes les données et préférences de l'application.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

function SidebarSettings({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  const { modules } = useModules();
  const [items, setItems] = useState<{id: string, label: string}[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  
  // Constante locale pour les labels
  const ALL_LABELS: Record<string, string> = {
      home: 'Accueil',
      settings: 'Paramètres'
  };
  const STATIC_IDS = ['home', 'settings'] as const;

  useEffect(() => {
      if (isOpen) {
          const dynamic = modules.map(m => m.config.id);
          const dynamicLabels: Record<string, string> = {};
          for (const m of modules) dynamicLabels[m.config.id] = m.config.name;
          const labels = { ...ALL_LABELS, ...dynamicLabels };

          const stored = localStorage.getItem('sidebar_config');
          if (stored) {
              const parsed = JSON.parse(stored);
              let order: string[] = parsed.order || [];
              let newHidden: string[] = parsed.hidden || [];

              const base = ['home', ...dynamic, 'settings'];
              base.forEach(id => {
                  if (!order.includes(id)) order.push(id);
              });
              order = order.filter(id => base.includes(id));
              newHidden = newHidden.filter(id => base.includes(id));

              setItems(order.map((id: string) => ({ id, label: labels[id] || id })));
              setHidden(newHidden);
          } else {
              const order = ['home', ...dynamic, 'settings'];
              setItems(order.map(id => ({ id, label: labels[id] || id })));
              setHidden([]);
          }
      }
  }, [isOpen, modules]);

  const save = (newItems: typeof items, newHidden: string[]) => {
      const config = {
          order: newItems.map(i => i.id),
          hidden: newHidden
      };
      localStorage.setItem('sidebar_config', JSON.stringify(config));
      window.dispatchEvent(new Event('sidebar-config-changed'));
  };

  const move = (index: number, direction: -1 | 1) => {
      const newItems = [...items];
      // Skip Home (index 0 usually)
      if (STATIC_IDS.includes(newItems[index].id as any)) return;
      
      const targetIndex = index + direction;
      // Check bounds
      if (targetIndex < 0 || targetIndex >= newItems.length) return;
      // Skip swapping with Home if Home is at target
      if (STATIC_IDS.includes(newItems[targetIndex].id as any)) return;

      const temp = newItems[index];
      newItems[index] = newItems[targetIndex];
      newItems[targetIndex] = temp;
      
      setItems(newItems);
      save(newItems, hidden);
  };

  const toggleHidden = (id: string) => {
      if (id === 'settings') return; // Cannot hide settings
      
      let newHidden;
      if (hidden.includes(id)) {
          newHidden = hidden.filter(h => h !== id);
      } else {
          newHidden = [...hidden, id];
      }
      setHidden(newHidden);
      save(items, newHidden);
  };

  if (!isOpen) {
    return (
      <div 
        onClick={onToggle}
        className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm hover:bg-accent/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className="p-2 bg-primary/10 rounded-full">
            <LayoutTemplate className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Personnalisation de la barre latérale</h2>
            <p className="text-sm text-muted-foreground">Gérer l'ordre et la visibilité des modules</p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card shadow-sm overflow-hidden transition-all">
        <div 
            onClick={onToggle}
            className="flex items-center justify-between p-4 border-b bg-muted/30 cursor-pointer hover:bg-muted/50"
        >
            <div className="flex items-center gap-4">
                <div className="p-2 bg-primary/10 rounded-full">
                    <LayoutTemplate className="h-6 w-6 text-primary" />
                </div>
                <div>
                    <h2 className="text-lg font-semibold">Personnalisation de la barre latérale</h2>
                    <p className="text-sm text-muted-foreground">Organisez votre espace de travail</p>
                </div>
            </div>
            <ChevronDown className="h-5 w-5 text-muted-foreground" />
        </div>
        
        <div className="p-6 space-y-4">
            <div className="grid gap-2">
                {items.map((item, index) => {
                    if (item.id === 'home' || item.id === 'settings') return null;
                    return (
                        <div key={item.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border">
                            <span className="font-medium flex items-center gap-2">
                                {item.label}
                            </span>
                            
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => toggleHidden(item.id)}
                                    className={`p-2 rounded-md transition-colors ${
                                        hidden.includes(item.id) ? 'text-muted-foreground hover:bg-muted hover:text-foreground' : 'text-primary bg-primary/10 hover:bg-primary/20'
                                    }`}
                                    title={hidden.includes(item.id) ? "Afficher" : "Masquer"}
                                >
                                    {hidden.includes(item.id) ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                                
                                <div className="w-px h-4 bg-border mx-1" />
                                
                                <button
                                    onClick={() => move(index, -1)}
                                    disabled={index === 0}
                                    className="p-2 hover:bg-muted rounded-md disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                    <ArrowUp className="h-4 w-4" />
                                </button>
                                <button
                                    onClick={() => move(index, 1)}
                                    disabled={index === items.length - 1}
                                    className="p-2 hover:bg-muted rounded-md disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                    <ArrowDown className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
            <p className="text-xs text-muted-foreground text-center">
                La page "Accueil" reste toujours en haut. La page "Paramètres" ne peut pas être masquée.
            </p>
        </div>
    </div>
  );
}

function NotificationSettings({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
    const [pushoverUser, setPushoverUser] = useState('');
    const [pushoverToken, setPushoverToken] = useState('');
    const [discordWebhook, setDiscordWebhook] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');
  
    useEffect(() => {
      const load = async () => {
        const pUser = await window.electronAPI.getCredentials('pushover_user');
        const pToken = await window.electronAPI.getCredentials('pushover_token');
        const dWebhook = await window.electronAPI.getCredentials('discord_webhook');
        
        if (pUser) setPushoverUser(pUser);
        if (pToken) setPushoverToken(pToken);
        if (dWebhook) setDiscordWebhook(dWebhook);
      };
      load();
    }, []);
  
    const handleSave = async () => {
        setStatus('loading');
        try {
            await window.electronAPI.saveCredentials('pushover_user', pushoverUser);
            await window.electronAPI.saveCredentials('pushover_token', pushoverToken);
            await window.electronAPI.saveCredentials('discord_webhook', discordWebhook);
            
            setStatus('success');
            setMessage('Configuration sauvegardée');
            setTimeout(() => setStatus('idle'), 2000);
        } catch (e) {
            setStatus('error');
            setMessage('Erreur de sauvegarde');
        }
    };

    const testPushover = async () => {
        if (!pushoverUser || !pushoverToken) {
            setStatus('error');
            setMessage('Configuration Pushover incomplète');
            return;
        }
        setStatus('loading');
        const success = await NotificationsService.testPushover(pushoverUser, pushoverToken);
        if (success) {
            setStatus('success');
            setMessage('Notification Pushover envoyée !');
        } else {
            setStatus('error');
            setMessage('Échec de l\'envoi Pushover');
        }
    };

    const testDiscord = async () => {
        if (!discordWebhook) {
            setStatus('error');
            setMessage('Webhook Discord manquant');
            return;
        }
        setStatus('loading');
        const success = await NotificationsService.testDiscord(discordWebhook);
        if (success) {
            setStatus('success');
            setMessage('Notification Discord envoyée !');
        } else {
            setStatus('error');
            setMessage('Échec de l\'envoi Discord');
        }
    };
  
    if (!isOpen) {
      return (
        <div 
          onClick={onToggle}
          className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm hover:bg-accent/50 cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="p-2 bg-primary/10 rounded-full">
              <Bell className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Notifications</h2>
              <p className="text-sm text-muted-foreground">Pushover & Discord</p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </div>
      );
    }
  
    return (
      <div className="rounded-lg border bg-card shadow-sm overflow-hidden transition-all">
        <div 
          onClick={onToggle}
          className="flex items-center justify-between p-4 border-b bg-muted/30 cursor-pointer hover:bg-muted/50"
        >
          <div className="flex items-center gap-4">
            <div className="p-2 bg-primary/10 rounded-full">
              <Bell className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Notifications</h2>
              <p className="text-sm text-muted-foreground">Configurer les alertes de changement de statut</p>
            </div>
          </div>
          <ChevronDown className="h-5 w-5 text-muted-foreground" />
        </div>
  
        <div className="p-6 space-y-6">
            {/* Pushover */}
            <div className="space-y-4 border-b pb-6">
                <h3 className="font-medium flex items-center gap-2">
                    <Bell className="h-4 w-4" /> Pushover
                </h3>
                <div className="space-y-2">
                    <label className="text-sm font-medium">User Key</label>
                    <input
                        type="password"
                        value={pushoverUser}
                        onChange={(e) => setPushoverUser(e.target.value)}
                        className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Votre clé utilisateur (User Key)"
                    />
                    <a href="https://pushover.net" target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1 w-fit">
                        Créer un compte Pushover <ExternalLink className="h-3 w-3" />
                    </a>
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium">API Token (Application)</label>
                    <input
                        type="password"
                        value={pushoverToken}
                        onChange={(e) => setPushoverToken(e.target.value)}
                        className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Token de l'application (API Token)"
                    />
                    <a href="https://pushover.net/apps/build" target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1 w-fit">
                        Créer une application Pushover <ExternalLink className="h-3 w-3" />
                    </a>
                </div>
                <button
                    onClick={testPushover}
                    className="text-xs bg-muted hover:bg-muted/80 px-3 py-1 rounded"
                >
                    Tester Pushover
                </button>
            </div>

            {/* Discord */}
            <div className="space-y-4">
                <h3 className="font-medium flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" /> Discord
                </h3>
                <div className="space-y-2">
                    <label className="text-sm font-medium">Webhook URL</label>
                    <input
                        type="password"
                        value={discordWebhook}
                        onChange={(e) => setDiscordWebhook(e.target.value)}
                        className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="https://discord.com/api/webhooks/..."
                    />
                </div>
                <button
                    onClick={testDiscord}
                    className="text-xs bg-muted hover:bg-muted/80 px-3 py-1 rounded"
                >
                    Tester Discord
                </button>
            </div>
  
            {message && (
                <div className={`flex items-center gap-2 rounded-md p-3 text-sm ${
                status === 'success' ? 'bg-green-500/10 text-green-500' : 
                status === 'error' ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'
                }`}>
                {status === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : 
                 status === 'success' ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                {message}
                </div>
            )}
  
            <div className="flex justify-end pt-2">
                <button
                onClick={handleSave}
                disabled={status === 'loading'}
                className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                {status === 'loading' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                    <Save className="h-4 w-4" />
                )}
                Sauvegarder tout
                </button>
            </div>
        </div>
      </div>
    );
}
