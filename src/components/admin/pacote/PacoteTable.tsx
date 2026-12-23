import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Edit,
  Trash2,
  Star,
  Users,
  Calendar,
  PauseCircle,
  PlayCircle,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { DeletePacoteDialog } from './DeletePacoteDialog';
import { supabase } from '@/integrations/supabase/client';
import { useInvalidateCache } from '@/hooks/useOptimizedData';
import { formatBRL } from '@/lib/htmlUtils';
import { toast } from 'sonner';

interface PacoteImage {
  url: string;
  principal: boolean;
}

interface Pacote {
  id: string;
  slug?: string;
  nome: string;
  tipo: string;
  duracao: string;
  pessoas: number;
  preco: number;
  rating: number;
  ativo: boolean;
  popular: boolean;
  destaque: boolean;
  pacote_imagens: PacoteImage[];
}

interface PacoteTableProps {
  pacotes: Pacote[];
  isLoading: boolean;
  onUpdate: () => void;
}

export const PacoteTable = ({ pacotes, isLoading, onUpdate }: PacoteTableProps) => {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPacote, setSelectedPacote] = useState<Pacote | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const { invalidateAdminPacotes, invalidatePacotes, invalidateDashboard } = useInvalidateCache();

  const handleToggleAtivo = async (pacote: Pacote) => {
    const novoStatus = !pacote.ativo;
    setTogglingId(pacote.id);
    try {
      const { error } = await supabase
        .from('pacotes')
        .update({ ativo: novoStatus })
        .eq('id', pacote.id);

      if (error) throw error;

      invalidateAdminPacotes();
      invalidatePacotes();
      invalidateDashboard();
      toast.success(
        novoStatus
          ? `"${pacote.nome}" ativado e visível no site!`
          : `"${pacote.nome}" pausado! Não aparece mais no site.`
      );
      onUpdate();
    } catch (error: any) {
      console.error('Erro ao alterar status do pacote:', error);
      toast.error(error?.message || 'Erro ao pausar/ativar pacote');
    } finally {
      setTogglingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (pacotes.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg mb-2">Nenhum pacote encontrado</p>
        <p className="text-sm">Ajuste os filtros ou cadastre um novo pacote</p>
      </div>
    );
  }

  const getMainImage = (pacote: Pacote) => {
    const mainImage = pacote.pacote_imagens?.find((img) => img.principal);
    return mainImage?.url || pacote.pacote_imagens?.[0]?.url || '/placeholder.svg';
  };

  const getTipoBadge = (tipo: string) => {
    const tipos = {
      pescaria: { label: 'Pescaria', variant: 'default' as const },
      completo: { label: 'Completo', variant: 'secondary' as const },
      personalizado: { label: 'Personalizado', variant: 'outline' as const },
    };
    return tipos[tipo as keyof typeof tipos] || tipos.pescaria;
  };

  return (
    <>
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pacote</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Duração</TableHead>
              <TableHead>Pessoas</TableHead>
              <TableHead>Preço</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Status (Ativo / Pausado)</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pacotes.map((pacote) => {
              const isToggling = togglingId === pacote.id;
              return (
                <TableRow key={pacote.id} className={!pacote.ativo ? 'opacity-70 bg-muted/20' : ''}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={getMainImage(pacote)}
                        alt={pacote.nome}
                        className="w-12 h-12 rounded-lg object-cover border"
                      />
                      <div>
                        <p className="font-medium text-foreground">{pacote.nome}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {pacote.popular && (
                            <Badge variant="secondary" className="text-xs">
                              Popular
                            </Badge>
                          )}
                          {pacote.destaque && (
                            <Badge variant="default" className="text-xs">
                              Destaque
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getTipoBadge(pacote.tipo).variant}>
                      {getTipoBadge(pacote.tipo).label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span className="text-sm">{pacote.duracao}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Users className="w-4 h-4" />
                      <span>{pacote.pessoas}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {formatBRL(Number(pacote.preco))}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-medium">{Number(pacote.rating).toFixed(1)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Switch
                        checked={pacote.ativo}
                        disabled={isToggling}
                        onCheckedChange={() => handleToggleAtivo(pacote)}
                        aria-label={pacote.ativo ? 'Pausar pacote' : 'Ativar pacote'}
                      />
                      <Badge
                        variant={pacote.ativo ? 'default' : 'secondary'}
                        className={
                          pacote.ativo
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        }
                      >
                        {isToggling ? 'Salvando...' : pacote.ativo ? 'Ativo' : 'Pausado'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isToggling}
                        title={pacote.ativo ? 'Pausar pacote' : 'Ativar pacote'}
                        onClick={() => handleToggleAtivo(pacote)}
                      >
                        {isToggling ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : pacote.ativo ? (
                          <PauseCircle className="w-4 h-4 text-amber-600" />
                        ) : (
                          <PlayCircle className="w-4 h-4 text-emerald-600" />
                        )}
                      </Button>
                      {pacote.slug && pacote.ativo && (
                        <Button asChild variant="ghost" size="icon" title="Ver no site">
                          <a href={`/pacote/${pacote.slug}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </Button>
                      )}
                      <Button asChild variant="ghost" size="icon" title="Editar pacote">
                        <Link to={`/admin/pacotes/${pacote.id}/editar`}>
                          <Edit className="w-4 h-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Excluir pacote"
                        onClick={() => {
                          setSelectedPacote(pacote);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <DeletePacoteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        pacote={selectedPacote}
        onSuccess={onUpdate}
      />
    </>
  );
};
