import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronRight, Home, Fish, Droplets, MapPin, ShieldCheck } from 'lucide-react';

const Sobre = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Sobre o Rancho Prado | Pesca e Turismo em Três Marias/MG</title>
        <meta
          name="description"
          content="Conheça o Rancho Prado: portal especializado em ranchos para aluguel, pacotes de pesca esportiva, nível da Represa de Três Marias e guias do Rio São Francisco."
        />
        <link rel="canonical" href="https://ranchoprado.com.br/sobre" />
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
            <span className="text-white font-medium">Sobre Nós</span>
          </nav>
          <h1 className="text-3xl md:text-5xl font-bold mb-4">Sobre o Rancho Prado</h1>
          <p className="text-lg md:text-xl text-white/95 max-w-3xl">
            Conectando pescadores e famílias às melhores experiências no Rio São Francisco e na
            Represa de Três Marias/MG.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="prose prose-lg max-w-none text-muted-foreground space-y-4">
          <p className="leading-relaxed">
            O <strong>Rancho Prado</strong> nasceu com a missão de facilitar a vida de quem ama a pesca
            esportiva e o ecoturismo na região de <strong>Três Marias, Minas Gerais</strong>. Reunimos
            em um só lugar hospedagem em ranchos selecionados, pacotes completos com barco e piloteiro
            experiente e informações diárias essenciais para o pescador.
          </p>
          <p className="leading-relaxed">
            Nosso compromisso é oferecer dados confiáveis e atualizados sobre o{' '}
            <Link to="/nivel-da-represa" className="text-rio-blue font-medium underline">
              nível da Represa de Três Marias
            </Link>
            , o{' '}
            <Link to="/calendario-lunar" className="text-rio-blue font-medium underline">
              calendário lunar
            </Link>
            , a{' '}
            <Link to="/previsao-do-tempo" className="text-rio-blue font-medium underline">
              previsão do tempo local
            </Link>{' '}
            e artigos práticos no nosso{' '}
            <Link to="/blog" className="text-rio-blue font-medium underline">
              blog de pesca
            </Link>
            , incentivando sempre a pesca consciente e a preservação do Velho Chico.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5 space-y-2">
              <MapPin className="h-7 w-7 text-rio-blue" />
              <h2 className="font-semibold text-foreground">Três Marias/MG</h2>
              <p className="text-sm text-muted-foreground">
                Atuação focada no Rio São Francisco e reservatório de Três Marias.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 space-y-2">
              <Fish className="h-7 w-7 text-water-green" />
              <h2 className="font-semibold text-foreground">Pesca Esportiva</h2>
              <p className="text-sm text-muted-foreground">
                Dicas, equipamentos e apoio à preservação das espécies nativas.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 space-y-2">
              <Droplets className="h-7 w-7 text-sky-600" />
              <h2 className="font-semibold text-foreground">Dados Atualizados</h2>
              <p className="text-sm text-muted-foreground">
                Monitoramento diário de volume útil, vazão, lua e meteorologia.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 space-y-2">
              <ShieldCheck className="h-7 w-7 text-sunset-orange" />
              <h2 className="font-semibold text-foreground">Atendimento Direto</h2>
              <p className="text-sm text-muted-foreground">
                Suporte humano via WhatsApp e e-mail para planejar sua viagem.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild className="bg-rio-blue hover:bg-rio-blue/90">
            <Link to="/ranchos">Ver Ranchos Disponíveis</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/contato">Falar Conosco</Link>
          </Button>
        </div>
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default Sobre;
