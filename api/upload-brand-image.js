// api/upload-brand-image.js - Upload autenticado de imagens de marca (logo, favicon, banners)
// Garante bucket público e contorna restrições de RLS no Storage (Vercel Edge Runtime)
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

const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJyb2xlIjogInNlcnZpY2Vfcm9sZSIsCiAgImlzcyI6ICJzdXBhYmFzZSIsCiAgImlhdCI6IDE3MTUwNTA4MDAsCiAgImV4cCI6IDE4NzI4MTcyMDAKfQ.O5VK2jG17UYT_PHvXJQV--DGaYPOuAgigi0RRhfJrj0';

const SETTINGS_ID = '00000000-0000-0000-0000-000000000001';

const ALLOWED_FIELDS = new Set([
  'logo_url',
  'favicon_url',
  'og_image_url',
  'pwa_icon_url',
  'banner_blog_url',
  'banner_ranchos_url',
  'banner_pacotes_url',
  'autor_avatar_url',
]);

const ALLOWED_BUCKETS = new Set(['configuracoes']);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: CORS_HEADERS,
  });
}

function getServiceHeaders(extra = {}) {
  return {
    apikey: SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    ...extra,
  };
}

async function verifyAdminCaller(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, error: 'Sessão não informada. Faça login novamente.' };
  }

  const token = authHeader.slice(7).trim();
  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!userRes.ok) {
    return { ok: false, error: 'Sessão inválida ou expirada. Faça login novamente.' };
  }

  const user = await userRes.json();
  if (!user?.id) {
    return { ok: false, error: 'Usuário não identificado.' };
  }

  const roleRes = await fetch(
    `${SUPABASE_URL}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(user.id)}&role=eq.admin&select=role`,
    { headers: getServiceHeaders() }
  );

  if (!roleRes.ok) {
    return { ok: false, error: 'Não foi possível verificar permissão de administrador.' };
  }

  const roles = await roleRes.json();
  if (!Array.isArray(roles) || roles.length === 0) {
    return { ok: false, error: 'Apenas administradores podem alterar imagens do site.' };
  }

  return { ok: true, user };
}

async function ensurePublicBucket(bucket) {
  const getRes = await fetch(`${SUPABASE_URL}/storage/v1/bucket/${encodeURIComponent(bucket)}`, {
    headers: getServiceHeaders(),
  });

  if (getRes.ok) {
    const info = await getRes.json().catch(() => null);
    if (info && info.public !== true) {
      await fetch(`${SUPABASE_URL}/storage/v1/bucket/${encodeURIComponent(bucket)}`, {
        method: 'PUT',
        headers: getServiceHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ id: bucket, name: bucket, public: true }),
      });
    }
    return;
  }

  await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
    method: 'POST',
    headers: getServiceHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ id: bucket, name: bucket, public: true }),
  });
}

async function removeOldStorageFile(bucket, oldUrl) {
  if (!oldUrl || typeof oldUrl !== 'string') return;
  try {
    const urlWithoutParams = oldUrl.split('?')[0];
    const oldFileName = urlWithoutParams.substring(urlWithoutParams.lastIndexOf('/') + 1);
    if (oldFileName && !oldFileName.includes('placeholder')) {
      await fetch(`${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(bucket)}`, {
        method: 'DELETE',
        headers: getServiceHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prefixes: [oldFileName] }),
      });
    }
  } catch {
    // Remoção de arquivo antigo não deve bloquear novo upload
  }
}

