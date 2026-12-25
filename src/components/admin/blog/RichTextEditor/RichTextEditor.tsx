import React, { useState, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Youtube, Instagram, Music2, MapPin, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { TOOLBAR_BUTTONS, TOOLBAR_ACTIONS, HISTORY_BUTTONS } from './toolbarConfig';
import { EmbedExtension } from './EmbedExtension';
import {
  parseYouTubeEmbed,
  parseInstagramEmbed,
  parseTikTokEmbed,
  parseGoogleMapsEmbed,
  resolveShortUrl,
  type ParsedEmbed,
} from '@/lib/embedUtils';

type EmbedDialogKind = 'youtube' | 'instagram' | 'tiktok' | 'google-maps' | null;

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const DIALOG_COPY: Record<
  Exclude<EmbedDialogKind, null>,
  { title: string; description: string; placeholder: string; hint: string }
> = {
  youtube: {
    title: 'Inserir Vídeo do YouTube ou Shorts',
    description:
      'Cole o link de um vídeo normal do YouTube ou de um YouTube Shorts — o formato (16:9 ou 9:16 vertical) é detectado automaticamente.',
    placeholder: 'https://www.youtube.com/watch?v=... ou https://www.youtube.com/shorts/...',
    hint: 'Aceita youtube.com/watch?v=..., youtube.com/shorts/..., youtu.be/... e youtube.com/live/...',
  },
  instagram: {
    title: 'Inserir Vídeo / Reel ou Post do Instagram',
    description: 'Cole o link público de um Reel ou publicação do Instagram.',
    placeholder: 'https://www.instagram.com/reel/... ou https://www.instagram.com/p/...',
    hint: 'O perfil do Instagram precisa ser público para o embed carregar.',
  },
  tiktok: {
    title: 'Inserir Vídeo do TikTok',
    description: 'Cole o link do vídeo do TikTok (aceita link completo ou link curto do celular).',
    placeholder: 'https://www.tiktok.com/@usuario/video/... ou https://vm.tiktok.com/...',
    hint: 'Links curtos do celular (vm.tiktok.com / vt.tiktok.com) são convertidos automaticamente.',
  },
  'google-maps': {
    title: 'Inserir Localização do Google Maps',
    description:
      'Cole o link do Google Maps (inclusive link curto maps.app.goo.gl do celular), coordenadas ou nome do local.',
    placeholder: 'https://maps.app.goo.gl/... ou -18.2419, -45.2329 ou Cachoeira do Guará, Três Marias MG',
    hint: 'O mapa interativo aparece incorporado no post junto com um botão para abrir a rota no Google Maps.',
  },
};

const RichTextEditorComponent = ({ value, onChange, placeholder }: RichTextEditorProps) => {
  const [embedDialog, setEmbedDialog] = useState<EmbedDialogKind>(null);
  const [embedInput, setEmbedInput] = useState('');
  const [embedLabel, setEmbedLabel] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-primary underline',
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded-lg',
        },
      }),
      Placeholder.configure({
        placeholder: placeholder || 'Escreva o conteúdo do post...',
      }),
      EmbedExtension,
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[300px] p-4',
      },
    },
  });

  // Mantém conteúdo sincronizado se o valor inicial carregar assincronamente
  useEffect(() => {
    if (editor && value && editor.isEmpty && value.trim() !== '') {
      editor.commands.setContent(value, false);
    }
  }, [editor, value]);

  if (!editor) {
    return null;
  }

  const openEmbedDialog = (kind: Exclude<EmbedDialogKind, null>) => {
    setEmbedDialog(kind);
    setEmbedInput('');
    setEmbedLabel('');
  };

  const handleInsertEmbed = async () => {
    if (!embedDialog || !embedInput.trim()) {
      toast.error('Cole um link ou localização antes de inserir');
      return;
    }

    setIsResolving(true);
    try {
      const raw = embedInput.trim();
      const resolved =
        embedDialog === 'tiktok' || embedDialog === 'google-maps'
          ? await resolveShortUrl(raw)
          : raw;

      let parsed: ParsedEmbed | null = null;
      if (embedDialog === 'youtube') {
        parsed = parseYouTubeEmbed(resolved);
      } else if (embedDialog === 'instagram') {
        parsed = parseInstagramEmbed(resolved);
      } else if (embedDialog === 'tiktok') {
        parsed = parseTikTokEmbed(resolved);
      } else if (embedDialog === 'google-maps') {
        parsed = parseGoogleMapsEmbed(resolved, embedLabel);
      }

      if (!parsed) {
        toast.error(
          embedDialog === 'tiktok'
            ? 'Link do TikTok inválido. Use o link completo do vídeo (tiktok.com/@usuario/video/...).'
            : embedDialog === 'instagram'
              ? 'Link do Instagram inválido. Use um link de Reel (/reel/...) ou Post (/p/...).'
              : embedDialog === 'google-maps'
                ? 'Não foi possível identificar a localização. Cole um link do Google Maps, coordenadas ou nome do local.'
                : 'Link do YouTube inválido. Cole um link normal (watch?v=...) ou Shorts (/shorts/...).'
        );
        return;
      }

      editor
        .chain()
        .focus()
        .insertContent([
          {
            type: 'embedMedia',
            attrs: {
              src: parsed.src,
              embedType: parsed.type,
              title: embedLabel.trim() || parsed.title,
              originalUrl: parsed.originalUrl || raw,
            },
          },
          { type: 'paragraph' },
        ])
        .run();

      toast.success('Mídia incorporada ao conteúdo!');
      setEmbedDialog(null);
      setEmbedInput('');
      setEmbedLabel('');
    } finally {
      setIsResolving(false);
    }
  };

  const dialogMeta = embedDialog ? DIALOG_COPY[embedDialog] : null;

  return (
    <>
      <div className="border rounded-lg overflow-hidden">
        <div className="bg-muted border-b p-2 flex flex-wrap items-center gap-1">
          {TOOLBAR_BUTTONS.map((button) => {
            const Icon = button.icon;
            return (
              <Button
                key={button.title}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => button.action(editor)}
                className={cn(button.isActive?.(editor) && 'bg-accent')}
                title={button.title}
              >
                <Icon className="h-4 w-4" />
              </Button>
            );
          })}

          {TOOLBAR_ACTIONS.map((button) => {
            const Icon = button.icon;
            return (
              <Button
                key={button.title}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => button.action(editor)}
                className={cn(button.isActive?.(editor) && 'bg-accent')}
                title={button.title}
              >
                <Icon className="h-4 w-4" />
              </Button>
            );
          })}

          <Separator orientation="vertical" className="h-6 mx-1" />

          {/* Botões de Incorporação: YouTube/Shorts, Instagram, TikTok e Google Maps */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openEmbedDialog('youtube')}
            title="Inserir vídeo do YouTube ou Shorts"
            className="gap-1 text-xs font-medium hover:text-red-600"
          >
            <Youtube className="h-4 w-4 text-red-600" />
            <span className="hidden md:inline">YouTube</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openEmbedDialog('instagram')}
            title="Inserir Reel ou Post do Instagram"
            className="gap-1 text-xs font-medium hover:text-pink-600"
          >
            <Instagram className="h-4 w-4 text-pink-600" />
            <span className="hidden md:inline">Instagram</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openEmbedDialog('tiktok')}
            title="Inserir vídeo do TikTok"
            className="gap-1 text-xs font-medium"
          >
            <Music2 className="h-4 w-4" />
            <span className="hidden md:inline">TikTok</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openEmbedDialog('google-maps')}
            title="Inserir localização do Google Maps"
            className="gap-1 text-xs font-medium hover:text-emerald-600"
          >
            <MapPin className="h-4 w-4 text-emerald-600" />
            <span className="hidden md:inline">Maps</span>
          </Button>

          <div className="flex-1" />

          {HISTORY_BUTTONS.map((button) => {
            const Icon = button.icon;
            return (
              <Button
                key={button.title}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => button.action(editor)}
                disabled={button.disabled?.(editor)}
                title={button.title}
              >
                <Icon className="h-4 w-4" />
              </Button>
            );
          })}
        </div>
        <EditorContent editor={editor} className="bg-background" />
      </div>

      {/* Modal para inserir YouTube / Shorts / Instagram / TikTok / Google Maps */}
      <Dialog
        open={!!embedDialog}
        onOpenChange={(open) => !open && !isResolving && setEmbedDialog(null)}
      >
        <DialogContent className="sm:max-w-lg">
          {dialogMeta && (
            <>
              <DialogHeader>
                <DialogTitle>{dialogMeta.title}</DialogTitle>
                <DialogDescription>{dialogMeta.description}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <Label htmlFor="embed-url">
                    {embedDialog === 'google-maps'
                      ? 'Link do Google Maps, coordenadas ou nome do local'
                      : 'Link do vídeo ou publicação'}
                  </Label>
                  <Input
                    id="embed-url"
                    value={embedInput}
                    onChange={(e) => setEmbedInput(e.target.value)}
                    placeholder={dialogMeta.placeholder}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleInsertEmbed();
                      }
                    }}
                    autoFocus
                  />
                  <p className="text-xs text-muted-foreground">{dialogMeta.hint}</p>
                </div>

                {embedDialog === 'google-maps' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="embed-label">Nome do local (opcional)</Label>
                    <Input
                      id="embed-label"
                      value={embedLabel}
                      onChange={(e) => setEmbedLabel(e.target.value)}
                      placeholder="Ex: Cachoeira do Guará — Três Marias/MG"
                    />
                  </div>
                )}
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isResolving}
                  onClick={() => setEmbedDialog(null)}
                >
                  Cancelar
                </Button>
                <Button type="button" disabled={isResolving} onClick={handleInsertEmbed}>
                  {isResolving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processando link...
                    </>
                  ) : (
                    'Inserir no texto'
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export const RichTextEditor = React.memo(RichTextEditorComponent);
