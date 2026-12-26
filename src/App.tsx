import React, { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "@/components/ThemeProvider";
import { PWALifecycle } from "@/components/PWALifecycle";
import { DynamicFavicon } from "@/components/DynamicFavicon";
import { ScrollToTop } from "@/components/ScrollToTop";
import CookieConsent from "@/components/CookieConsent";
import TrackingScripts from "@/components/TrackingScripts";
import PageViewTracker from "@/components/PageViewTracker";
import { AuthProvider } from "@/contexts/AuthContext";
import { PrivateRoute } from "@/components/admin/PrivateRoute";
import { AdminLayout } from "@/components/admin/AdminLayout";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Lazy load - public secondary pages
const LiveStream = React.lazy(() => import("./pages/LiveStream"));
const Ranchos = React.lazy(() => import("./pages/Ranchos"));
const RanchoDetalhes = React.lazy(() => import("./pages/RanchoDetalhes"));
const NivelRepresa = React.lazy(() => import("./pages/NivelRepresa"));
const CalendarioLunar = React.lazy(() => import("./pages/CalendarioLunar"));
const PrevisaoTempo = React.lazy(() => import("./pages/PrevisaoTempo"));
const PackageVip = React.lazy(() => import("./pages/PackageVip"));
const PackageLuxo = React.lazy(() => import("./pages/PackageLuxo"));
const PackageDiamante = React.lazy(() => import("./pages/PackageDiamante"));
const PackagesIndex = React.lazy(() => import("./pages/PackagesIndex"));
const PackagesIndexDynamic = React.lazy(() => import("./pages/PackagesIndexDynamic"));
const PacoteDetalhes = React.lazy(() => import("./pages/PacoteDetalhes"));
const PrivacyPolicy = React.lazy(() => import("./pages/PrivacyPolicy"));
const TermosDeUso = React.lazy(() => import("./pages/TermosDeUso"));
const Sobre = React.lazy(() => import("./pages/Sobre"));
const Contato = React.lazy(() => import("./pages/Contato"));
const Blog = React.lazy(() => import("./pages/Blog"));
const BlogPost = React.lazy(() => import("./pages/BlogPost"));
const AutorPradoAqui = React.lazy(() => import("./pages/AutorPradoAqui"));

// Lazy load - admin pages
const AdminLogin = React.lazy(() => import("./pages/admin/Login"));
const AdminDashboard = React.lazy(() => import("./pages/admin/Dashboard"));
const AdminRanchos = React.lazy(() => import("./pages/admin/Ranchos"));
const RanchoNovo = React.lazy(() => import("./pages/admin/RanchoNovo"));
const RanchoEditar = React.lazy(() => import("./pages/admin/RanchoEditar"));
const AdminPacotes = React.lazy(() => import("./pages/admin/Pacotes"));
const PacoteNovo = React.lazy(() => import("./pages/admin/PacoteNovo"));
const PacoteEditar = React.lazy(() => import("./pages/admin/PacoteEditar"));
const PacoteAnalytics = React.lazy(() => import("./pages/admin/PacoteAnalytics"));
const AdminBlog = React.lazy(() => import("./pages/admin/Blog"));
const BlogNovo = React.lazy(() => import("./pages/admin/BlogNovo"));
const BlogEditar = React.lazy(() => import("./pages/admin/BlogEditar"));
const BlogAnalytics = React.lazy(() => import("./pages/admin/BlogAnalytics"));
const AdminConfiguracoes = React.lazy(() => import("./pages/admin/Configuracoes"));
const WhatsAppConfig = React.lazy(() => import("./pages/admin/WhatsAppConfig"));
const WhatsAppAnalytics = React.lazy(() => import("./pages/admin/WhatsAppAnalytics"));
const Ajuda = React.lazy(() => import("./pages/admin/Ajuda"));
const ConfiguracoesVideos = React.lazy(() => import("./pages/admin/ConfiguracoesVideos"));
const Anuncios = React.lazy(() => import("./pages/admin/Anuncios"));
const AnuncioNovo = React.lazy(() => import("./pages/admin/AnuncioNovo"));
const AnuncioEditar = React.lazy(() => import("./pages/admin/AnuncioEditar"));
const AdminAvaliacoes = React.lazy(() => import("./pages/admin/Avaliacoes"));
const EstatisticasAvaliacoes = React.lazy(() => import("./pages/admin/EstatisticasAvaliacoes"));
const AdminAnalytics = React.lazy(() => import("./pages/admin/Analytics"));
const FAQs = React.lazy(() => import("./pages/admin/FAQs"));
const FAQNovo = React.lazy(() => import("./pages/admin/FAQNovo"));
const FAQEditar = React.lazy(() => import("./pages/admin/FAQEditar"));
const Depoimentos = React.lazy(() => import("./pages/admin/Depoimentos"));
const DepoimentoNovo = React.lazy(() => import("./pages/admin/DepoimentoNovo"));
const DepoimentoEditar = React.lazy(() => import("./pages/admin/DepoimentoEditar"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15 * 60 * 1000,
      cacheTime: 60 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      retry: 1,
    },
  },
});

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
  </div>
);

