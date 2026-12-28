// api/admin-login.js - Autenticação administrativa segura via GoTrue Admin API (Vercel Edge Runtime)
export const config = {
  runtime: 'edge',
};

const rawUrl = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_URL =
  rawUrl && !rawUrl.includes('elteoovghevwrefykkyh')
    ? rawUrl.replace(/\/+$/, '')
    : 'https://ranchoprado.vendopro.com.br';

const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJyb2xlIjogImFub24iLAogICJpc3MiOiAic3VwYWJhc2UiLAogICJpYXQiOiAxNzE1MDUwODAwLAogICJleHAiOiAxODcyODE3MjAwCn0.0if6RmuwClXzN1FBo0qE4a8TNRrKEuVMPDC4PVK9O2A';

const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminAccounts() {
  const accounts = [];
  if (process.env.ADMIN_PASSWORD_1) {
    accounts.push({
      email: (process.env.ADMIN_EMAIL_1 || 'wislleyprado@gmail.com').trim().toLowerCase(),
      password: process.env.ADMIN_PASSWORD_1,
    });
  }
  if (process.env.ADMIN_PASSWORD_2) {
    accounts.push({
      email: (process.env.ADMIN_EMAIL_2 || 'wislleyprado7@gmail.com').trim().toLowerCase(),
      password: process.env.ADMIN_PASSWORD_2,
    });
  }
  return accounts;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: CORS_HEADERS,
  });
}

function getServiceHeaders() {
  return {
    apikey: SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    'Content-Type': 'application/json',
  };
}

async function ensureAdminRole(userId) {
  const checkRes = await fetch(
    `${SUPABASE_URL}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(userId)}&role=eq.admin&select=role`,
    { headers: getServiceHeaders() }
  );

  if (checkRes.ok) {
    const rows = await checkRes.json();
    if (Array.isArray(rows) && rows.length > 0) {
      return true;
    }
  }

  const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/user_roles`, {
    method: 'POST',
    headers: {
      ...getServiceHeaders(),
      Prefer: 'resolution=ignore-duplicates,return=minimal',
    },
    body: JSON.stringify({ user_id: userId, role: 'admin' }),
  });

  return insertRes.ok;
}

async function checkAdminRole(userId) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(userId)}&role=eq.admin&select=role`,
    { headers: getServiceHeaders() }
  );
  if (!res.ok) return false;
  const rows = await res.json();
  return Array.isArray(rows) && rows.length > 0;
}

async function findOrCreateAdminUser(email, password) {
  const listRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=100`, {
    headers: getServiceHeaders(),
  });

  if (listRes.ok) {
    const listData = await listRes.json();
    const existing = listData?.users?.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    );

    if (existing) {
      // Garantir que o email esteja confirmado e senha sincronizada
      if (!existing.email_confirmed_at) {
        await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${existing.id}`, {
          method: 'PUT',
          headers: getServiceHeaders(),
          body: JSON.stringify({
            password,
            email_confirm: true,
          }),
        });
      }
      return existing;
    }
  }

  const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: getServiceHeaders(),
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: 'admin' },
    }),
  });

  if (!createRes.ok) {
    const errBody = await createRes.text();
    if (createRes.status === 422 || errBody.includes('email_exists')) {
      return null;
    }
    throw new Error(`Erro ao criar usuário admin no Supabase: ${errBody}`);
  }

  return await createRes.json();
}

