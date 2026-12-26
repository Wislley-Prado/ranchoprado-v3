import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Instagram, Youtube, Download, ShieldCheck, Lock } from 'lucide-react';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { usePWALifecycle } from '@/hooks/usePWALifecycle';

const Footer = () => {
  const { data: settings } = useSiteSettings();
  const { isInstallable, isInstalled, canInstallNatively, installApp } = usePWALifecycle();

  return <footer className="bg-gray-900 text-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Logo and Description */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <img
                key={settings?.logo_url || '/logo-rancho-prado.png'}
                src={settings?.logo_url || '/logo-rancho-prado.png'}
                alt="Rancho Prado"
                onError={(e) => {
                  if (!e.currentTarget.dataset.fallbackApplied) {
                    e.currentTarget.dataset.fallbackApplied = '1';
                    e.currentTarget.src = '/logo-rancho-prado.png';
                  }
                }}
                className="h-12 w-12 object-contain drop-shadow-lg hover:scale-105 transition-transform duration-300"
              />
              <div>
                <h3 className="text-xl font-bold">Rancho Prado</h3>
                <p className="text-sm text-gray-400">Rio São Francisco</p>
              </div>
            </div>
            <p className="text-gray-300 text-sm">
              Sua experiência de pesca no Rio São Francisco começa aqui. 
              Oferecemos os melhores ranchos e pacotes para uma pescaria inesquecível.
            </p>
          </div>

          {/* Navigation Links */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Navegação</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/"
                  className="text-gray-300 hover:text-sunset-orange transition-colors"
                >
                  Início
                </Link>
              </li>
              <li>
                <Link
                  to="/ranchos"
                  className="text-gray-300 hover:text-sunset-orange transition-colors"
                >
                  Ranchos
                </Link>
              </li>
              <li>
                <Link
                  to="/nivel-da-represa"
                  className="text-gray-300 hover:text-sunset-orange transition-colors"
                >
                  Nível da Represa
                </Link>
              </li>
              <li>
                <Link
                  to="/calendario-lunar"
                  className="text-gray-300 hover:text-sunset-orange transition-colors"
                >
                  Calendário Lunar
                </Link>
              </li>
              <li>
                <Link
                  to="/previsao-do-tempo"
                  className="text-gray-300 hover:text-sunset-orange transition-colors"
                >
                  Previsão do Tempo
                </Link>
              </li>
              <li>
                <Link
                  to="/pacotes"
                  className="text-gray-300 hover:text-sunset-orange transition-colors"
                >
                  Pacotes
                </Link>
              </li>
              <li>
                <Link
                  to="/blog"
                  className="text-gray-300 hover:text-sunset-orange transition-colors"
                >
                  Blog
                </Link>
              </li>
              {settings?.youtube_live_url && (
                <li>
                  <Link
                    to="/live"
                    className="text-gray-300 hover:text-sunset-orange transition-colors"
                  >
                    Transmissão Ao Vivo
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Contato</h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-center space-x-2">
                <Phone className="h-4 w-4 text-sunset-orange" />
                <span className="text-gray-300">{settings?.telefone_contato || '(38) 98832-0108'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="h-4 w-4 text-sunset-orange" />
                <span className="text-gray-300">{settings?.email_contato || 'contato@ranchoprado.com.br'}</span>
              </div>
              <div className="flex items-start space-x-2">
                <MapPin className="h-4 w-4 text-sunset-orange mt-0.5" />
                <span className="text-gray-300">
                  Rio São Francisco<br />
                  Minas Gerais, Brasil
                </span>
              </div>
            </div>
          </div>

          {/* Social Media */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Redes Sociais</h4>
            <div className="flex space-x-4">
              {settings?.facebook_url && (
                <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-sunset-orange transition-colors" aria-label="Facebook">
                  <Facebook className="h-6 w-6" />
                </a>
              )}
              {settings?.instagram_url && (
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-sunset-orange transition-colors" aria-label="Instagram">
                  <Instagram className="h-6 w-6" />
                </a>
              )}
              {settings?.youtube_url && (
                <a href={settings.youtube_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-sunset-orange transition-colors" aria-label="YouTube">
                  <Youtube className="h-6 w-6" />
                </a>
              )}
              {settings?.tiktok_url && (
                <a href={settings.tiktok_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-sunset-orange transition-colors" aria-label="TikTok">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z"/>
                  </svg>
                </a>
              )}
              {settings?.twitter_url && (
                <a href={settings.twitter_url} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-sunset-orange transition-colors" aria-label="X (Twitter)">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </a>
              )}
              {/* Fallback se nenhuma rede estiver configurada */}
              {!settings?.facebook_url && !settings?.instagram_url && !settings?.youtube_url && !settings?.tiktok_url && !settings?.twitter_url && (
                <span className="text-gray-500 text-sm">Nenhuma rede social configurada</span>
              )}
            </div>
            {/* Botão Instalar App - só aparece quando possível */}
            {isInstallable && !isInstalled && canInstallNatively && (
              <button
                onClick={() => installApp()}
                className="mt-4 flex items-center gap-2 text-sm text-gray-300 hover:text-sunset-orange transition-colors bg-transparent border border-gray-700 rounded-lg px-4 py-2"
              >
                <Download className="h-4 w-4" />
                Instalar App
              </button>
            )}
          </div>
        </div>

        {/* Selos de Segurança Conectados */}
        <div className="border-t border-gray-800 mt-10 pt-6 pb-2">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs uppercase tracking-wider text-gray-400 font-semibold">
              Navegação e Reservas Protegidas
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {/* Google Site Seguro — conectado ao Google Safe Browsing */}
              <a
                href="https://transparencyreport.google.com/safe-browsing/search?url=https%3A%2F%2Franchoprado.com.br"
                target="_blank"
                rel="noopener noreferrer"
                title="Verificar status de segurança no Google Safe Browsing"
                className="inline-flex items-center gap-2.5 bg-white hover:bg-gray-50 text-gray-800 rounded-lg px-3.5 py-2 shadow-sm transition-transform hover:scale-[1.02]"
              >
                <span className="flex items-center justify-center w-8 h-8 rounded-md bg-emerald-500 text-white shadow-inner flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div className="leading-tight text-left">
                  <div className="text-[15px] font-bold tracking-tight leading-none">
                    <span style={{ color: '#4285F4' }}>G</span>
                    <span style={{ color: '#EA4335' }}>o</span>
                    <span style={{ color: '#FBBC05' }}>o</span>
                    <span style={{ color: '#4285F4' }}>g</span>
                    <span style={{ color: '#34A853' }}>l</span>
                    <span style={{ color: '#EA4335' }}>e</span>
                  </div>
                  <div className="text-[10px] font-bold tracking-wider text-gray-600 uppercase mt-0.5">
                    Site Seguro
                  </div>
                </div>
              </a>

              {/* Certificado SSL / Conexão 100% Segura */}
              <div
                title="Conexão criptografada via Certificado SSL/TLS (HTTPS)"
                className="inline-flex items-center gap-2.5 bg-white text-gray-800 rounded-lg px-3.5 py-2 shadow-sm"
              >
                <span className="flex items-center justify-center w-8 h-8 rounded-md bg-gray-900 text-emerald-400 flex-shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <div className="leading-tight text-left">
                  <div className="text-[11px] font-extrabold tracking-wide text-gray-900 uppercase leading-none">
                    Site 100% Seguro
                  </div>
                  <div className="text-[10px] font-semibold text-emerald-700 uppercase mt-1 leading-none">
                    Certificado SSL • HTTPS
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 mt-6 pt-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-sm text-gray-400">
              {settings?.copyright_text || '© 2026 Rancho Prado. Todos os direitos reservados.'}
            </div>
            <div className="flex flex-wrap justify-center md:justify-end space-x-6 text-sm">
              <Link to="/sobre" className="text-gray-300 hover:text-sunset-orange transition-colors">
                Sobre Nós
              </Link>
              <Link to="/autor/prado-aqui" className="text-gray-300 hover:text-sunset-orange transition-colors">
                Prado Aqui
              </Link>
              <Link to="/contato" className="text-gray-300 hover:text-sunset-orange transition-colors">
                Contato
              </Link>
              <Link to="/politica-privacidade" className="text-gray-300 hover:text-sunset-orange transition-colors">
                Política de Privacidade
              </Link>
              <Link to="/termos-de-uso" className="text-gray-300 hover:text-sunset-orange transition-colors">
                Termos de Uso
              </Link>
              <a href="#cookies" className="text-gray-300 hover:text-sunset-orange transition-colors" onClick={e => {
              e.preventDefault();
              // Reset cookie consent to show banner again
              localStorage.removeItem('cookie-consent');
              window.location.reload();
            }}>
                Configurar Cookies
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>;
};
export default Footer;