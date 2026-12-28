import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQVoteButtons } from "@/components/FAQVoteButtons";
import { HelpCircle } from "lucide-react";

interface FAQ {
  id: string;
  pergunta: string;
  resposta: string;
  ordem: number;
}

interface PacoteFAQsProps {
  pacoteId: string;
}

export const PacoteFAQs = ({ pacoteId }: PacoteFAQsProps) => {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFaqs = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("faqs")
          .select("*")
          .eq("ativo", true)
          .eq("pacote_id", pacoteId)
          .order("ordem", { ascending: true });

        if (error) throw error;
        setFaqs(data || []);
      } catch (error) {
        console.error("Erro ao buscar FAQs:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchFaqs();
  }, [pacoteId]);

  if (loading) {
    return (
      <div className="py-8 text-center">
        <div className="animate-pulse text-sm text-muted-foreground">Carregando perguntas...</div>
      </div>
    );
  }

  if (faqs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded-xl">
        <HelpCircle className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
        <p className="text-sm font-medium mb-1">Nenhuma pergunta frequente cadastrada para este pacote.</p>
        <p className="text-xs">Entre em contato pelo WhatsApp para tirar suas dúvidas!</p>
      </div>
    );
  }

  return (
    <Accordion type="single" collapsible className="w-full divide-y divide-border/60">
      {faqs.map((faq, index) => (
        <AccordionItem
          key={faq.id}
          value={`item-${index}`}
          className="border-none"
        >
          <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary hover:no-underline transition-colors py-4">
            <div className="flex items-start gap-3 pr-2">
              <HelpCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <span className="leading-snug">{faq.pergunta}</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="text-muted-foreground pb-5 pt-1">
            <div className="pl-8 space-y-3">
              <p className="leading-relaxed whitespace-pre-line">{faq.resposta}</p>
              <FAQVoteButtons faqId={faq.id} />
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
};