async function createFreshSessionViaAdminApi(email) {
  const linkRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, {
    method: 'POST',
    headers: getServiceHeaders(),
    body: JSON.stringify({
      type: 'magiclink',
      email,
    }),
  });

  const linkData = await linkRes.json();
  if (!linkRes.ok) {
    throw new Error(
      linkData?.msg || linkData?.message || linkData?.error_description || 'Falha ao gerar sessão admin'
    );
  }

  const hashedToken = linkData?.hashed_token || linkData?.properties?.hashed_token;
  const emailOtp = linkData?.email_otp || linkData?.properties?.email_otp;

  // Tenta verificar via token_hash (padrão GoTrue v2)
  if (hashedToken) {
    const verifyRes = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'magiclink',
        token_hash: hashedToken,
      }),
    });

    const verifyData = await verifyRes.json();
    if (verifyRes.ok && verifyData?.access_token && verifyData?.refresh_token) {
      return verifyData;
    }
  }

  // Fallback via email + OTP
  if (emailOtp) {
    const verifyOtpRes = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'magiclink',
        email,
        token: emailOtp,
      }),
    });

    const verifyOtpData = await verifyOtpRes.json();
    if (verifyOtpRes.ok && verifyOtpData?.access_token && verifyOtpData?.refresh_token) {
      return verifyOtpData;
    }

    throw new Error(
      verifyOtpData?.msg ||
        verifyOtpData?.message ||
        verifyOtpData?.error_description ||
        'Falha ao validar sessão OTP no Supabase'
    );
  }

  throw new Error('Supabase não retornou token de sessão válido');
}

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Corpo da requisição inválido' }, 400);
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email || !password) {
    return jsonResponse({ error: 'Email e senha são obrigatórios' }, 400);
  }

  if (!SUPABASE_SERVICE_KEY) {
    return jsonResponse({ error: 'SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.' }, 500);
  }

  const adminAccounts = getAdminAccounts();
  const matchedKnownAdmin = adminAccounts.find(
    (acc) => acc.email === email && acc.password === password
  );

  try {
    // 1. Tenta autenticação padrão com email/senha no Supabase
    const passwordRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    const passwordData = await passwordRes.json().catch(() => ({}));

    if (passwordRes.ok && passwordData?.access_token && passwordData?.refresh_token) {
      const userId = passwordData?.user?.id;
      let isAdmin = false;

      if (userId) {
        isAdmin = matchedKnownAdmin
          ? await ensureAdminRole(userId)
          : await checkAdminRole(userId);
      }

      return jsonResponse({
        session: {
          access_token: passwordData.access_token,
          refresh_token: passwordData.refresh_token,
          user: passwordData.user,
        },
        isAdmin,
      });
    }

    // 2. Se não for uma conta administrativa conhecida, retorna erro de credenciais inválidas
    if (!matchedKnownAdmin) {
      const rawMsg =
        passwordData?.error_description ||
        passwordData?.msg ||
        passwordData?.message ||
        '';
      const isEmailDisabled =
        rawMsg.toLowerCase().includes('email logins are disabled') ||
        rawMsg.toLowerCase().includes('email_provider_disabled');
      const message = isEmailDisabled
        ? 'Email ou senha inválidos'
        : rawMsg || 'Email ou senha inválidos';
      return jsonResponse({ error: message }, 401);
    }

    // 3. Para conta administrativa validada: gera sessão diretamente via generate_link + verify
    // Evita GET /auth/v1/admin/users quando o usuário já existe no Supabase
    let freshSession;
    try {
      freshSession = await createFreshSessionViaAdminApi(email);
    } catch (firstErr) {
      const firstMsg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
      const maybeNotFound =
        firstMsg.includes('not found') ||
        firstMsg.includes('no rows') ||
        firstMsg.includes('does not exist');

      if (!maybeNotFound) {
        throw firstErr;
      }

      const adminUser = await findOrCreateAdminUser(email, password);
      if (adminUser?.id) {
        await ensureAdminRole(adminUser.id);
      }
      freshSession = await createFreshSessionViaAdminApi(email);
    }

    if (freshSession?.user?.id) {
      await ensureAdminRole(freshSession.user.id);
    }

    return jsonResponse({
      session: {
        access_token: freshSession.access_token,
        refresh_token: freshSession.refresh_token,
        user: freshSession.user,
      },
      isAdmin: true,
    });
  } catch (err) {
    console.error('[admin-login] Erro:', err);
    return jsonResponse(
      {
        error:
          err instanceof Error
            ? `Não foi possível autenticar no Supabase (${SUPABASE_URL}): ${err.message}`
            : 'Erro interno ao autenticar',
      },
      502
    );
  }
}
