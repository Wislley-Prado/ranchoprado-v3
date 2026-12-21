import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronRight, Home, Phone, Mail, MapPin, MessageCircle, Clock } from 'lucide-react';

const Contato = () => {
  const { data: settings } = useSiteSettings();
  const telefone = settings?.telefone_contato || '(38) 98832-0108';
  const email = settings?.email_contato || 'contato@ranchoprado.com.br';
  const whatsappLink = settings?.reserva_button_link || 'https://wa.me/5538988320108';
  const horario = settings?.whatsapp_horario || 'Seg-Dom: 6h às 22h';

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Contato | Rancho Prado - Três Marias/MG</title>
        <meta
          name="description"
          content="Entre em contato com o Rancho Prado em Três Marias/MG por WhatsApp, telefone ou e-mail para reservas de ranchos, pacotes de pesca e parcerias."
        />
        <link rel="canonical" href="https://ranchoprado.com.br/contato" />
      </Helmet>

      <Header />

      <section className="bg-gradient-to-r from-rio-blue to-water-green text-white py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-white/80 mb-4">
            <Link to="/" className="hover:text-white flex items-center gap-1">
              <Home className="h-3.5 w-3.5" />
              Início
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-white font-medium">Contato</span>
          </nav>
          <h1 className="text-3xl md:text-5xl font-bold mb-4">Fale com o Rancho Prado</h1>
          <p className="text-lg md:text-xl text-white/95 max-w-2xl">
            Tire dúvidas sobre reservas de ranchos, pacotes de pesca, parcerias comerciais ou
            informações sobre o Rio São Francisco em Três Marias/MG.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-green-600" />
                Atendimento via WhatsApp
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                Resposta rápida para consultar disponibilidade de ranchos, valores de diárias e
                pacotes de pesca personalizados.
              </p>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4 text-rio-blue" />
                <span>{horario}</span>
              </div>
              <Button asChild className="bg-green-600 hover:bg-green-700 text-white">
                <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Chamar no WhatsApp
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Canais Oficiais</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-rio-blue shrink-0" />
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground/80">Telefone</div>
                  <div className="font-medium text-foreground">{telefone}</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-rio-blue shrink-0" />
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground/80">E-mail</div>
                  <a href={`mailto:${email}`} className="font-medium text-foreground hover:underline">
                    {email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-rio-blue shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground/80">Localização</div>
                  <div className="font-medium text-foreground">
                    Três Marias — Rio São Francisco, Minas Gerais, Brasil
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default Contato;
