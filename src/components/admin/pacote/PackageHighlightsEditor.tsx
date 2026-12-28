import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG,
  fetchPackageHighlightsConfig,
  getHighlightColorBgClass,
  getHighlightIconComponent,
  PACKAGE_HIGHLIGHT_COLORS,
  PACKAGE_HIGHLIGHT_ICONS,
  PACKAGE_HIGHLIGHT_PRESETS,
  savePackageHighlightsConfig,
  type PackageHighlightColorKey,
  type PackageHighlightIconKey,
  type PackageHighlightItem,
  type PackageHighlightsConfig,
} from "@/lib/packageHighlights";

export const PackageHighlightsEditor = () => {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<PackageHighlightsConfig>(DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG);
  const [hasChanges, setHasChanges] = useState(false);

  // Form para criar novo item personalizado
  const [customTitle, setCustomTitle] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customIcon, setCustomIcon] = useState<PackageHighlightIconKey>("sparkles");
  const [customColor, setCustomColor] = useState<PackageHighlightColorKey>("emerald");

  useEffect(() => {
    let mounted = true;
    fetchPackageHighlightsConfig()
      .then((loaded) => {
        if (mounted) {
          setConfig(loaded);
          setHasChanges(false);
        }
      })
      .catch((err) => console.error("Erro ao carregar benefícios dos pacotes:", err))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const updateConfig = (updater: (prev: PackageHighlightsConfig) => PackageHighlightsConfig) => {
    setConfig((prev) => updater(prev));
    setHasChanges(true);
  };

  const isPresetActive = (preset: PackageHighlightItem) =>
    config.items.some(
      (item) =>
        item.id === preset.id ||
        item.title.trim().toLowerCase() === preset.title.trim().toLowerCase()
    );

  const handleTogglePreset = (preset: PackageHighlightItem) => {
    if (isPresetActive(preset)) {
      updateConfig((prev) => ({
        ...prev,
        items: prev.items.filter(
          (item) =>
            item.id !== preset.id &&
            item.title.trim().toLowerCase() !== preset.title.trim().toLowerCase()
        ),
      }));
    } else {
      updateConfig((prev) => ({
        ...prev,
        items: [...prev.items, { ...preset }],
      }));
    }
  };

  const handleAddCustomItem = () => {
    const title = customTitle.trim();
    if (!title) {
      toast.error("Digite o título do item personalizado.");
      return;
    }

    const newItem: PackageHighlightItem = {
      id: `custom-${Date.now().toString(36)}`,
      title,
      description: customDescription.trim(),
      icon: customIcon,
      color: customColor,
    };

    updateConfig((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));

    setCustomTitle("");
    setCustomDescription("");
    toast.success(`"${title}" adicionado! Clique em Salvar alterações para publicar.`);
  };

  const handleEditItem = (index: number, patch: Partial<PackageHighlightItem>) => {
    updateConfig((prev) => {
      const next = [...prev.items];
      next[index] = { ...next[index], ...patch };
      return { ...prev, items: next };
    });
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= config.items.length) return;
    updateConfig((prev) => {
      const next = [...prev.items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, items: next };
    });
  };

  const handleRemoveItem = (index: number) => {
    updateConfig((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG);
    setHasChanges(true);
    toast.info("Padrão restaurado — clique em Salvar alterações para aplicar no site.");
  };

  const isAnyLocationVisible = config.showOnHome || config.showOnPacotes;

  const locationSummary =
    config.showOnHome && config.showOnPacotes
      ? "Home + /pacotes"
      : config.showOnHome
      ? "Somente Home"
      : config.showOnPacotes
      ? "Somente /pacotes"
      : "Oculto";

  const handleSave = async () => {
    if (isAnyLocationVisible && config.items.length === 0) {
      toast.error("Adicione pelo menos 1 item ou desative a exibição em ambos os locais.");
      return;
    }

    const hasEmptyTitle = config.items.some((item) => !item.title.trim());
    if (hasEmptyTitle) {
      toast.error("Todos os itens precisam ter um título preenchido.");
      return;
    }

    setSaving(true);
    try {
      await savePackageHighlightsConfig({
        ...config,
        visible: isAnyLocationVisible,
        sectionTitle: config.sectionTitle.trim() || DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG.sectionTitle,
        items: config.items.map((item) => ({
          ...item,
          title: item.title.trim(),
          description: item.description.trim(),
        })),
      });
      queryClient.invalidateQueries({ queryKey: ["package-highlights"] });
      setHasChanges(false);
      toast.success("Bloco 'Todos os pacotes incluem' atualizado no site!");
    } catch (error: any) {
      console.error("Erro ao salvar bloco de benefícios:", error);
      toast.error(error?.message || "Erro ao salvar alterações");
    } finally {
      setSaving(false);
    }
  };

  const previewColsClass =
    config.items.length <= 1
      ? "grid-cols-1 max-w-xs mx-auto"
      : config.items.length === 2
      ? "grid-cols-1 sm:grid-cols-2 max-w-xl mx-auto"
      : config.items.length === 3
      ? "grid-cols-1 sm:grid-cols-3"
      : config.items.length === 4
      ? "grid-cols-2 md:grid-cols-4"
      : "grid-cols-2 md:grid-cols-3";

  return (
    <Card id="bloco-pacotes-incluem" className="border-primary/20">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-5 h-5 text-primary" />
              <CardTitle className="text-xl">
                Bloco "{config.sectionTitle}"
              </CardTitle>
              <Badge variant={isAnyLocationVisible ? "default" : "secondary"}>
                {isAnyLocationVisible
                  ? `${config.items.length} item(ns) • ${locationSummary}`
                  : "Oculto"}
              </Badge>
              {hasChanges && (
                <Badge variant="outline" className="border-amber-500 text-amber-600">
                  Alterações não salvas
                </Badge>
              )}
            </div>
            <CardDescription>
              Escolha itens prontos com 1 clique (sem seguro obrigatório) ou crie seus próprios diferenciais para o bloco abaixo dos pacotes
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hasChanges && (
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-1.5" />
                )}
                Salvar
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? (
                <>
                  Recolher
                  <ChevronUp className="w-4 h-4 ml-1.5" />
                </>
              ) : (
                <>
                  Personalizar itens
                  <ChevronDown className="w-4 h-4 ml-1.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-6 pt-2 border-t">
          {loading ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Carregando configuração...
            </div>
          ) : (
            <>
              {/* Título do bloco e locais de exibição */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="pkg-highlights-title">Título do Bloco</Label>
                  <Input
                    id="pkg-highlights-title"
                    value={config.sectionTitle}
                    onChange={(e) =>
                      updateConfig((prev) => ({ ...prev, sectionTitle: e.target.value }))
                    }
                    placeholder="Ex: Todos os pacotes incluem"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
                    <div>
                      <Label htmlFor="pkg-highlights-home" className="text-sm font-medium">
                        Exibir na Home
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Seção de pacotes da página inicial (/)
                      </p>
                    </div>
                    <Switch
                      id="pkg-highlights-home"
                      checked={config.showOnHome}
                      onCheckedChange={(checked) =>
                        updateConfig((prev) => ({
                          ...prev,
                          showOnHome: checked,
                          visible: checked || prev.showOnPacotes,
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
                    <div>
                      <Label htmlFor="pkg-highlights-pacotes" className="text-sm font-medium">
                        Exibir na página /pacotes
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Abaixo da grade de pacotes em /pacotes
                      </p>
                    </div>
                    <Switch
                      id="pkg-highlights-pacotes"
                      checked={config.showOnPacotes}
                      onCheckedChange={(checked) =>
                        updateConfig((prev) => ({
                          ...prev,
                          showOnPacotes: checked,
                          visible: prev.showOnHome || checked,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Prévia ao vivo */}
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Prévia ao vivo no site ({locationSummary})
                </Label>
                <div
                  className={cn(
                    "bg-white dark:bg-card rounded-xl p-6 shadow-md border text-center transition-opacity",
                    !isAnyLocationVisible && "opacity-45"
                  )}
                >
                  <h3 className="text-xl font-bold text-gray-900 dark:text-foreground mb-5">
                    {config.sectionTitle || "Todos os pacotes incluem"}
                  </h3>
                  {config.items.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4">
                      Nenhum item selecionado — clique em um dos modelos prontos abaixo ou crie um novo.
                    </p>
                  ) : (
                    <div className={cn("grid gap-6", previewColsClass)}>
                      {config.items.map((item) => {
                        const IconComp = getHighlightIconComponent(item.icon);
                        const bgClass = getHighlightColorBgClass(item.color);
                        return (
                          <div key={item.id} className="text-center">
                            <div
                              className={cn(
                                bgClass,
                                "rounded-full p-3 w-14 h-14 mx-auto mb-2.5 flex items-center justify-center shadow-sm"
                              )}
                            >
                              <IconComp className="h-7 w-7 text-white" />
                            </div>
                            <p className="font-semibold text-sm text-gray-900 dark:text-foreground">
                              {item.title}
                            </p>
                            {item.description && (
                              <p className="text-xs text-gray-600 dark:text-muted-foreground mt-0.5">
                                {item.description}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Biblioteca de opções prontas (1 clique) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <Label className="text-sm font-semibold">
                      Opções prontas (clique para adicionar ou remover)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Recomendado exibir 3 ou 4 itens para manter o visual equilibrado na tela.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                  {PACKAGE_HIGHLIGHT_PRESETS.map((preset) => {
                    const active = isPresetActive(preset);
                    const IconComp = getHighlightIconComponent(preset.icon);
                    const bgClass = getHighlightColorBgClass(preset.color);

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleTogglePreset(preset)}
                        aria-pressed={active}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-all hover:shadow-sm",
                          active
                            ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                            : "border-border bg-background hover:bg-muted/40"
                        )}
                      >
                        <span
                          className={cn(
                            bgClass,
                            "h-8 w-8 rounded-full flex items-center justify-center shrink-0"
                          )}
                        >
                          <IconComp className="w-4 h-4 text-white" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {preset.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {preset.description}
                          </p>
                        </div>
                        {active && (
                          <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Itens ativos — editar texto, ícone, cor e ordem */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">
                  Itens selecionados ({config.items.length}) — edite texto, ícone, cor ou ordem
                </Label>

                {config.items.length === 0 ? (
                  <p className="text-sm text-muted-foreground rounded-lg border border-dashed p-4 text-center">
                    Nenhum item ativo no momento.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {config.items.map((item, idx) => {
                      const IconComp = getHighlightIconComponent(item.icon);
                      const bgClass = getHighlightColorBgClass(item.color);

                      return (
                        <div
                          key={item.id}
                          className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center rounded-xl border bg-muted/20 p-3"
                        >
                          <div className="lg:col-span-3 flex items-center gap-2">
                            <span
                              className={cn(
                                bgClass,
                                "h-9 w-9 rounded-full flex items-center justify-center shrink-0"
                              )}
                            >
                              <IconComp className="w-4 h-4 text-white" />
                            </span>
                            <Input
                              value={item.title}
                              onChange={(e) => handleEditItem(idx, { title: e.target.value })}
                              placeholder="Título"
                              className="h-9 text-sm bg-background"
                            />
                          </div>

                          <div className="lg:col-span-4">
                            <Input
                              value={item.description}
                              onChange={(e) =>
                                handleEditItem(idx, { description: e.target.value })
                              }
                              placeholder="Subtítulo curto"
                              className="h-9 text-sm bg-background"
                            />
                          </div>

                          <div className="lg:col-span-2">
                            <Select
                              value={item.icon}
                              onValueChange={(v) =>
                                handleEditItem(idx, { icon: v as PackageHighlightIconKey })
                              }
                            >
                              <SelectTrigger className="h-9 text-xs bg-background">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {PACKAGE_HIGHLIGHT_ICONS.map((opt) => (
                                  <SelectItem key={opt.key} value={opt.key}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="lg:col-span-2">
                            <Select
                              value={item.color}
                              onValueChange={(v) =>
                                handleEditItem(idx, { color: v as PackageHighlightColorKey })
                              }
                            >
                              <SelectTrigger className="h-9 text-xs bg-background">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {PACKAGE_HIGHLIGHT_COLORS.map((opt) => (
                                  <SelectItem key={opt.key} value={opt.key}>
                                    <span className="inline-flex items-center gap-2">
                                      <span
                                        className="h-3 w-3 rounded-full inline-block"
                                        style={{ backgroundColor: opt.swatchHex }}
                                      />
                                      {opt.label}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="lg:col-span-1 flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              disabled={idx === 0}
                              onClick={() => handleMoveItem(idx, -1)}
                              title="Mover para cima"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              disabled={idx === config.items.length - 1}
                              onClick={() => handleMoveItem(idx, 1)}
                              title="Mover para baixo"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleRemoveItem(idx)}
                              title="Remover item"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Criar novo item personalizado */}
              <div className="rounded-xl border border-dashed p-4 space-y-3 bg-muted/10">
                <Label className="text-sm font-semibold flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-primary" />
                  Criar item personalizado
                </Label>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <div className="md:col-span-3">
                    <Input
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="Ex: Transfer Incluso"
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <Input
                      value={customDescription}
                      onChange={(e) => setCustomDescription(e.target.value)}
                      placeholder="Ex: Busca na pousada ou aeroporto"
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Select
                      value={customIcon}
                      onValueChange={(v) => setCustomIcon(v as PackageHighlightIconKey)}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PACKAGE_HIGHLIGHT_ICONS.map((opt) => (
                          <SelectItem key={opt.key} value={opt.key}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="md:col-span-2">
                    <Select
                      value={customColor}
                      onValueChange={(v) => setCustomColor(v as PackageHighlightColorKey)}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PACKAGE_HIGHLIGHT_COLORS.map((opt) => (
                          <SelectItem key={opt.key} value={opt.key}>
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-3 w-3 rounded-full inline-block"
                                style={{ backgroundColor: opt.swatchHex }}
                              />
                              {opt.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="md:col-span-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={handleAddCustomItem}
                      className="w-full h-9"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Ações finais */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetDefault}
                  disabled={saving}
                  className="text-muted-foreground"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  Restaurar padrão
                </Button>

                <Button type="button" onClick={handleSave} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Salvar alterações no site
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      )}
    </Card>
  );
};
