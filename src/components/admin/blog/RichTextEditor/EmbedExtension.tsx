import React from 'react';
import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, MapPin, Youtube, Instagram, Music2, ExternalLink } from 'lucide-react';
import { detectAllowedEmbedType, type EmbedType } from '@/lib/embedUtils';

const EMBED_META: Record<
  EmbedType,
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeClass: string }
> = {
  youtube: {
    label: 'YouTube (16:9)',
    icon: Youtube,
    badgeClass: 'bg-red-600 text-white',
  },
  'youtube-shorts': {
    label: 'YouTube Shorts (9:16)',
    icon: Youtube,
    badgeClass: 'bg-red-600 text-white',
  },
  instagram: {
    label: 'Instagram',
    icon: Instagram,
    badgeClass: 'bg-gradient-to-r from-pink-600 to-purple-600 text-white',
  },
  tiktok: {
    label: 'TikTok',
    icon: Music2,
    badgeClass: 'bg-slate-900 text-white',
  },
  'google-maps': {
    label: 'Google Maps',
    icon: MapPin,
    badgeClass: 'bg-emerald-600 text-white',
  },
};

const EmbedNodeView = ({ node, deleteNode, selected }: NodeViewProps) => {
  const src = String(node.attrs.src || '');
  const embedType = (node.attrs.embedType as EmbedType) || 'youtube';
  const title = String(node.attrs.title || '');
  const originalUrl = String(node.attrs.originalUrl || '');
  const meta = EMBED_META[embedType] || EMBED_META.youtube;
  const Icon = meta.icon;

  return (
    <NodeViewWrapper
      className={`my-5 rounded-xl border bg-muted/30 overflow-hidden transition-all ${
        selected ? 'ring-2 ring-primary border-primary' : 'border-border'
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-muted/60 border-b">
        <div className="flex items-center gap-2 min-w-0">
          <Badge className={`${meta.badgeClass} border-0 gap-1 text-xs`}>
            <Icon className="w-3.5 h-3.5" />
            {meta.label}
          </Badge>
          {title && (
            <span className="text-xs font-medium text-muted-foreground truncate">{title}</span>
          )}
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {originalUrl && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              asChild
              title="Abrir link original"
            >
              <a href={originalUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:text-destructive"
            onClick={deleteNode}
            title="Remover mídia"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <div className="p-3 flex justify-center bg-slate-950/90">
        {embedType === 'youtube-shorts' && (
          <div className="w-full max-w-[260px] aspect-[9/16] rounded-lg overflow-hidden bg-black">
            <iframe
              src={src}
              title={title || 'YouTube Shorts'}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {embedType === 'youtube' && (
          <div className="w-full aspect-video rounded-lg overflow-hidden bg-black">
            <iframe
              src={src}
              title={title || 'YouTube'}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {embedType === 'instagram' && (
          <div className="w-full max-w-[380px] h-[480px] rounded-lg overflow-hidden bg-white">
            <iframe
              src={src}
              title={title || 'Instagram'}
              className="w-full h-full border-0"
              allowFullScreen
            />
          </div>
        )}

        {embedType === 'tiktok' && (
          <div className="w-full max-w-[325px] h-[520px] rounded-lg overflow-hidden bg-black">
            <iframe
              src={src}
              title={title || 'TikTok'}
              className="w-full h-full border-0"
              allow="encrypted-media"
              allowFullScreen
            />
          </div>
        )}

        {embedType === 'google-maps' && (
          <div className="w-full h-[320px] rounded-lg overflow-hidden bg-muted">
            <iframe
              src={src}
              title={title || 'Google Maps'}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
};

export const EmbedExtension = Node.create({
  name: 'embedMedia',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: '' },
      embedType: { default: 'youtube' },
      title: { default: '' },
      originalUrl: { default: '' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-embed-type]',
        getAttrs: (el) => {
          const element = el as HTMLElement;
          const iframe = element.querySelector('iframe');
          const src = iframe?.getAttribute('src') || element.getAttribute('data-embed-src') || '';
          const hint = element.getAttribute('data-embed-type');
          const detected = detectAllowedEmbedType(src, hint);
          if (!detected) return false;
          return {
            src,
            embedType: detected,
            title: iframe?.getAttribute('title') || element.getAttribute('data-embed-title') || '',
            originalUrl: element.getAttribute('data-embed-url') || '',
          };
        },
      },
      {
        tag: 'iframe[src]',
        getAttrs: (el) => {
          const iframe = el as HTMLElement;
          const src = iframe.getAttribute('src') || '';
          const parentStyle = (iframe.parentElement?.getAttribute('style') || '').toLowerCase();
          const isShortHint = /padding-bottom\s*:\s*1\d\d/.test(parentStyle)
            ? 'youtube-shorts'
            : null;
          const detected = detectAllowedEmbedType(src, isShortHint);
          if (!detected) return false;
          return {
            src,
            embedType: detected,
            title: iframe.getAttribute('title') || '',
            originalUrl: '',
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const { src, embedType, title, originalUrl } = HTMLAttributes;
    return [
      'div',
      mergeAttributes({
        'data-embed-type': embedType || 'youtube',
        'data-embed-url': originalUrl || '',
        'data-embed-title': title || '',
      }),
      [
        'iframe',
        {
          src,
          title: title || 'Mídia incorporada',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
          allowfullscreen: 'true',
          loading: 'lazy',
          frameborder: '0',
        },
      ],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(EmbedNodeView);
  },
});
