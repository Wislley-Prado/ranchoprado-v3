/**
 * Script para criar usuário admin no Supabase
 * Uso: node scripts/create-admin.mjs
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://ranchoprado.vendopro.com.br';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

if (!SUPABASE_ANON_KEY || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('❌ Defina VITE_SUPABASE_PUBLISHABLE_KEY, ADMIN_EMAIL e ADMIN_PASSWORD no ambiente antes de executar.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function main() {
  console.log('\n🚀 Criando usuário admin...\n');

  // 1. Tentar fazer login primeiro (usuário pode já existir)
  console.log('1️⃣  Verificando se usuário já existe (tentando login)...');
  const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  let userId;

  if (loginData?.user) {
    console.log(`✅ Usuário já existe! ID: ${loginData.user.id}`);
    userId = loginData.user.id;
  } else {
    // 2. Criar novo usuário
    console.log('2️⃣  Usuário não existe. Criando conta...');
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });

    if (signUpError) {
      console.error('❌ Erro ao criar usuário:', signUpError.message);
      console.log('\n⚠️  O usuário deve ser criado manualmente no Supabase Dashboard:');
      console.log('   https://supabase.com/dashboard/project/elteoovghevwrefykkyh/auth/users');
      console.log('   → Add user → Create new user → marcar "Auto Confirm User"');
      process.exit(1);
    }

    if (signUpData?.user) {
      userId = signUpData.user.id;
      console.log(`✅ Usuário criado! ID: ${userId}`);
      
      if (signUpData.user.email_confirmed_at === null) {
        console.log('⚠️  Email não confirmado. Confirme o email ou desative a verificação no Supabase.');
      }
    }
  }

  if (!userId) {
    console.error('❌ Não foi possível obter o ID do usuário.');
    process.exit(1);
  }

  // 3. Inserir role de admin
  console.log('\n3️⃣  Adicionando role de admin...');
  
  // Primeiro verifica se já existe
  const { data: existingRole } = await supabase
    .from('user_roles')
    .select('*')
    .eq('user_id', userId)
    .eq('role', 'admin')
    .maybeSingle();

  if (existingRole) {
    console.log('✅ Role de admin já existe para este usuário!');
  } else {
    const { error: roleError } = await supabase
      .from('user_roles')
      .insert({ user_id: userId, role: 'admin' });

    if (roleError) {
      console.error('❌ Erro ao inserir role:', roleError.message);
      console.log('\n⚠️  Execute este SQL manualmente no Supabase SQL Editor:');
      console.log(`\nINSERT INTO public.user_roles (user_id, role) VALUES ('${userId}', 'admin');\n`);
    } else {
      console.log('✅ Role de admin inserida com sucesso!');
    }
  }

  console.log('\n🎉 Pronto! Tente logar em /admin/login com:');
  console.log(`   Email: ${ADMIN_EMAIL}\n`);
}

main().catch(console.error);
