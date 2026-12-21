import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { FileText, ChevronRight, Home } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const TermosDeUso = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Termos de Uso | Rancho Prado</title>
        <meta
          name="description"
          content="Termos de Uso do portal Rancho Prado — informações sobre reservas de ranchos, pacotes de pesca, monitoramento da represa e conteúdo editorial."
        />
        <link rel="canonical" href="https://ranchoprado.com.br/termos-de-uso" />
      </Helmet>

      <Header />

      <section className="bg-rio-blue text-white py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-blue-100 mb-4">
            <Link to="/" className="hover:text-white flex items-center gap-1">
              <Home className="h-3.5 w-3.5" />
              Início
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-white font-medium">Termos de Uso</span>
          </nav>
          <div className="flex items-center gap-3 mb-3">
            <FileText className="h-9 w-9 text-sand-beige" />
            <h1 className="text-3xl md:text-4xl font-bold">Termos de Uso</h1>
          </div>
          <p className="text-blue-100">
            Condições gerais de utilização do portal Rancho Prado (ranchoprado.com.br).
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>1. Aceitação dos Termos</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Ao acessar e navegar no portal <strong>Rancho Prado</strong> (https://ranchoprado.com.br),
              você concorda com estes Termos de Uso e com a nossa{' '}
              <Link to="/politica-privacidade" className="text-rio-blue underline">
                Política de Privacidade
              </Link>.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Conteúdo Informativo e Dados em Tempo Real</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Os dados exibidos nas páginas de Nível da Represa de Três Marias, Calendário Lunar e
              Previsão do Tempo têm caráter informativo e são obtidos a partir de fontes públicas e
              meteorológicas. Recomendamos sempre verificar as condições locais de segurança e
              navegação antes de embarcar.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3. Reservas de Ranchos e Pacotes</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Valores, disponibilidade, regras de hospedagem e políticas de cancelamento dos ranchos e
              pacotes de pesca são confirmados diretamente no atendimento oficial antes da conclusão de
              qualquer reserva.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>4. Propriedade Intelectual e Publicidade</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Textos, fotografias, marcas e layout publicados neste portal são protegidos pela legislação
              brasileira de direitos autorais. O site pode exibir espaços patrocinados e anúncios do
              Google AdSense claramente identificados.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>5. Contato</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground leading-relaxed">
            <p>
              Em caso de dúvidas sobre estes termos, acesse nossa página de{' '}
              <Link to="/contato" className="text-rio-blue underline">
                Contato
              </Link>.
            </p>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default TermosDeUso;
