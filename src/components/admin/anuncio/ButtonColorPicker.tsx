import { useId } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Check, ExternalLink, Palette, RotateCcw } from 'lucide-react';
import {
  AD_CTA_COLOR_PRESETS,
  getAdCtaButtonStyle,
  normalizeHexColor,
} from '@/lib/adButtonColors';
import { cn } from '@/lib/utils';

interface ButtonColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  buttonText?: string;
}

export function ButtonColorPicker({
  value,
  onChange,
  buttonText = 'Saiba Mais',
}: ButtonColorPickerProps) {
  const colorInputId = useId();
  const hexInputId = useId();
  const normalizedValue = normalizeHexColor(value);
  const previewStyle = getAdCtaButtonStyle(normalizedValue);
  const displayButtonText = buttonText.trim() || 'Saiba Mais';

  const activePreset = AD_CTA_COLOR_PRESETS.find(
    (preset) => preset.hex.toUpperCase() === normalizedValue
  );

  return (
    <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <Label htmlFor={hexInputId} className="text-sm font-semibold flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            Cor do Botão (CTA)
          </Label>
          <p className="text-xs text-muted-foreground">
            Escolha uma cor de alta conversão ou personalize com qualquer cor HEX — o contraste do texto é ajustado automaticamente.
          </p>
        </div>

        {normalizedValue && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange('')}
            className="h-8 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Usar padrão do tema
          </Button>
        )}
      </div>

      {/* Paleta de cores de alta conversão */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {AD_CTA_COLOR_PRESETS.map((preset) => {
          const isSelected = normalizedValue === preset.hex.toUpperCase();
          return (
            <button
              key={preset.hex}
              type="button"
              onClick={() => onChange(preset.hex)}
              title={`${preset.name} (${preset.hex}) — ${preset.description}`}
              aria-pressed={isSelected}
              className={cn(
                'flex flex-col items-start gap-1.5 rounded-lg border p-2 text-left transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isSelected
                  ? 'border-primary bg-background ring-2 ring-primary/20 shadow-sm'
                  : 'border-border/70 bg-background/70 hover:bg-background'
              )}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span
                  className="h-6 w-6 rounded-md border border-black/15 flex items-center justify-center shadow-inner shrink-0"
                  style={{ backgroundColor: preset.hex }}
                >
                  {isSelected && (
                    <Check
                      className="w-3.5 h-3.5"
                      style={{
                        color: preset.hex === '#F59E0B' ? '#111827' : '#FFFFFF',
                      }}
                    />
                  )}
                </span>
                <span className="text-[10px] font-medium text-muted-foreground truncate">
                  {preset.badge}
                </span>
              </div>
              <span className="text-xs font-medium text-foreground leading-tight line-clamp-1">
                {preset.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Seletor livre + Preview em tempo real */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div className="space-y-2">
          <Label htmlFor={hexInputId} className="text-xs text-muted-foreground">
            Cor personalizada (HEX)
          </Label>
          <div className="flex items-center gap-2">
            <label
              htmlFor={colorInputId}
              className="relative flex h-10 w-12 cursor-pointer items-center justify-center rounded-md border border-input bg-background overflow-hidden shrink-0"
              title="Abrir seletor visual de cor"
            >
              <input
                id={colorInputId}
                type="color"
                value={normalizedValue || '#16A34A'}
                onChange={(e) => onChange(e.target.value.toUpperCase())}
                className="h-12 w-14 cursor-pointer border-0 bg-transparent p-0"
                aria-label="Selecionar cor personalizada do botão"
              />
            </label>
            <Input
              id={hexInputId}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Padrão do tema (ou ex: #16A34A)"
              maxLength={7}
              className="font-mono text-sm uppercase"
            />
          </div>
          {activePreset ? (
            <p className="text-xs text-muted-foreground">
              <strong>{activePreset.name}:</strong> {activePreset.description}
            </p>
          ) : value.trim() && !normalizedValue ? (
            <p className="text-xs text-destructive">
              Informe um código HEX válido no formato #RRGGBB (ex: #16A34A).
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {normalizedValue
                ? `Cor personalizada ativa: ${normalizedValue}`
                : 'Deixe vazio para usar a cor padrão do layout do anúncio.'}
            </p>
          )}
        </div>

        {/* Preview ao vivo do CTA */}
        <div className="space-y-2">
          <span className="text-xs text-muted-foreground block">
            Prévia do botão no anúncio
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border bg-card p-3 flex flex-col items-center justify-center gap-1.5">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Card Claro
              </span>
              <span
                style={previewStyle}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-xs font-bold shadow-md transition-all max-w-full truncate',
                  normalizedValue
                    ? 'ad-cta-custom'
                    : 'bg-primary text-primary-foreground'
                )}
              >
                <span className="truncate">{displayButtonText}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </span>
            </div>

            <div className="rounded-lg border bg-slate-900 p-3 flex flex-col items-center justify-center gap-1.5">
              <span className="text-[10px] uppercase tracking-wide text-slate-400">
                Banner Escuro
              </span>
              <span
                style={previewStyle}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-xs font-bold shadow-md transition-all max-w-full truncate',
                  normalizedValue
                    ? 'ad-cta-custom'
                    : 'bg-primary text-primary-foreground'
                )}
              >
                <span className="truncate">{displayButtonText}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
