import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FAQVoteButtons } from "@/components/FAQVoteButtons";
import { useFAQs } from "@/hooks/useOptimizedData";
import { useShowFaqOnHome } from "@/lib/faqHomeConfig";

export const FAQSection = () => {
  const { data: showOnHome = true } = useShowFaqOnHome();
  const { data: faqs, isLoading } = useFAQs();

  if (!showOnHome || isLoading) {
    return null;
  }

  if (!faqs || faqs.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-muted/50">
      <div className="container mx-auto px-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center">
              Perguntas Frequentes
            </CardTitle>
            <p className="text-center text-muted-foreground mt-2">
              Encontre respostas para as dúvidas mais comuns
            </p>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, index) => (
                <AccordionItem key={faq.id} value={`item-${index}`}>
                  <AccordionTrigger className="text-left">
                    {faq.pergunta}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    <p className="whitespace-pre-line">{faq.resposta}</p>
                    <FAQVoteButtons faqId={faq.id} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};
