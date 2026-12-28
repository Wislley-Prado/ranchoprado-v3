import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { ArrowLeft, Save } from 'lucide-react';
import { ImageUploader } from '@/components/admin/anuncio/ImageUploader';
import { ButtonColorPicker } from '@/components/admin/anuncio/ButtonColorPicker';
import { AD_POSITIONS } from '@/lib/adPositions';
import {
  fetchAnuncioButtonColorFallback,
  isMissingCorBotaoColumnError,
  normalizeHexColor,
  saveAnuncioButtonColorFallback,
} from '@/lib/adButtonColors';
import { invalidateCacheByPrefix } from '@/lib/cacheService';
import { useQueryClient } from '@tanstack/react-query';

export default function AnuncioEditar() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showImovelFields, setShowImovelFields] = useState(false);
  
  const [formData, setFormData] = useState({
    titulo: '',
    subtitulo: '',
    descricao: '',
    imagem_url: '',
    link_url: '',
    texto_botao: 'Saiba Mais',
    cor_botao: '',
    tipo: 'banner_principal',
    posicao: 'topo',
    ativo: true,
    destaque: false,
    ordem: 0,
    duracao_exibicao: 8,
    data_inicio: '',
    data_fim: '',
    // Campos específicos para imóveis
    imovel_area: '',
    imovel_unidade_area: 'm2',
    imovel_preco: '',
    imovel_localizacao: '',
  });

  useEffect(() => {
    fetchAnuncio();
  }, [id]);

  const fetchAnuncio = async () => {
    try {
      const { data, error } = await supabase
        .from('anuncios')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      if (data) {
        const directColor = normalizeHexColor((data as any).cor_botao);
        const fallbackColor = !directColor && id
          ? await fetchAnuncioButtonColorFallback(id)
          : null;

        setFormData({
          titulo: data.titulo,
          subtitulo: data.subtitulo || '',
          descricao: data.descricao || '',
          imagem_url: data.imagem_url,
          link_url: data.link_url || '',
          texto_botao: data.texto_botao || 'Saiba Mais',
          cor_botao: directColor || fallbackColor || '',
          tipo: data.tipo,
          posicao: data.posicao,
          ativo: data.ativo,
          destaque: data.destaque,
          ordem: data.ordem,
          duracao_exibicao: data.duracao_exibicao || 8,
          data_inicio: data.data_inicio ? data.data_inicio.split('T')[0] : '',
          data_fim: data.data_fim ? data.data_fim.split('T')[0] : '',
          // Campos de imóveis
          imovel_area: data.imovel_area ? String(data.imovel_area) : '',
          imovel_unidade_area: data.imovel_unidade_area || 'm2',
          imovel_preco: data.imovel_preco ? String(data.imovel_preco) : '',
          imovel_localizacao: data.imovel_localizacao || '',
        });
        // Ativar campos de imóvel se já existirem dados
        setShowImovelFields(!!data.imovel_area || !!data.imovel_preco || !!data.imovel_localizacao);
      }
    } catch (error) {
      console.error('Erro ao buscar anúncio:', error);
      toast.error('Erro ao carregar anúncio');
      navigate('/admin/anuncios');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.titulo || !formData.imagem_url) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    const normalizedCorBotao = formData.cor_botao.trim()
      ? normalizeHexColor(formData.cor_botao)
      : null;

    if (formData.cor_botao.trim() && !normalizedCorBotao) {
      toast.error('Cor do botão inválida. Use o formato HEX, ex: #16A34A');
      return;
    }

    setSaving(true);

    try {
      const basePayload = {
        titulo: formData.titulo,
        subtitulo: formData.subtitulo || null,
        descricao: formData.descricao || null,
        imagem_url: formData.imagem_url,
        link_url: formData.link_url || null,
        texto_botao: formData.texto_botao,
        tipo: formData.tipo,
        posicao: formData.posicao,
        ativo: formData.ativo,
        destaque: formData.destaque,
        ordem: formData.ordem,
        duracao_exibicao: formData.duracao_exibicao,
        data_inicio: formData.data_inicio || null,
        data_fim: formData.data_fim || null,
        // Campos de imóveis (nullable)
        imovel_area: formData.imovel_area ? parseFloat(formData.imovel_area) : null,
        imovel_unidade_area: formData.imovel_area ? formData.imovel_unidade_area : null,
        imovel_preco: formData.imovel_preco ? parseFloat(formData.imovel_preco) : null,
        imovel_localizacao: formData.imovel_localizacao || null,
      };

      const { error } = await supabase
        .from('anuncios')
        .update({ ...basePayload, cor_botao: normalizedCorBotao })
        .eq('id', id);

      if (error) {
        if (isMissingCorBotaoColumnError(error)) {
          const { error: fallbackError } = await supabase
            .from('anuncios')
            .update(basePayload)
            .eq('id', id);
          if (fallbackError) throw fallbackError;
          if (id) {
            await saveAnuncioButtonColorFallback(id, normalizedCorBotao);
          }
        } else {
          throw error;
        }
      } else if (id) {
        await saveAnuncioButtonColorFallback(id, normalizedCorBotao).catch(() => {});
      }

      invalidateCacheByPrefix('anuncios');
      queryClient.invalidateQueries(['anuncios']);
      toast.success('Anúncio atualizado com sucesso!');
      navigate('/admin/anuncios');
    } catch (error) {
      console.error('Erro ao atualizar anúncio:', error);
      toast.error('Erro ao atualizar anúncio');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin/anuncios')}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Editar Anúncio</h1>
          <p className="text-muted-foreground">Atualizar informações do anúncio</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Informações do Anúncio</CardTitle>
            <CardDescription>Atualize os dados do anúncio</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="titulo">Título *</Label>
                <Input
                  id="titulo"
                  value={formData.titulo}
                  onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                  placeholder="Título do anúncio"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subtitulo">Subtítulo</Label>
                <Input
                  id="subtitulo"
                  value={formData.subtitulo}
                  onChange={(e) => setFormData({ ...formData, subtitulo: e.target.value })}
                  placeholder="Subtítulo opcional"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea
                id="descricao"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                placeholder="Descrição do anúncio"
                rows={4}
              />
            </div>

            {/* Campos específicos para anúncios de imóveis */}
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Switch
                    checked={showImovelFields}
                    onCheckedChange={(checked) => {
                      setShowImovelFields(checked);
                      if (!checked) {
                        setFormData({
                          ...formData,
                          imovel_area: '',
                          imovel_preco: '',
                          imovel_localizacao: '',
                        });
                      }
                    }}
                  />
                  Informações de Imóvel (opcional)
                </CardTitle>
                <CardDescription>
                  Adicione detalhes específicos se este anúncio for de uma propriedade ou terreno
                </CardDescription>
              </CardHeader>
              {showImovelFields && (
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="imovel_area">Área</Label>
                      <Input
                        id="imovel_area"
                        type="number"
                        step="0.01"
                        value={formData.imovel_area}
                        onChange={(e) => setFormData({ ...formData, imovel_area: e.target.value })}
                        placeholder="1000"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="imovel_unidade_area">Unidade</Label>
                      <Select 
                        value={formData.imovel_unidade_area} 
                        onValueChange={(value) => setFormData({ ...formData, imovel_unidade_area: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="m2">m² (metros quadrados)</SelectItem>
                          <SelectItem value="hectares">Hectares</SelectItem>
                          <SelectItem value="alqueires">Alqueires</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="imovel_preco">Preço (R$)</Label>
                      <Input
                        id="imovel_preco"
                        type="number"
                        step="0.01"
                        value={formData.imovel_preco}
                        onChange={(e) => setFormData({ ...formData, imovel_preco: e.target.value })}
                        placeholder="150000"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="imovel_localizacao">Localização</Label>
                    <Input
                      id="imovel_localizacao"
                      value={formData.imovel_localizacao}
                      onChange={(e) => setFormData({ ...formData, imovel_localizacao: e.target.value })}
                      placeholder="Ex: Velho Chico, Prado - MG"
                    />
                  </div>
                </CardContent>
              )}
            </Card>

            <ImageUploader
              value={formData.imagem_url}
              onChange={(url) => setFormData({ ...formData, imagem_url: url || '' })}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="link_url">URL do Link</Label>
                <Input
                  id="link_url"
                  type="url"
                  value={formData.link_url}
                  onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="texto_botao">Texto do Botão</Label>
                <Input
                  id="texto_botao"
                  value={formData.texto_botao}
                  onChange={(e) => setFormData({ ...formData, texto_botao: e.target.value })}
                  placeholder="Saiba Mais"
                />
              </div>
            </div>

            <ButtonColorPicker
              value={formData.cor_botao}
              onChange={(hex) => setFormData({ ...formData, cor_botao: hex })}
              buttonText={formData.texto_botao}
            />

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="space-y-2">
                <Label htmlFor="tipo">Tipo</Label>
                <Select value={formData.tipo} onValueChange={(value) => setFormData({ ...formData, tipo: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="banner_principal">Banner Principal</SelectItem>
                    <SelectItem value="card_secundario">Card Secundário</SelectItem>
                    <SelectItem value="full_width">Largura Total</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="posicao">Local de Exibição (Patrocinado)</Label>
                <Select value={formData.posicao} onValueChange={(value) => setFormData({ ...formData, posicao: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AD_POSITIONS.map((pos) => (
                      <SelectItem key={pos.value} value={pos.value}>
                        {pos.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ordem">Ordem</Label>
                <Input
                  id="ordem"
                  type="number"
                  value={formData.ordem}
                  onChange={(e) => setFormData({ ...formData, ordem: parseInt(e.target.value) || 0 })}
                  min="0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="duracao_exibicao">Duração (segundos)</Label>
                <Input
                  id="duracao_exibicao"
                  type="number"
                  value={formData.duracao_exibicao}
                  onChange={(e) => setFormData({ ...formData, duracao_exibicao: parseInt(e.target.value) || 8 })}
                  min="3"
                  max="60"
                  placeholder="8"
                />
                <p className="text-xs text-muted-foreground">
                  Tempo que o anúncio fica visível na rotação (3-60s)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="data_inicio">Data Início</Label>
                <Input
                  id="data_inicio"
                  type="date"
                  value={formData.data_inicio}
                  onChange={(e) => setFormData({ ...formData, data_inicio: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="data_fim">Data Fim</Label>
                <Input
                  id="data_fim"
                  type="date"
                  value={formData.data_fim}
                  onChange={(e) => setFormData({ ...formData, data_fim: e.target.value })}
                />
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center space-x-2">
                <Switch
                  id="ativo"
                  checked={formData.ativo}
                  onCheckedChange={(checked) => setFormData({ ...formData, ativo: checked })}
                />
                <Label htmlFor="ativo">Ativo</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="destaque"
                  checked={formData.destaque}
                  onCheckedChange={(checked) => setFormData({ ...formData, destaque: checked })}
                />
                <Label htmlFor="destaque">Destaque</Label>
              </div>
            </div>

            <div className="flex gap-4 justify-end">
              <Button type="button" variant="outline" onClick={() => navigate('/admin/anuncios')}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>Salvando...</>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Salvar Alterações
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
