import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Plus,
  BarChart3,
  RefreshCw,
  Clock,
  CheckCircle2,
  Trash2,
  Eye,
  Edit,
  Loader2,
  FileText,
} from 'lucide-react';
import { BlogStats } from '@/components/admin/blog/BlogStats';
import { BlogFilters } from '@/components/admin/blog/BlogFilters';
import { BlogTable } from '@/components/admin/blog/BlogTable';
import { DeleteBlogDialog } from '@/components/admin/blog/DeleteBlogDialog';
import { useAdminBlogPosts, useInvalidateCache } from '@/hooks/useOptimizedData';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { toast } from 'sonner';

type BlogPost = Tables<'blog_posts'>;

const AdminBlog = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoriaFilter, setCategoriaFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at_desc');
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [previewPost, setPreviewPost] = useState<BlogPost | null>(null);
  const [discardPost, setDiscardPost] = useState<BlogPost | null>(null);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  const { data: posts = [], isLoading, refetch } = useAdminBlogPosts();
  const { invalidateAdminBlog, invalidateDashboard } = useInvalidateCache();

  // Rascunhos / Não publicados aguardando avaliação
  const draftPosts = useMemo(
    () =>
      posts
        .filter((p) => !p.publicado)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [posts]
  );

  // Filtrar e ordenar posts no frontend
  const filteredPosts = useMemo(() => {
    let filtered = [...posts];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.titulo.toLowerCase().includes(search) ||
          (p.conteudo || '').toLowerCase().includes(search)
      );
    }

    if (statusFilter === 'published') {
      filtered = filtered.filter((p) => p.publicado);
    } else if (statusFilter === 'draft') {
      filtered = filtered.filter((p) => !p.publicado);
    }

    if (categoriaFilter !== 'all') {
      filtered = filtered.filter((p) => p.categoria === categoriaFilter);
    }

    const isAsc = sortBy.endsWith('_asc');
    const field = sortBy.replace(/_(asc|desc)$/, '');

    filtered.sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      if (field === 'titulo') {
        aVal = a.titulo.toLowerCase();
        bVal = b.titulo.toLowerCase();
      } else if (field === 'visualizacoes') {
        aVal = a.visualizacoes || 0;
        bVal = b.visualizacoes || 0;
      } else {
        aVal = new Date(a.created_at).getTime();
        bVal = new Date(b.created_at).getTime();
      }

      if (aVal === bVal) return 0;
      return isAsc ? (aVal > bVal ? 1 : -1) : aVal < bVal ? 1 : -1;
    });

    return filtered;
  }, [posts, searchTerm, statusFilter, categoriaFilter, sortBy]);

  const stats = useMemo(
    () => ({
      totalPosts: posts.length,
      publicados: posts.filter((p) => p.publicado).length,
      rascunhos: posts.filter((p) => !p.publicado).length,
      totalVisualizacoes: posts.reduce((acc, p) => acc + (p.visualizacoes || 0), 0),
    }),
    [posts]
  );

  const handleRefresh = () => {
    invalidateAdminBlog();
    refetch();
    toast.success('Lista de posts atualizada!');
  };

  const handleChanged = () => {
    invalidateAdminBlog();
    invalidateDashboard();
    refetch();
  };

  const handleTogglePublish = async (post: BlogPost, publish: boolean) => {
    setPublishingId(post.id);
    try {
      const updateData: Record<string, any> = { publicado: publish };
      if (publish && !post.data_publicacao) {
        updateData.data_publicacao = new Date().toISOString();
      }

      const { error } = await supabase
        .from('blog_posts')
        .update(updateData)
        .eq('id', post.id);

      if (error) throw error;

      toast.success(
        publish
          ? `"${post.titulo}" publicado com sucesso no site!`
          : `"${post.titulo}" movido para rascunhos (não publicado).`
      );
      if (previewPost?.id === post.id) {
        setPreviewPost(null);
      }
      handleChanged();
    } catch (error: any) {
      console.error('Erro ao alterar publicação:', error);
      toast.error(error?.message || 'Erro ao atualizar status do post');
    } finally {
      setPublishingId(null);
    }
  };

  const previewHtml = useMemo(() => {
    if (!previewPost?.conteudo) return '';
    return DOMPurify.sanitize(previewPost.conteudo, {
      ADD_TAGS: ['iframe'],
      ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'loading', 'title', 'target', 'rel'],
    });
  }, [previewPost?.conteudo]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Blog</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie os posts publicados e avalie novos rascunhos antes de ir ao ar
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
          <Button asChild variant="outline">
            <Link to="/admin/blog/analytics">
              <BarChart3 className="w-4 h-4 mr-2" />
              Analytics
            </Link>
          </Button>
          <Button asChild>
            <Link to="/admin/blog/novo">
              <Plus className="w-4 h-4 mr-2" />
              Novo Post
            </Link>
          </Button>
        </div>
      </div>

      <BlogStats
        totalPosts={stats.totalPosts}
        publicados={stats.publicados}
        rascunhos={stats.rascunhos}
        totalVisualizacoes={stats.totalVisualizacoes}
        isLoading={isLoading}
      />

      {/* Fila de Avaliação — Rascunhos / Não Publicados (ex: enviados via Gemini MCP) */}
      {draftPosts.length > 0 && (
        <Card className="border-2 border-amber-400/70 bg-amber-50/40 dark:bg-amber-950/15 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    Aguardando Avaliação (Não Publicados)
                    <Badge className="bg-amber-500 hover:bg-amber-600 text-white">
                      {draftPosts.length}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Posts salvos como rascunho ou enviados pelo Gemini MCP — avalie, publique ou descarte
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {draftPosts.map((post) => {
              const isBusy = publishingId === post.id;
              return (
                <div
                  key={post.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-background border shadow-xs"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {post.imagem_destaque ? (
                      <img
                        src={post.imagem_destaque}
                        alt={post.titulo}
                        className="w-20 h-16 rounded-lg object-cover border flex-shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-16 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                        <FileText className="w-6 h-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-xs"
                        >
                          Não publicado
                        </Badge>
                        {post.categoria && (
                          <Badge variant="outline" className="text-xs">
                            {post.categoria}
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {new Date(post.created_at).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <h3 className="font-semibold text-foreground leading-snug line-clamp-2">
                        {post.titulo}
                      </h3>
                      {post.resumo && (
                        <p className="text-xs text-muted-foreground line-clamp-2">{post.resumo}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewPost(post)}
                    >
                      <Eye className="w-4 h-4 mr-1.5" />
                      Avaliar
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/admin/blog/editar/${post.id}`}>
                        <Edit className="w-4 h-4 mr-1.5" />
                        Editar
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      disabled={isBusy}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => handleTogglePublish(post, true)}
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 mr-1.5" />
                      )}
                      Publicar
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={isBusy}
                      onClick={() => {
                        setDiscardPost(post);
                        setDiscardDialogOpen(true);
                      }}
                    >
                      <Trash2 className="w-4 h-4 mr-1.5" />
                      Descartar
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Lista de Posts</CardTitle>
          <CardDescription>
            Visualize e gerencie todos os artigos publicados e rascunhos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <BlogFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            categoriaFilter={categoriaFilter}
            onCategoriaFilterChange={setCategoriaFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
          />
          <BlogTable
            posts={filteredPosts}
            isLoading={isLoading}
            onDelete={handleChanged}
            onTogglePublish={handleTogglePublish}
            onPreview={setPreviewPost}
            publishingId={publishingId}
          />
        </CardContent>
      </Card>

      {/* Modal de Avaliação Completa do Post */}
      <Dialog open={!!previewPost} onOpenChange={(open) => !open && setPreviewPost(null)}>
        <DialogContent className="max-w-4xl max-h-[88vh] flex flex-col">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge
                className={
                  previewPost?.publicado
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-500 text-white'
                }
              >
                {previewPost?.publicado ? 'Publicado' : 'Não publicado (Rascunho)'}
              </Badge>
              {previewPost?.categoria && (
                <Badge variant="outline">{previewPost.categoria}</Badge>
              )}
            </div>
            <DialogTitle className="text-xl leading-snug">{previewPost?.titulo}</DialogTitle>
            {previewPost?.resumo && (
              <DialogDescription className="text-sm pt-1">
                {previewPost.resumo}
              </DialogDescription>
            )}
          </DialogHeader>

          <div className="flex-1 overflow-y-auto pr-2 space-y-5 my-2">
            {previewPost?.imagem_destaque && (
              <div className="aspect-video rounded-lg overflow-hidden border bg-muted">
                <img
                  src={previewPost.imagem_destaque}
                  alt={previewPost.titulo}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div
              className="prose prose-sm md:prose-base max-w-none dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-2 border-t pt-4">
            <Button variant="outline" onClick={() => setPreviewPost(null)}>
              Fechar
            </Button>
            {previewPost && (
              <>
                <Button variant="outline" asChild>
                  <Link to={`/admin/blog/editar/${previewPost.id}`}>
                    <Edit className="w-4 h-4 mr-1.5" />
                    Editar
                  </Link>
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    const target = previewPost;
                    setPreviewPost(null);
                    setDiscardPost(target);
                    setDiscardDialogOpen(true);
                  }}
                >
                  <Trash2 className="w-4 h-4 mr-1.5" />
                  Descartar
                </Button>
                {!previewPost.publicado ? (
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    disabled={publishingId === previewPost.id}
                    onClick={() => handleTogglePublish(previewPost, true)}
                  >
                    {publishingId === previewPost.id ? (
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    )}
                    Aprovar e Publicar
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    disabled={publishingId === previewPost.id}
                    onClick={() => handleTogglePublish(previewPost, false)}
                  >
                    Mover para Rascunho
                  </Button>
                )}
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteBlogDialog
        open={discardDialogOpen}
        onOpenChange={setDiscardDialogOpen}
        post={discardPost}
        onDelete={handleChanged}
      />
    </div>
  );
};

export default AdminBlog;
