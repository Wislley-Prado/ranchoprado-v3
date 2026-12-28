import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { ImageUploader, ImageFile } from './ImageUploader';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, X, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CoordenadasHelper } from '@/components/admin/shared/CoordenadasHelper';

const COMODIDADES_PADRAO = [
  'WiFi',
  'Ar Condicionado',
  'Cozinha Completa',
  'Churrasqueira',
  'Barco',
  'Equipamentos de Pesca',
  'Piscina',
  'Área de Lazer',
  'Isca Viva',
  'Guia de Pesca',
];

const ranchoSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
  slug: z.string().min(3, 'Slug deve ter no mínimo 3 caracteres'),
  descricao: z.string().optional(),
  localizacao: z.string().min(3, 'Localização é obrigatória'),
  capacidade: z.number().min(1, 'Capacidade mínima é 1'),
  quartos: z.number().min(0, 'Número de quartos inválido'),
  banheiros: z.number().min(0, 'Número de banheiros inválido'),
  area: z.number().optional(),
  preco: z.number().min(0.01, 'Preço deve ser maior que zero'),
  rating: z.number().min(0).max(5),
  disponivel: z.boolean(),
  destaque: z.boolean(),
  comodidades: z.array(z.string()),
  comodidadeCustom: z.string().optional(),
  telefone_whatsapp: z.string().regex(/^\d+$/, 'Apenas números').min(10, 'Mínimo 10 dígitos').optional().or(z.literal('')),
  mensagem_whatsapp: z.string().optional(),
  video_youtube: z
    .string()
    .optional()
    .or(z.literal(''))
    .refine(
      (val) => {
        if (!val || val === '') return true;
        // Validate YouTube URLs (Shorts, regular videos, youtu.be)
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/(shorts\/|watch\?v=)|youtu\.be\/)[a-zA-Z0-9_-]{11}.*$/;
        return youtubeRegex.test(val);
      },
      {
        message: 'URL inválida. Use um link válido do YouTube (Shorts, vídeo normal ou youtu.be)',
      }
    ),
  google_calendar_url: z.string().url('URL inválida do Google Calendar').optional().or(z.literal('')),
  tracking_code: z.string().optional(),
  latitude: z.string().optional().or(z.literal('')),
  longitude: z.string().optional().or(z.literal('')),
  endereco_completo: z.string().optional(),
});

type RanchoFormData = z.infer<typeof ranchoSchema>;

interface RanchoFormProps {
  rancho?: any;
  onSuccess: () => void;
}

