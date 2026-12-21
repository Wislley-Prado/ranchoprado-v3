import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any; isAdmin?: boolean }>;
  signUp: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function formatAuthError(rawMessage?: string): string {
  const msg = (rawMessage || '').toLowerCase();
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return 'Não foi possível conectar ao servidor Supabase. Verifique se o servidor está online.';
  }
  if (msg.includes('invalid login credentials')) {
    return 'Email ou senha incorretos.';
  }
  if (msg.includes('email_provider_disabled') || msg.includes('email logins are disabled')) {
    return 'Login por email desabilitado no Supabase.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email ainda não confirmado.';
  }
  return rawMessage || 'Erro ao fazer login.';
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const verifiedAdminUserIdRef = useRef<string | null>(null);
  const navigate = useNavigate();

  const checkAdminRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();

      if (error) {
        console.error('Error checking admin role:', error);
        return false;
      }

      return !!data;
    } catch (error) {
      console.error('Error in checkAdminRole:', error);
      return false;
    }
  };

  useEffect(() => {
    let mounted = true;

    const resolveSession = async (currentSession: Session | null) => {
      if (!mounted) return;

      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (!currentSession?.user) {
        verifiedAdminUserIdRef.current = null;
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      // Se o signIn acabou de confirmar admin para esse usuário, evita sobrescrever com estado intermediário
      if (verifiedAdminUserIdRef.current === currentSession.user.id) {
        setIsAdmin(true);
        setLoading(false);
        return;
      }

      setLoading(true);
      const adminStatus = await checkAdminRole(currentSession.user.id);
      if (!mounted) return;

      if (adminStatus) {
        verifiedAdminUserIdRef.current = currentSession.user.id;
      }
      setIsAdmin(adminStatus);
      setLoading(false);
    };

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        // Evita deadlocks do GoTrue rodando a checagem de role fora do callback síncrono
        setTimeout(() => {
          void resolveSession(currentSession);
        }, 0);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      void resolveSession(currentSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInViaAdminEndpoint = async (email: string, password: string) => {
    const response = await fetch('/api/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { error: new Error('Endpoint /api/admin-login indisponível neste ambiente') };
    }

    const payload = await response.json();
    if (!response.ok || !payload?.session?.access_token || !payload?.session?.refresh_token) {
      return { error: new Error(payload?.error || 'Falha na autenticação administrativa') };
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
      access_token: payload.session.access_token,
      refresh_token: payload.session.refresh_token,
    });

    if (sessionError || !sessionData.session) {
      return { error: sessionError || new Error('Não foi possível ativar a sessão administrativa') };
    }

    const activeUser = sessionData.user ?? payload.session.user ?? null;
    const adminConfirmed =
      Boolean(payload.isAdmin) ||
      (activeUser?.id ? await checkAdminRole(activeUser.id) : false);

    if (adminConfirmed && activeUser?.id) {
      verifiedAdminUserIdRef.current = activeUser.id;
    }

    setSession(sessionData.session);
    setUser(activeUser);
    setIsAdmin(adminConfirmed);
    setLoading(false);

    return { error: null, isAdmin: adminConfirmed };
  };

  const signIn = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();

    try {
      // 1. Tenta login padrão direto no Supabase
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (!error && data.session && data.user) {
        let adminStatus = await checkAdminRole(data.user.id);

        // Se autenticou mas ainda não consta na user_roles, tenta sincronizar via /api/admin-login
        if (!adminStatus) {
          try {
            const synced = await signInViaAdminEndpoint(cleanEmail, password);
            if (!synced.error && synced.isAdmin) {
              toast.success('Login administrativo realizado com sucesso!');
              return { error: null, isAdmin: true };
            }
          } catch {
            // Segue com o resultado padrão de checkAdminRole
          }
        }

        if (adminStatus) {
          verifiedAdminUserIdRef.current = data.user.id;
        }
        setSession(data.session);
        setUser(data.user);
        setIsAdmin(adminStatus);
        setLoading(false);

        if (adminStatus) {
          toast.success('Login realizado com sucesso!');
        }
        return { error: null, isAdmin: adminStatus };
      }

      // 2. Fallback para /api/admin-login (resolve email_provider_disabled ou conta admin não provisionada)
      let fallbackErrorMessage: string | undefined;
      try {
        const fallback = await signInViaAdminEndpoint(cleanEmail, password);
        if (!fallback.error) {
          toast.success('Login administrativo realizado com sucesso!');
          return { error: null, isAdmin: fallback.isAdmin };
        }
        if (
          fallback.error instanceof Error &&
          !fallback.error.message.includes('indisponível neste ambiente')
        ) {
          fallbackErrorMessage = fallback.error.message;
        }
      } catch (fallbackErr) {
        console.warn('Fallback /api/admin-login indisponível:', fallbackErr);
      }

      const friendlyError = formatAuthError(fallbackErrorMessage || error?.message);
      toast.error(friendlyError);
      return { error: error || new Error(friendlyError), isAdmin: false };
    } catch (error: any) {
      const friendlyError = formatAuthError(error?.message);
      toast.error(friendlyError);
      return { error, isAdmin: false };
    }
  };

  const signUp = async (email: string, password: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        toast.error(error.message);
        return { error };
      }

      toast.success('Cadastro realizado! Verifique seu email.');
      return { error: null };
    } catch (error: any) {
      toast.error('Erro ao criar conta');
      return { error };
    }
  };

  const signOut = async () => {
    try {
      verifiedAdminUserIdRef.current = null;
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
      setIsAdmin(false);
      toast.success('Logout realizado com sucesso!');
      navigate('/admin/login');
    } catch (error) {
      toast.error('Erro ao fazer logout');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAdmin,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
