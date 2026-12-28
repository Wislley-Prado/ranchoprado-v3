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
  console.log('🏁 Starting Supabase storage diagnostic...\n');

  // 1. Login
  console.log('1. Attempting login...');
  const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  if (loginError) {
    console.error('❌ Login failed:', loginError.message);
    return;
  }
  
  const userId = loginData.user.id;
  console.log(`✅ Login successful! User ID: ${userId}`);

  // 2. Check roles
  console.log('\n2. Checking roles for user...');
  const { data: roles, error: rolesError } = await supabase
    .from('user_roles')
    .select('*')
    .eq('user_id', userId);

  if (rolesError) {
    console.error('❌ Error checking roles:', rolesError.message);
  } else {
    console.log('✅ Roles in database:', roles);
  }

  // 3. List buckets
  console.log('\n3. Checking visible storage buckets...');
  const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
  
  if (bucketsError) {
    console.error('❌ Error listing buckets:', bucketsError.message);
  } else {
    console.log('✅ Visible buckets:');
    buckets.forEach(b => console.log(`   - Name: "${b.name}" | ID: "${b.id}" | Public: ${b.public}`));
  }

  // 4. Try upload
  console.log('\n4. Attempting test file upload to "configuracoes" bucket...');
  const testContent = 'diagnostic-test-' + Date.now();
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from('configuracoes')
    .upload('test-diagnostic.txt', Buffer.from(testContent), {
      contentType: 'text/plain',
      upsert: true
    });

  if (uploadError) {
    console.error('❌ Upload to "configuracoes" failed:', uploadError);
  } else {
    console.log('✅ Upload to "configuracoes" successful!', uploadData);
    
    // Clean up
    console.log('\n5. Cleaning up test file...');
    const { error: removeError } = await supabase.storage
      .from('configuracoes')
      .remove(['test-diagnostic.txt']);
      
    if (removeError) {
      console.error('❌ Error cleaning up test file:', removeError.message);
    } else {
      console.log('✅ Clean up successful!');
    }
  }
}

main().catch(console.error);