async function saveBrandField(field, value) {
  const patchRes = await fetch(
    `${SUPABASE_URL}/rest/v1/site_settings?on_conflict=id`,
    {
      method: 'POST',
      headers: getServiceHeaders({
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      }),
      body: JSON.stringify({ id: SETTINGS_ID, [field]: value }),
    }
  );

  if (patchRes.ok) {
    const savedRows = await patchRes.json().catch(() => []);
    if (Array.isArray(savedRows) && savedRows.length > 0) {
      return { ok: true };
    }
  }

  const errText = patchRes.ok ? 'Nenhum registro atualizado em site_settings.' : await patchRes.text();

  // Fallback quando o PostgREST ainda está com schema cache antigo (PGRST204):
  // grava em public.configuracoes e o trigger no Postgres sincroniza public.site_settings imediatamente
  if (errText.includes('PGRST204') || errText.includes('schema cache')) {
    const updRes = await fetch(
      `${SUPABASE_URL}/rest/v1/configuracoes?chave=eq.${encodeURIComponent(field)}`,
      {
        method: 'PATCH',
        headers: getServiceHeaders({
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }),
        body: JSON.stringify({ valor: value, tipo: 'brand_image' }),
      }
    );

    if (updRes.ok) {
      const updated = await updRes.json().catch(() => []);
      if (Array.isArray(updated) && updated.length > 0) {
        return { ok: true };
      }
    }

    const insRes = await fetch(`${SUPABASE_URL}/rest/v1/configuracoes`, {
      method: 'POST',
      headers: getServiceHeaders({
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify({ chave: field, valor: value, tipo: 'brand_image' }),
    });

    if (insRes.ok) {
      return { ok: true };
    }

    const insErr = await insRes.text();
    return { ok: false, error: `Erro ao sincronizar "${field}" via configuracoes: ${insErr}` };
  }

  return { ok: false, error: errText };
}

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authCheck = await verifyAdminCaller(req.headers.get('authorization'));
    if (!authCheck.ok) {
      return jsonResponse({ error: authCheck.error }, 401);
    }

    const formData = await req.formData();
    const action = String(formData.get('action') || 'upload');
    const bucket = String(formData.get('bucket') || 'configuracoes');
    const field = String(formData.get('field') || '');
    const oldUrl = String(formData.get('oldUrl') || '');

    if (!ALLOWED_BUCKETS.has(bucket)) {
      return jsonResponse({ error: `Bucket não permitido: ${bucket}` }, 400);
    }
    if (!ALLOWED_FIELDS.has(field)) {
      return jsonResponse({ error: `Campo não permitido: ${field}` }, 400);
    }

    if (action === 'remove') {
      await removeOldStorageFile(bucket, oldUrl);
      const saveRes = await saveBrandField(field, null);
      if (!saveRes.ok) {
        return jsonResponse({ error: `Erro ao limpar campo ${field}: ${saveRes.error}` }, 500);
      }

      return jsonResponse({ ok: true });
    }

    const file = formData.get('file');
    const pathPrefix = String(formData.get('path') || field).replace(/[^a-zA-Z0-9_-]/g, '');
    const contentType = String(formData.get('contentType') || file?.type || 'image/png');
    const ext = String(formData.get('ext') || 'png').replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'png';

    if (!file || typeof file.arrayBuffer !== 'function') {
      return jsonResponse({ error: 'Arquivo de imagem não recebido.' }, 400);
    }

    await ensurePublicBucket(bucket);

    const fileName = `${pathPrefix}-${Date.now()}.${ext}`;
    const bytes = await file.arrayBuffer();

    const uploadRes = await fetch(
      `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(fileName)}`,
      {
        method: 'POST',
        headers: getServiceHeaders({
          'Content-Type': contentType,
          'cache-control': '3600',
          'x-upsert': 'true',
        }),
        body: bytes,
      }
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return jsonResponse({ error: `Erro no Storage (${uploadRes.status}): ${errText}` }, 500);
    }

    await removeOldStorageFile(bucket, oldUrl);

    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${fileName}?t=${Date.now()}`;

    const saveRes = await saveBrandField(field, publicUrl);
    if (!saveRes.ok) {
      return jsonResponse(
        { error: `Imagem enviada, mas erro ao salvar coluna "${field}" em site_settings: ${saveRes.error}` },
        500
      );
    }

    return jsonResponse({ publicUrl });
  } catch (err) {
    console.error('[upload-brand-image] Erro:', err);
    return jsonResponse(
      {
        error: err instanceof Error ? err.message : 'Erro interno ao enviar imagem',
      },
      500
    );
  }
}
