import { Check, MessageCircle, ShieldCheck, TrendingUp, Percent, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatBRL } from '@/lib/htmlUtils';

export const DEFAULT_PACKAGE_GUARANTEES = [
  'Atendimento direto com a equipe local',
  'Reserva garantida com suporte completo',
  'Pagamento 100% seguro',
];

interface PackagePricingProps {
  price: number;
  installments?: {
    count: number;
    value: number;
  };
  discount?: number;
  tier: 'vip' | 'luxo' | 'diamante';
  spotsLeft?: number;
  guarantees?: string[] | null;
  reserveButtonText?: string | null;
  whatsappButtonText?: string | null;
  showWhatsAppButton?: boolean;
  onReserveClick: () => void;
  onWhatsAppClick: () => void;
  sticky?: boolean;
}

export const PackagePricing = ({
  price,
  installments,
  discount,
  spotsLeft,
  guarantees,
  reserveButtonText,
  whatsappButtonText,
  showWhatsAppButton = true,
  onReserveClick,
  onWhatsAppClick,
  sticky = true,
}: PackagePricingProps) => {
  const discountedPrice = discount ? price * (1 - discount / 100) : price;

  const displayInstallments = installments || {
    count: 10,
    value: price / 10,
  };

  // Se garantias vier null/undefined usa padrão seguro; se o admin esvaziar o array [], oculta o bloco
  const activeGuarantees = (
    guarantees === null || guarantees === undefined ? DEFAULT_PACKAGE_GUARANTEES : guarantees
  )
    .map((item) => item?.trim())
    .filter(Boolean);

  return (
    <Card
      className={`bg-card border border-border/80 shadow-xl rounded-2xl overflow-hidden ${
        sticky ? 'sticky top-24' : ''
      }`}
    >
      <CardContent className="p-6">
        <div className="space-y-5">
          {/* Badge de Urgência */}
          {spotsLeft && spotsLeft <= 5 && (
            <Badge variant="destructive" className="w-full justify-center py-2 text-sm animate-pulse">
              <TrendingUp className="w-4 h-4 mr-2" />
              Últimas {spotsLeft} vagas disponíveis!
            </Badge>
          )}

          {/* Bloco de Preço (Azul Marinho Rancho Prado — alto contraste com o botão verde abaixo) */}
          <div className="text-center space-y-3">
            <div className="bg-gradient-to-br from-[#0B2D48] to-[#13466E] text-white rounded-xl py-5 px-5 shadow-md">
              <div className="text-xs uppercase tracking-widest font-medium text-sky-200">
                em até
              </div>
              <div className="text-2xl xl:text-3xl font-extrabold tracking-tight mt-1">
                {displayInstallments.count}x de {formatBRL(displayInstallments.value)}
              </div>
              <div className="text-xs text-sky-100/90 mt-1">sem juros no cartão</div>
            </div>

            {/* Preço à vista */}
            <div className="pt-1 space-y-1">
              {discount && discount > 0 ? (
                <>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-base line-through text-muted-foreground">
                      {formatBRL(price)}
                    </span>
                    <Badge
                      variant="secondary"
                      className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-semibold"
                    >
                      <Percent className="w-3 h-3 mr-1" />
                      {discount}% OFF
                    </Badge>
                  </div>
                  <div className="text-2xl font-extrabold text-foreground">
                    {formatBRL(discountedPrice)}{' '}
                    <span className="text-sm font-normal text-muted-foreground">à vista</span>
                  </div>
                </>
              ) : (
                <div className="text-xl font-bold text-foreground">
                  ou {formatBRL(price)} <span className="text-sm font-normal text-muted-foreground">à vista</span>
                </div>
              )}
            </div>
          </div>

          {/* CTAs de Alta Conversão */}
          <div className="space-y-3">
            <Button
              size="lg"
              className="w-full font-bold text-base sm:text-lg py-6 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white shadow-lg shadow-emerald-600/25 hover:shadow-xl hover:shadow-emerald-600/30 transition-all cursor-pointer"
              onClick={onReserveClick}
            >
              {reserveButtonText?.trim() || 'Garantir Minha Vaga'}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            {showWhatsAppButton && (
              <Button
                size="lg"
                variant="outline"
                className="w-full py-5 rounded-xl font-semibold border-2 border-emerald-600/30 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:border-emerald-500/30 dark:hover:bg-emerald-950/30 transition-all"
                onClick={onWhatsAppClick}
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                {whatsappButtonText?.trim() || 'Tirar Dúvidas no WhatsApp'}
              </Button>
            )}
          </div>

          {/* Dizeres / Garantias editáveis no Admin */}
          {activeGuarantees.length > 0 && (
            <div className="pt-4 border-t border-border space-y-2.5">
              {activeGuarantees.map((text, index) => (
                <div key={index} className="flex items-start gap-2.5 text-sm">
                  <div className="p-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 mt-0.5 flex-shrink-0">
                    {index === activeGuarantees.length - 1 ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </div>
                  <span className="text-muted-foreground leading-snug">{text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
