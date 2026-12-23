import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Edit,
  Trash2,
  ExternalLink,
  Eye,
  CheckCircle2,
  EyeOff,
  Loader2,
  FileText,
} from 'lucide-react';
import { DeleteBlogDialog } from './DeleteBlogDialog';
import { Tables } from '@/integrations/supabase/types';
import { getBlogPostPath } from '@/lib/blogUrls';

type BlogPost = Tables<'blog_posts'>;

interface BlogTableProps {
  posts: BlogPost[];
  isLoading?: boolean;
  onDelete: () => void;
  onTogglePublish?: (post: BlogPost, publish: boolean) => void;
  onPreview?: (post: BlogPost) => void;
  publishingId?: string | null;
}

const BlogTableComponent = ({
  posts,
  isLoading,
  onDelete,
  onTogglePublish,
  onPreview,
  publishingId,
}: BlogTableProps) => {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  const handleDeleteClick = (post: BlogPost) => {
    setSelectedPost(post);
    setDeleteDialogOpen(true);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-muted animate-pulse rounded" />
        ))}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg mb-2">Nenhum post encontrado</p>
        <p className="text-sm">Ajuste os filtros ou crie um novo post</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Imagem</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Visualizações</TableHead>
              <TableHead>Data</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => {
              const isBusy = publishingId === post.id;
              return (
                <TableRow
                  key={post.id}
                  className={!post.publicado ? 'bg-amber-50/40 dark:bg-amber-950/10' : ''}
                >
                  <TableCell>
                    {post.imagem_destaque ? (
                      <img
                        src={post.imagem_destaque}
                        alt={post.titulo}
                        className="w-16 h-16 object-cover rounded border"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-muted rounded flex items-center justify-center">
                        <FileText className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">
                    <div className="max-w-xs truncate">{post.titulo}</div>
                    {post.resumo && (
                      <div className="text-xs text-muted-foreground max-w-xs truncate mt-1">
                        {post.resumo}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {post.categoria ? (
                      <Badge variant="outline">{post.categoria}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {post.tags && post.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {post.tags.slice(0, 2).map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {post.tags.length > 2 && (
                          <Badge variant="secondary" className="text-xs">
                            +{post.tags.length - 2}
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={post.publicado ? 'default' : 'secondary'}
                      className={
                        post.publicado
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                      }
                    >
                      {post.publicado ? 'Publicado' : 'Não publicado'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Eye className="h-3 w-3 text-muted-foreground" />
                      <span>{(post.visualizacoes || 0).toLocaleString('pt-BR')}</span>
                    </div>
                  </TableCell>
                  <TableCell>{formatDate(post.data_publicacao || post.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {onPreview && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onPreview(post)}
                          title="Avaliar / Pré-visualizar"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      {onTogglePublish && (
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isBusy}
                          onClick={() => onTogglePublish(post, !post.publicado)}
                          title={post.publicado ? 'Mover para rascunho' : 'Publicar agora'}
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : post.publicado ? (
                            <EyeOff className="h-4 w-4 text-amber-600" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          )}
                        </Button>
                      )}
                      {post.publicado && (
                        <Button variant="ghost" size="icon" asChild title="Ver no site">
                          <Link to={getBlogPostPath(post.slug)} target="_blank">
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" asChild title="Editar">
                        <Link to={`/admin/blog/editar/${post.id}`}>
                          <Edit className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteClick(post)}
                        title="Descartar / Excluir"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <DeleteBlogDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        post={selectedPost}
        onDelete={onDelete}
      />
    </>
  );
};

export const BlogTable = React.memo(BlogTableComponent);
