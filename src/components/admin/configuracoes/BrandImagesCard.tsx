import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { compressImage } from '@/utils/imageCompression';
import { Loader2, Upload, Image, Trash2 } from 'lucide-react';

const SETTINGS_ID = '00000000-0000-0000-0000-000000000001';

interface BrandImagesCardProps {
  faviconUrl: string;
  ogImageUrl: string;
  pwaIconUrl: string;
  logoUrl: string;
  bannerBlogUrl: string;
  bannerRanchosUrl: string;
  bannerPacotesUrl: string;
  onUpdate: () => void;
}

interface ImageUploaderProps {
  label: string;
  description: string;
  currentUrl: string;
  bucket: string;
  path: string;
  field: string;
  maxWidth: number;
  maxHeight: number;
  onUpdate: () => void;
  previewSize?: string;
}

const getMimeType = (file: File, ext: string): string => {
  if (file.type) return file.type;
  switch (ext.toLowerCase()) {
    case 'ico':
      return 'image/x-icon';
    case 'svg':
      return 'image/svg+xml';
    case 'webp':
      return 'image/webp';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    default:
      return 'image/png';
  }
};

const saveBrandFieldDirect = async (field: string, value: string | null) => {
  const { error } = await supabase
    .from('site_settings')
    .upsert({ id: SETTINGS_ID, [field]: value } as any, { onConflict: 'id' });

  if (!error) return;

  const msg = `${error.code || ''} ${error.message || ''}`;
  if (msg.includes('PGRST204') || msg.includes('schema cache')) {
    const { data: updated, error: updErr } = await supabase
      .from('configuracoes')
      .update({ valor: value, tipo: 'brand_image' })
      .eq('chave', field)
      .select('id');

    if (updErr) throw updErr;
    if (updated && updated.length > 0) return;

    const { error: insErr } = await supabase
      .from('configuracoes')
      .insert({ chave: field, valor: value, tipo: 'brand_image' });

    if (insErr) throw insErr;
    return;
  }

  throw error;
};