// Componente otimizado para campo de localização com tags
const LocationFieldWithTags = memo(({ control }: { control: any }) => {
  const localizacao = useWatch({ control, name: 'localizacao' }) || '';
  const destaque = useWatch({ control, name: 'destaque' });
  
  const tags = useMemo(() => {
    const loc = localizacao.toLowerCase();
    return {
      isRepresa: loc.includes('represa'),
      isRio: loc.includes('rio'),
      isDestaque: destaque,
    };
  }, [localizacao, destaque]);

  return (
    <FormField
      control={control}
      name="localizacao"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Localização *</FormLabel>
          <FormControl>
            <Input {...field} placeholder="Ex: Rio São Francisco, Prado, MG" />
          </FormControl>
          <FormDescription>
            Use "Rio" ou "Represa" para exibir tags automáticas
          </FormDescription>
          {(tags.isRio || tags.isRepresa || tags.isDestaque) && (
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="text-xs text-muted-foreground">Tags:</span>
              {tags.isDestaque && (
                <Badge className="bg-amber-500 text-white text-xs">Destaque</Badge>
              )}
              {tags.isRepresa && (
                <Badge className="bg-blue-500 text-white text-xs">Represa</Badge>
              )}
              {tags.isRio && (
                <Badge className="bg-green-500 text-white text-xs">Rio</Badge>
              )}
            </div>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
});
LocationFieldWithTags.displayName = 'LocationFieldWithTags';

// Componente otimizado para comodidades personalizadas
const ComodidadesPersonalizadasSection = memo(({ form }: { form: any }) => {
  const comodidades = useWatch({ control: form.control, name: 'comodidades' }) || [];
  
  const personalizadas = useMemo(() => 
    comodidades.filter((c: string) => !COMODIDADES_PADRAO.includes(c)),
    [comodidades]
  );

  if (personalizadas.length === 0) return null;

  return (
    <div className="space-y-2">
      <Label>Comodidades Personalizadas</Label>
      <div className="flex flex-wrap gap-2">
        {personalizadas.map((comodidade: string) => (
          <Badge key={comodidade} variant="secondary" className="flex items-center gap-1 pr-1">
            {comodidade}
            <button
              type="button"
              onClick={() => {
                const current = form.getValues('comodidades') || [];
                form.setValue('comodidades', current.filter((c: string) => c !== comodidade));
              }}
              className="ml-1 rounded-full p-0.5 hover:bg-destructive/20 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
      </div>
    </div>
  );
});
ComodidadesPersonalizadasSection.displayName = 'ComodidadesPersonalizadasSection';

export const RanchoForm = ({ rancho, onSuccess }: RanchoFormProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [images, setImages] = useState<ImageFile[]>(
    rancho?.rancho_imagens?.map((img: any, index: number) => ({
      id: img.id,
      url: img.url,
      principal: img.principal,
      alt_text: img.alt_text || '',
      ordem: img.ordem || index,
    })) || []
  );

  const form = useForm<RanchoFormData>({
    resolver: zodResolver(ranchoSchema),
    defaultValues: {
      nome: rancho?.nome || '',
      slug: rancho?.slug || '',
      descricao: rancho?.descricao || '',
      localizacao: rancho?.localizacao || '',
      capacidade: rancho?.capacidade || 2,
      quartos: rancho?.quartos || 0,
      banheiros: rancho?.banheiros || 0,
      area: rancho?.area || undefined,
      preco: rancho?.preco ? Number(rancho.preco) : 0,
      rating: rancho?.rating ? Number(rancho.rating) : 5.0,
      disponivel: rancho?.disponivel ?? true,
      destaque: rancho?.destaque ?? false,
      comodidades: rancho?.comodidades || [],
      comodidadeCustom: '',
      telefone_whatsapp: rancho?.telefone_whatsapp || '',
      mensagem_whatsapp: rancho?.mensagem_whatsapp || '',
      video_youtube: rancho?.video_youtube || '',
      google_calendar_url: rancho?.google_calendar_url || '',
      tracking_code: rancho?.tracking_code || '',
      latitude: rancho?.latitude?.toString() || '',
      longitude: rancho?.longitude?.toString() || '',
      endereco_completo: rancho?.endereco_completo || '',
    },
  });

  // Mantém switches de status/destaque sincronizados com os botões rápidos do cabeçalho
  useEffect(() => {
    if (rancho) {
      form.setValue('disponivel', Boolean(rancho.disponivel));
      form.setValue('destaque', Boolean(rancho.destaque));
    }
  }, [rancho?.disponivel, rancho?.destaque, form]);

  const generateSlug = (nome: string) => {
    return nome
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const onSubmit = async (data: RanchoFormData) => {
    if (images.length === 0) {
      toast.error('Adicione pelo menos uma imagem');
      return;
    }

    setIsSubmitting(true);

    try {
      // Adicionar comodidade customizada se existir (e não estiver duplicada)
      const comodidadesFinal = [...data.comodidades];
      if (data.comodidadeCustom?.trim() && !comodidadesFinal.includes(data.comodidadeCustom.trim())) {
        comodidadesFinal.push(data.comodidadeCustom.trim());
      }

      const ranchoData = {
        nome: data.nome,
        slug: data.slug,
        descricao: data.descricao || null,
        localizacao: data.localizacao,
        capacidade: data.capacidade,
        quartos: data.quartos,
        banheiros: data.banheiros,
        area: data.area || null,
        preco: data.preco,
        rating: data.rating,
        disponivel: data.disponivel,
        destaque: data.destaque,
        comodidades: comodidadesFinal,
        telefone_whatsapp: data.telefone_whatsapp || null,
        mensagem_whatsapp: data.mensagem_whatsapp || null,
        video_youtube: data.video_youtube || null,
        google_calendar_url: data.google_calendar_url || null,
        tracking_code: data.tracking_code || null,
        latitude: data.latitude && data.latitude.trim() !== '' ? parseFloat(data.latitude) : null,
        longitude: data.longitude && data.longitude.trim() !== '' ? parseFloat(data.longitude) : null,
        endereco_completo: data.endereco_completo || null,
      };

      let ranchoId = rancho?.id;

      if (rancho) {
        // Update
        const { error } = await supabase
          .from('ranchos')
          .update(ranchoData)
          .eq('id', rancho.id);

        if (error) throw error;
      } else {
        // Create
        const { data: newRancho, error } = await supabase
          .from('ranchos')
          .insert(ranchoData)
          .select()
          .single();

        if (error) throw error;
        ranchoId = newRancho.id;
      }

      // Handle images
      const imagesToUpload = images.filter((img) => img.file);
      const existingImages = images.filter((img) => !img.file);

      // Upload new images
      for (const image of imagesToUpload) {
        const fileExt = image.file!.name.split('.').pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;
        const filePath = `${ranchoId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('ranchos')
          .upload(filePath, image.file!);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('ranchos')
          .getPublicUrl(filePath);

        const { error: insertError } = await supabase
          .from('rancho_imagens')
          .insert({
            rancho_id: ranchoId,
            url: publicUrl,
            principal: image.principal,
            alt_text: image.alt_text || null,
            ordem: image.ordem,
          });

        if (insertError) throw insertError;
      }

      // Update existing images
      for (const image of existingImages) {
        const { error: updateError } = await supabase
          .from('rancho_imagens')
          .update({
            principal: image.principal,
            alt_text: image.alt_text || null,
            ordem: image.ordem,
          })
          .eq('id', image.id);

        if (updateError) throw updateError;
      }

      // Delete removed images
      if (rancho) {
        const existingImageIds = existingImages.map((img) => img.id);
        const originalImageIds = rancho.rancho_imagens?.map((img: any) => img.id) || [];
        const deletedImageIds = originalImageIds.filter(
          (id: string) => !existingImageIds.includes(id)
        );

        if (deletedImageIds.length > 0) {
          const imagesToDelete = rancho.rancho_imagens.filter((img: any) =>
            deletedImageIds.includes(img.id)
          );

          for (const img of imagesToDelete) {
            const urlParts = img.url.split('/');
            const path = `${urlParts[urlParts.length - 2]}/${urlParts[urlParts.length - 1]}`;
            await supabase.storage.from('ranchos').remove([path]);
          }

          await supabase
            .from('rancho_imagens')
            .delete()
            .in('id', deletedImageIds);
        }
      }

      onSuccess();
    } catch (error) {
      console.error('Error saving rancho:', error);
      toast.error('Erro ao salvar rancho');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="basico" className="w-full">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-5 h-auto gap-1">
            <TabsTrigger value="basico" className="text-xs sm:text-sm">Básico</TabsTrigger>
            <TabsTrigger value="estrutura" className="text-xs sm:text-sm">Estrutura</TabsTrigger>
            <TabsTrigger value="comodidades" className="text-xs sm:text-sm">Comodidades</TabsTrigger>
            <TabsTrigger value="midia" className="text-xs sm:text-sm">Mídia</TabsTrigger>
            <TabsTrigger value="imagens" className="text-xs sm:text-sm">Imagens</TabsTrigger>
          </TabsList>

          <TabsContent value="basico" className="space-y-4 mt-6">
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome *</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        if (!rancho) {
                          form.setValue('slug', generateSlug(e.target.value));
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug *</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormDescription>URL amigável (gerado automaticamente)</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <LocationFieldWithTags control={form.control} />
          </TabsContent>

          <TabsContent value="estrutura" className="space-y-4 mt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="capacidade"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capacidade (pessoas) *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="quartos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quartos *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="banheiros"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Banheiros *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="area"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Área (m²)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        value={field.value || ''}
                        onChange={(e) =>
                          field.onChange(e.target.value ? Number(e.target.value) : undefined)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="preco"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preço por Diária (R$) *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="rating"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rating (0-5)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              <FormField
                control={form.control}
                name="disponivel"
                render={({ field }) => (
                  <FormItem className="flex items-start justify-between gap-4 rounded-xl border p-4 bg-muted/20 space-y-0">
                    <div className="space-y-1">
                      <FormLabel className="text-sm font-semibold">
                        {field.value ? 'Ativo no site' : 'Pausado (oculto no site)'}
                      </FormLabel>
                      <FormDescription className="text-xs">
                        Desative para pausar temporariamente sem perder fotos nem configurações.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="destaque"
                render={({ field }) => (
                  <FormItem className="flex items-start justify-between gap-4 rounded-xl border border-amber-400/40 p-4 bg-amber-50/40 dark:bg-amber-950/10 space-y-0">
                    <div className="space-y-1">
                      <FormLabel className="text-sm font-semibold">
                        Destacar Rancho
                      </FormLabel>
                      <FormDescription className="text-xs">
                        Exibe o selo Destaque no card e posiciona este rancho no topo da listagem.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </TabsContent>

          <TabsContent value="comodidades" className="space-y-4 mt-6">
            <FormField
              control={form.control}
              name="comodidades"
              render={() => (
                <FormItem>
                  <FormLabel>Comodidades Disponíveis</FormLabel>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                    {COMODIDADES_PADRAO.map((comodidade) => (
                      <FormField
                        key={comodidade}
                        control={form.control}
                        name="comodidades"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(comodidade)}
                                onCheckedChange={(checked) => {
                                  const current = field.value || [];
                                  field.onChange(
                                    checked
                                      ? [...current, comodidade]
                                      : current.filter((val) => val !== comodidade)
                                  );
                                }}
                              />
                            </FormControl>
                            <Label className="!mt-0 font-normal cursor-pointer">
                              {comodidade}
                            </Label>
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <ComodidadesPersonalizadasSection form={form} />

            <FormField
              control={form.control}
              name="comodidadeCustom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Adicionar Nova Comodidade</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input {...field} placeholder="Ex: Freezer para iscas" />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        const value = field.value?.trim();
                        if (value) {
                          const current = form.getValues('comodidades') || [];
                          if (!current.includes(value)) {
                            form.setValue('comodidades', [...current, value]);
                          }
                          form.setValue('comodidadeCustom', '');
                        }
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <FormDescription>Digite e clique no + para adicionar</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TabsContent>

          <TabsContent value="midia" className="space-y-4 mt-6">
            <FormField
              control={form.control}
              name="telefone_whatsapp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Telefone WhatsApp</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="5531999999999" />
                  </FormControl>
                  <FormDescription>
                    Apenas números, com DDI e DDD (Ex: 5531999999999)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="mensagem_whatsapp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mensagem Personalizada do WhatsApp</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      rows={3}
                      placeholder="Olá! Gostaria de fazer uma reserva no {nome} ({localizacao})."
                    />
                  </FormControl>
                  <FormDescription>
                    Use <code className="bg-muted px-1 rounded">{'{nome}'}</code> e <code className="bg-muted px-1 rounded">{'{localizacao}'}</code> como variáveis dinâmicas.
                    Se vazio, usa mensagem padrão.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="video_youtube"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vídeo YouTube (Shorts)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://youtube.com/shorts/..." />
                  </FormControl>
                  <FormDescription>
                    Cole o link completo do YouTube Shorts
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="google_calendar_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Google Calendar (URL Pública)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://calendar.google.com/calendar/embed?src=..." />
                  </FormControl>
                  <FormDescription>
                    Cole a URL pública do Google Calendar para exibir disponibilidade
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <CoordenadasHelper
              onCoordenadasExtraidas={(latitude, longitude) => {
                form.setValue('latitude', latitude.toString());
                form.setValue('longitude', longitude.toString());
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="latitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Latitude</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="-16.12345" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="longitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Longitude</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="-45.67890" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="endereco_completo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Endereço Completo</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={3} placeholder="Endereço completo para exibição" />
                  </FormControl>
                  <FormDescription>
                    Obtenha as coordenadas em: <a href="https://www.google.com.br/maps" target="_blank" rel="noopener noreferrer" className="text-primary underline">Google Maps</a> (clique com botão direito no mapa)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tracking_code"
              render={({ field }) => (
                <FormItem>
                  <Label>Código de Tracking (Pixel/Analytics)</Label>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Cole o código de tracking específico para este rancho"
                      rows={6}
                      className="font-mono text-sm"
                    />
                  </FormControl>
                  <FormDescription>
                    Código específico de tracking apenas para a página deste rancho (opcional)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TabsContent>

          <TabsContent value="imagens" className="space-y-4 mt-6">
            <ImageUploader images={images} onChange={setImages} />
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-4 pt-6 border-t">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {rancho ? 'Atualizar Rancho' : 'Criar Rancho'}
          </Button>
        </div>
      </form>
    </Form>
  );
};