const App = () => {
  return (
    <HelmetProvider>
      <Helmet>
        <title>Rancho Prado | Pesca e Ranchos em Três Marias/MG</title>
        <meta
          name="description"
          content="Ranchos exclusivos, pacotes de pesca no Rio São Francisco, nível da Represa de Três Marias e guias locais em MG. Planeje e reserve sua pescaria!"
        />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Rancho Prado | Rio São Francisco ao Vivo" />
        <meta
          property="og:description"
          content="Sua experiência de pesca no Rio São Francisco começa no Rancho Prado! Ranchos exclusivos e pacotes personalizados em Três Marias/MG."
        />
        <meta property="og:image" content="https://ranchoprado.com.br/og-image.png" />
        <meta property="og:url" content="https://ranchoprado.com.br/" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Rancho Prado | Rio São Francisco ao Vivo" />
        <meta name="twitter:image" content="https://ranchoprado.com.br/og-image.png" />
      </Helmet>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <PWALifecycle />
            <DynamicFavicon />
            <BrowserRouter>
            <ScrollToTop />
            <PageViewTracker />
            <AuthProvider>
              <TrackingScripts />
              <Suspense fallback={<PageFallback />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Index />} />
                <Route path="/live" element={<LiveStream />} />
                <Route path="/ranchos" element={<Ranchos />} />
                <Route path="/rancho/:slug" element={<RanchoDetalhes />} />
                <Route path="/nivel-da-represa" element={<NivelRepresa />} />
                <Route path="/represa" element={<Navigate to="/nivel-da-represa" replace />} />
                <Route path="/calendario-lunar" element={<CalendarioLunar />} />
                <Route path="/lua-de-hoje" element={<Navigate to="/calendario-lunar" replace />} />
                <Route path="/previsao-do-tempo" element={<PrevisaoTempo />} />
                <Route path="/clima" element={<Navigate to="/previsao-do-tempo" replace />} />
                <Route path="/tempo" element={<Navigate to="/previsao-do-tempo" replace />} />
                <Route path="/pacotes" element={<PackagesIndexDynamic />} />
                <Route path="/pacote/:slug" element={<PacoteDetalhes />} />
                <Route path="/pacotes-estaticos" element={<PackagesIndex />} />
                <Route path="/pacote/vip" element={<PackageVip />} />
                <Route path="/pacote/luxo" element={<PackageLuxo />} />
                <Route path="/pacote/diamante" element={<PackageDiamante />} />
                <Route path="/politica-privacidade" element={<PrivacyPolicy />} />
                <Route path="/termos-de-uso" element={<TermosDeUso />} />
                <Route path="/sobre" element={<Sobre />} />
                <Route path="/contato" element={<Contato />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/autor/prado-aqui" element={<AutorPradoAqui />} />
                <Route path="/autor" element={<Navigate to="/autor/prado-aqui" replace />} />
                <Route path="/prado-aqui" element={<Navigate to="/autor/prado-aqui" replace />} />
                <Route path="/pacote-vip" element={<PackageVip />} />

                {/* Legacy Google Sites Redirects (preservam autoridade SEO / 0 erros 404) */}
                <Route path="/rancho-três-marias" element={<Navigate to="/" replace />} />
                <Route path="/rancho-tres-marias" element={<Navigate to="/" replace />} />
                <Route path="/rancho-três-marias/bem-vindo" element={<Navigate to="/" replace />} />
                <Route path="/rancho-tres-marias/bem-vindo" element={<Navigate to="/" replace />} />
                <Route path="/rancho-três-marias/blog" element={<Navigate to="/blog" replace />} />
                <Route path="/rancho-tres-marias/blog" element={<Navigate to="/blog" replace />} />
                <Route path="/rancho-três-marias/tempo-e-clima-três-marias" element={<Navigate to="/previsao-do-tempo" replace />} />
                <Route path="/rancho-três-marias/politica-de-privacidade" element={<Navigate to="/politica-privacidade" replace />} />
                <Route path="/rancho-três-marias/politica-de-privacidade/termo-de-uso" element={<Navigate to="/termos-de-uso" replace />} />
                <Route path="/rancho-três-marias/rancho-beira-rio-5" element={<Navigate to="/rancho/Rancho-Beira-Rio-5" replace />} />
                <Route path="/rancho-três-marias/blog/aldeia-dos-dourados" element={<Navigate to="/rancho/rancho-aldeia-dos-dourados" replace />} />
                <Route path="/rancho-três-marias/o-rancho-prado-melhor-custo-beneficio" element={<Navigate to="/ranchos" replace />} />
                <Route path="/rancho-três-marias/rancho-na-beira-do-rio" element={<Navigate to="/ranchos" replace />} />
                <Route path="/rancho-três-marias/rancho-três-marias-escadinha_1" element={<Navigate to="/ranchos" replace />} />
                <Route path="/rancho-três-marias/blog/ranchos-exclusivos" element={<Navigate to="/ranchos" replace />} />
                <Route path="/rancho-três-marias/blog/rancho-em-três-marias-na-beira-do-rios" element={<Navigate to="/ranchos" replace />} />
                <Route path="/rancho-três-marias/blog/aluguel-temporada-tres-marias" element={<Navigate to="/ranchos" replace />} />
                <Route path="/rancho-três-marias/blog/ponto-turísticos" element={<Navigate to="/blog?categoria=Pontos%20Tur%C3%ADsticos" replace />} />
                <Route path="/rancho-tres-marias/blog/ponto-turisticos" element={<Navigate to="/blog?categoria=Pontos%20Tur%C3%ADsticos" replace />} />

                {/* Legacy Google Sites Exact Article Routes (mantêm a URL exata indexada no Google) */}
                <Route path="/rancho-três-marias/blog/ponto-turísticos/:slug" element={<BlogPost />} />
                <Route path="/rancho-três-marias/blog/ponto-turisticos/:slug" element={<BlogPost />} />
                <Route path="/rancho-tres-marias/blog/ponto-turisticos/:slug" element={<BlogPost />} />
                <Route path="/rancho-três-marias/blog/:slug" element={<BlogPost />} />
                <Route path="/rancho-tres-marias/blog/:slug" element={<BlogPost />} />
                <Route path="/rancho-três-marias/:slug" element={<BlogPost />} />
                <Route path="/rancho-tres-marias/:slug" element={<BlogPost />} />
                
                {/* Admin Routes */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route 
                  path="/admin" 
                  element={
                    <PrivateRoute>
                      <AdminLayout />
                    </PrivateRoute>
                  }
                >
                  <Route index element={<AdminDashboard />} />
                  <Route path="ranchos" element={<AdminRanchos />} />
                  <Route path="ranchos/novo" element={<RanchoNovo />} />
                  <Route path="ranchos/editar/:id" element={<RanchoEditar />} />
                  <Route path="pacotes" element={<AdminPacotes />} />
                  <Route path="pacotes/novo" element={<PacoteNovo />} />
                  <Route path="pacotes/:id/editar" element={<PacoteEditar />} />
                  <Route path="pacotes/analytics" element={<PacoteAnalytics />} />
                  <Route path="avaliacoes" element={<AdminAvaliacoes />} />
                  <Route path="estatisticas-avaliacoes" element={<EstatisticasAvaliacoes />} />
                  <Route path="analytics" element={<AdminAnalytics />} />
                  <Route path="blog" element={<AdminBlog />} />
                  <Route path="blog/novo" element={<BlogNovo />} />
                  <Route path="blog/editar/:id" element={<BlogEditar />} />
                  <Route path="blog/analytics" element={<BlogAnalytics />} />
                  <Route path="faqs" element={<FAQs />} />
                  <Route path="faqs/novo" element={<FAQNovo />} />
                  <Route path="faqs/editar/:id" element={<FAQEditar />} />
                  <Route path="depoimentos" element={<Depoimentos />} />
                  <Route path="depoimentos/novo" element={<DepoimentoNovo />} />
                  <Route path="depoimentos/editar/:id" element={<DepoimentoEditar />} />
                  <Route path="anuncios" element={<Anuncios />} />
                  <Route path="anuncios/novo" element={<AnuncioNovo />} />
                  <Route path="anuncios/editar/:id" element={<AnuncioEditar />} />
                  <Route path="configuracoes" element={<AdminConfiguracoes />} />
                  <Route path="whatsapp-config" element={<WhatsAppConfig />} />
                  <Route path="whatsapp-analytics" element={<WhatsAppAnalytics />} />
                  <Route path="videos" element={<ConfiguracoesVideos />} />
                  <Route path="ajuda" element={<Ajuda />} />
                </Route>
                
                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
              <CookieConsent />
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
    </HelmetProvider>
  );
};

export default App;