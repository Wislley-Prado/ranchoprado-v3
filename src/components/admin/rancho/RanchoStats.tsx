import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Home, CheckCircle2, PauseCircle, Star, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Rancho {
  disponivel: boolean;
  destaque: boolean;
  rating: number;
}

export type QuickStatFilter = 'all' | 'active' | 'paused' | 'featured';

interface RanchoStatsProps {
  ranchos: Rancho[];
  isLoading: boolean;
  activeFilter?: QuickStatFilter;
  onSelectFilter?: (filter: QuickStatFilter) => void;
}

export const RanchoStats = ({
  ranchos,
  isLoading,
  activeFilter,
  onSelectFilter,
}: RanchoStatsProps) => {
  const total = ranchos.length;
  const ativos = ranchos.filter((r) => r.disponivel).length;
  const pausados = total - ativos;
  const destaques = ranchos.filter((r) => r.destaque).length;
  const ratingMedio =
    ranchos.length > 0
      ? (ranchos.reduce((acc, r) => acc + Number(r.rating || 0), 0) / ranchos.length).toFixed(1)
      : '0.0';

  const stats: Array<{
    title: string;
    subtitle: string;
    value: number | string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    bgColor: string;
    filterKey?: QuickStatFilter;
  }> = [
    {
      title: 'Total de Ranchos',
      subtitle: 'Cadastrados',
      value: total,
      icon: Home,
      color: 'text-blue-600',
      bgColor: 'bg-blue-500/10',
      filterKey: 'all',
    },
    {
      title: 'Ativos no Site',
      subtitle: 'Visíveis para reserva',
      value: ativos,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-500/10',
      filterKey: 'active',
    },
    {
      title: 'Pausados',
      subtitle: 'Ocultos temporariamente',
      value: pausados,
      icon: PauseCircle,
      color: 'text-slate-600',
      bgColor: 'bg-slate-500/10',
      filterKey: 'paused',
    },
    {
      title: 'Em Destaque',
      subtitle: 'No topo da listagem',
      value: destaques,
      icon: Sparkles,
      color: 'text-amber-600',
      bgColor: 'bg-amber-500/10',
      filterKey: 'featured',
    },
    {
      title: 'Avaliação Média',
      subtitle: 'Nota geral',
      value: ratingMedio,
      icon: Star,
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
    },
  ];

  if (isLoading) {
    return (
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Card key={i}>
            <CardContent className="p-5">
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const isClickable = Boolean(stat.filterKey && onSelectFilter);
        const isActive = stat.filterKey && activeFilter === stat.filterKey;

        return (
          <Card
            key={stat.title}
            onClick={() => stat.filterKey && onSelectFilter?.(stat.filterKey)}
            role={isClickable ? 'button' : undefined}
            tabIndex={isClickable ? 0 : undefined}
            onKeyDown={(e) => {
              if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                stat.filterKey && onSelectFilter?.(stat.filterKey);
              }
            }}
            className={cn(
              'transition-all',
              isClickable && 'cursor-pointer hover:shadow-md hover:border-primary/40',
              isActive && 'ring-2 ring-primary border-primary shadow-sm'
            )}
          >
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground truncate">
                    {stat.title}
                  </p>
                  <p className="text-2xl font-bold text-foreground mt-1.5">
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                    {stat.subtitle}
                  </p>
                </div>
                <div className={cn('p-2.5 rounded-lg shrink-0', stat.bgColor)}>
                  <Icon className={cn('w-5 h-5', stat.color)} />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
