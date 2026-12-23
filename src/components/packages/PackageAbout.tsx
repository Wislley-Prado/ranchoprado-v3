import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { sanitizeRichHtml } from '@/lib/htmlUtils';

interface PackageAboutProps {
  description: string;
  highlights?: string[];
}

export const PackageAbout = ({ description, highlights }: PackageAboutProps) => {
  const sanitizedHtml = useMemo(() => sanitizeRichHtml(description), [description]);

  if (!sanitizedHtml && (!highlights || highlights.length === 0)) {
    return null;
  }

  return (
    <Card className="border shadow-sm">
      <CardContent className="p-6 md:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground">
              Sobre este pacote
            </h2>
            <p className="text-sm text-muted-foreground">
              Confira todos os detalhes da experiência
            </p>
          </div>
        </div>

        {sanitizedHtml && (
          <div
            className="prose prose-base md:prose-lg max-w-none dark:prose-invert text-muted-foreground
              [&_h1]:text-xl [&_h1]:md:text-2xl [&_h1]:font-bold [&_h1]:text-foreground [&_h1]:mt-7 [&_h1]:mb-3 [&_h1:first-child]:mt-0
              [&_h2]:text-lg [&_h2]:md:text-xl [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:mt-6 [&_h2]:mb-2.5
              [&_h3]:text-base [&_h3]:md:text-lg [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mt-4 [&_h3]:mb-2
              [&_p]:leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0
              [&_strong]:text-foreground [&_strong]:font-semibold
              [&_hr]:my-6 [&_hr]:border-border
              [&_ul]:my-3 [&_ul]:space-y-1.5 [&_ol]:my-3 [&_ol]:space-y-1.5"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        )}

        {highlights && highlights.length > 0 && (
          <div className="mt-8 pt-6 border-t border-border">
            <h3 className="text-lg font-bold text-foreground mb-4">
              Destaques da experiência
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {highlights.map((highlight, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 bg-muted/40 px-4 py-3 rounded-lg border border-border/50"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span className="text-sm font-medium text-foreground">{highlight}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