const ImageUploader = ({ label, description, currentUrl, bucket, path, field, maxWidth, maxHeight, onUpdate, previewSize = 'w-16 h-16' }: ImageUploaderProps) => {
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = (file.name.split('.').pop() || 'png').toLowerCase();
    const isValidImage = file.type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'svg', 'ico'].includes(ext);
    if (!isValidImage) {
      toast.error('Selecione uma imagem válida');
      return;
    }

    setUploading(true);
    setPreviewError(false);
    try {
      const compressed = await compressImage(file, { maxWidth, maxHeight, quality: 0.9 });
      const contentType = getMimeType(compressed, ext);

      // 1. Tenta upload via endpoint autenticado (garante bucket público e evita erros de RLS no Storage)
      const { data: sessionRes } = await supabase.auth.getSession();
      const accessToken = sessionRes?.session?.access_token;

      let uploadedViaApi = false;
      if (accessToken) {
        try {
          const formData = new FormData();
          formData.append('action', 'upload');
          formData.append('file', compressed);
          formData.append('bucket', bucket);
          formData.append('path', path);
          formData.append('field', field);
          formData.append('ext', ext);
          formData.append('contentType', contentType);
          if (currentUrl) formData.append('oldUrl', currentUrl);

          const apiRes = await fetch('/api/upload-brand-image', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            body: formData,
          });

          const resContentType = apiRes.headers.get('content-type') || '';
          if (resContentType.includes('application/json')) {
            const apiBody = await apiRes.json();
            if (!apiRes.ok) {
              throw new Error(apiBody?.error || `Falha no servidor (${apiRes.status})`);
            }
            uploadedViaApi = true;
          }
        } catch (apiErr) {
          // Se o endpoint existe e retornou erro real do Supabase/DB, propaga para exibir ao usuário
          if (apiErr instanceof Error && !apiErr.message.includes('Failed to fetch')) {
            throw apiErr;
          }
        }
      }

      // 2. Fallback direto no Supabase (ambiente local sem /api)
      if (!uploadedViaApi) {
        const fileName = `${path}-${Date.now()}.${ext}`;

        if (currentUrl) {
          try {
            const urlWithoutParams = currentUrl.split('?')[0];
            const oldFileName = urlWithoutParams.substring(urlWithoutParams.lastIndexOf('/') + 1);
            if (oldFileName && !oldFileName.includes('placeholder')) {
              await supabase.storage.from(bucket).remove([oldFileName]);
            }
          } catch (err) {
            console.warn('Erro ao remover arquivo antigo do storage:', err);
          }
        }

        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(fileName, compressed, { cacheControl: '3600', contentType, upsert: true });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(fileName);
        const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;

        await saveBrandFieldDirect(field, publicUrl);
      }

      toast.success(`${label} atualizado com sucesso!`);
      onUpdate();
    } catch (error: any) {
      console.error(`Erro ao fazer upload de ${label}:`, error);
      const detail = error?.message ? `: ${error.message}` : '';
      toast.error(`Erro ao fazer upload de ${label}${detail}`);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    try {
      const { data: sessionRes } = await supabase.auth.getSession();
      const accessToken = sessionRes?.session?.access_token;

      let removedViaApi = false;
      if (accessToken) {
        try {
          const formData = new FormData();
          formData.append('action', 'remove');
          formData.append('bucket', bucket);
          formData.append('field', field);
          if (currentUrl) formData.append('oldUrl', currentUrl);

          const apiRes = await fetch('/api/upload-brand-image', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            body: formData,
          });

          const resContentType = apiRes.headers.get('content-type') || '';
          if (resContentType.includes('application/json')) {
            const apiBody = await apiRes.json();
            if (!apiRes.ok) {
              throw new Error(apiBody?.error || `Falha no servidor (${apiRes.status})`);
            }
            removedViaApi = true;
          }
        } catch (apiErr) {
          if (apiErr instanceof Error && !apiErr.message.includes('Failed to fetch')) {
            throw apiErr;
          }
        }
      }

      if (!removedViaApi) {
        if (currentUrl) {
          try {
            const urlWithoutParams = currentUrl.split('?')[0];
            const oldFileName = urlWithoutParams.substring(urlWithoutParams.lastIndexOf('/') + 1);
            if (oldFileName && !oldFileName.includes('placeholder')) {
              await supabase.storage.from(bucket).remove([oldFileName]);
            }
          } catch (err) {
            console.warn('Erro ao remover arquivo do storage durante exclusão:', err);
          }
        }

        await saveBrandFieldDirect(field, null);
      }

      toast.success(`${label} removido`);
      onUpdate();
    } catch (error: any) {
      const detail = error?.message ? `: ${error.message}` : '';
      toast.error(`Erro ao remover ${label}${detail}`);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-3 p-4 rounded-lg border border-border bg-muted/30">
      <div>
        <Label className="font-medium">{label}</Label>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>

      {currentUrl && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <img
              key={currentUrl}
              src={currentUrl}
              alt={`Preview ${label}`}
              onLoad={() => setPreviewError(false)}
              onError={() => setPreviewError(true)}
              className={`${previewSize} rounded border object-contain bg-background`}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              disabled={removing}
              className="text-destructive hover:text-destructive"
            >
              {removing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </Button>
          </div>
          {previewError && (
            <p className="text-xs text-destructive">
              A imagem foi salva, mas o navegador não conseguiu carregá-la. Verifique se o bucket &quot;{bucket}&quot; está marcado como público no Supabase Storage.
            </p>
          )}
        </div>
      )}

      <div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
          onChange={handleUpload}
          className="hidden"
          id={`upload-${field}`}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Enviando...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 mr-2" />
              {currentUrl ? 'Trocar imagem' : 'Enviar imagem'}
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export const BrandImagesCard = ({
  faviconUrl,
  ogImageUrl,
  pwaIconUrl,
  logoUrl,
  bannerBlogUrl,
  bannerRanchosUrl,
  bannerPacotesUrl,
  onUpdate
}: BrandImagesCardProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Image className="w-5 h-5" />
          Imagens e Banners do Site
        </CardTitle>
        <CardDescription>
          Logo do header, favicon, imagem de compartilhamento (OG Image), ícones PWA e banners das páginas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ImageUploader
          label="Logo do Header"
          description="Logo exibida no cabeçalho do site (PNG com fundo transparente, recomendado: 512x512px)"
          currentUrl={logoUrl}
          bucket="configuracoes"
          path="logo-header"
          field="logo_url"
          maxWidth={512}
          maxHeight={512}
          onUpdate={onUpdate}
          previewSize="w-16 h-16"
        />
        <ImageUploader
          label="Favicon"
          description="Ícone que aparece na aba do navegador (recomendado: 64x64px, PNG)"
          currentUrl={faviconUrl}
          bucket="configuracoes"
          path="favicon"
          field="favicon_url"
          maxWidth={128}
          maxHeight={128}
          onUpdate={onUpdate}
          previewSize="w-8 h-8"
        />

        <ImageUploader
          label="OG Image (Compartilhamento)"
          description="Imagem exibida ao compartilhar o site em redes sociais (recomendado: 1200x630px)"
          currentUrl={ogImageUrl}
          bucket="configuracoes"
          path="og-image"
          field="og_image_url"
          maxWidth={1200}
          maxHeight={630}
          onUpdate={onUpdate}
          previewSize="w-32 h-16"
        />

        <ImageUploader
          label="Ícone PWA"
          description="Ícone do app no celular (recomendado: 512x512px, PNG quadrado)"
          currentUrl={pwaIconUrl}
          bucket="configuracoes"
          path="pwa-icon"
          field="pwa_icon_url"
          maxWidth={512}
          maxHeight={512}
          onUpdate={onUpdate}
          previewSize="w-12 h-12"
        />

        <ImageUploader
          label="Foto de Capa - Página de Blog"
          description="Foto paisagem limpa (sem texto na imagem, 1920x600px) exibida em tela cheia com degradê no topo de /blog. Se ficar vazio, usa a foto padrão do pôr do sol no rio."
          currentUrl={bannerBlogUrl}
          bucket="configuracoes"
          path="banner-blog"
          field="banner_blog_url"
          maxWidth={1920}
          maxHeight={600}
          onUpdate={onUpdate}
          previewSize="w-32 h-12"
        />

        <ImageUploader
          label="Foto de Capa - Página de Ranchos"
          description="Foto paisagem limpa (sem texto na imagem, 1920x600px) exibida em tela cheia com degradê no topo de /ranchos. Se ficar vazio, usa a foto padrão do pôr do sol no rio."
          currentUrl={bannerRanchosUrl}
          bucket="configuracoes"
          path="banner-ranchos"
          field="banner_ranchos_url"
          maxWidth={1920}
          maxHeight={600}
          onUpdate={onUpdate}
          previewSize="w-32 h-12"
        />

        <ImageUploader
          label="Foto de Capa - Página de Pacotes"
          description="Foto paisagem limpa (sem texto na imagem, 1920x600px) exibida em tela cheia com degradê no topo de /pacotes. Se ficar vazio, usa a foto padrão do pôr do sol no rio."
          currentUrl={bannerPacotesUrl}
          bucket="configuracoes"
          path="banner-pacotes"
          field="banner_pacotes_url"
          maxWidth={1920}
          maxHeight={600}
          onUpdate={onUpdate}
          previewSize="w-32 h-12"
        />
      </CardContent>
    </Card>
  );
};
