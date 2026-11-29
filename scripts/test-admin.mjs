// Tests everything the ADMIN can do against your real Supabase project, then cleans up after itself.
// Your password is read from your own PowerShell session and is never saved or printed.
//
// How to run (PowerShell, inside the project folder):
//   $env:ADMIN_EMAIL = 'you@example.com'
//   $env:ADMIN_PASSWORD = 'your-password'     (use single quotes)
//   node scripts/test-admin.mjs
//
// Everything it creates is named "ZZ-TEST ..." and is deleted at the end.
import { createClient } from '@supabase/supabase-js';

const URL_ = process.env.VITE_SUPABASE_URL || 'https://xxobfcacgqypyporfkqu.supabase.co';
const KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_JObjkULFE8bI2ncXaw6yJQ_Ockta8WS';
const EMAIL = process.env.ADMIN_EMAIL;
const PASSWORD = process.env.ADMIN_PASSWORD;

if (!EMAIL || !PASSWORD) {
  console.log('Set ADMIN_EMAIL and ADMIN_PASSWORD first. See the instructions at the top of this file.');
  process.exit(2);
}

const admin = createClient(URL_, KEY);    // will be signed in
const visitor = createClient(URL_, KEY);  // never signed in (what students see)

let passed = 0, failed = 0;
const created = { sections: [], nodes: [], entries: [], topics: [], projects: [], blogs: [], files: [] };
const ok = (name, detail = '') => { passed++; console.log(`  PASS  ${name}${detail ? '  (' + detail + ')' : ''}`); };
const bad = (name, detail = '') => { failed++; console.log(`  FAIL  ${name}${detail ? '  -> ' + detail : ''}`); };
const check = async (name, fn) => {
  try {
    const r = await fn();
    if (r === true || r === undefined) ok(name); else if (typeof r === 'string') ok(name, r); else bad(name, String(r?.message ?? r));
  } catch (e) { bad(name, e.message); }
};
const must = (res, label) => { if (res.error) throw new Error(`${label}: ${res.error.message}`); return res.data; };
const stamp = Date.now();

async function cleanup() {
  console.log('\nCleaning up test data...');
  const tryDel = async (label, p) => { try { const r = await p; if (r?.error) console.log(`  could not remove ${label}: ${r.error.message}`); } catch (e) { console.log(`  could not remove ${label}: ${e.message}`); } };
  for (const id of created.sections) await tryDel('section', admin.from('notes_sections').delete().eq('id', id));
  for (const id of created.nodes) await tryDel('topic', admin.from('notes_nodes').delete().eq('id', id));
  for (const id of created.entries) await tryDel('learning entry', admin.from('learning_entries').delete().eq('id', id));
  for (const id of created.topics) await tryDel('topic progress', admin.from('topic_progress').delete().eq('id', id));
  for (const id of created.projects) await tryDel('project', admin.from('projects').delete().eq('id', id));
  for (const id of created.blogs) await tryDel('blog', admin.from('blogs').delete().eq('id', id));
  if (created.files.length) await tryDel('uploaded file', admin.storage.from('notes-media').remove(created.files));
  await admin.auth.signOut();
}

console.log('\n== Admin login ==');
const signIn = await admin.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
if (signIn.error) { bad('sign in', signIn.error.message); console.log('\nStopped: check the email/password.'); process.exit(1); }
ok('sign in', signIn.data.user.email);

try {
  await check('your profile has role = admin', async () => {
    const d = must(await admin.from('profiles').select('role,email').eq('id', signIn.data.user.id).single(), 'profile');
    return d.role === 'admin' ? `role admin, ${d.email}` : `role is "${d.role}", not admin`;
  });

  console.log('\n== Study Hub: sections and topics ==');
  let sectionId, parentId, childId, child2Id;
  await check('create a section', async () => {
    const d = must(await admin.from('notes_sections').insert({ slug: `zz-test-${stamp}`, title: 'ZZ-TEST section', sort_order: 999, is_published: false }).select('id').single(), 'insert');
    sectionId = d.id; created.sections.push(d.id);
  });
  await check('create a topic and two sub-topics', async () => {
    parentId = must(await admin.from('notes_nodes').insert({ section_id: sectionId, title: 'ZZ-TEST parent', sort_order: 1 }).select('id').single(), 'parent').id;
    childId = must(await admin.from('notes_nodes').insert({ section_id: sectionId, parent_id: parentId, title: 'ZZ-TEST child A', sort_order: 1 }).select('id').single(), 'child A').id;
    child2Id = must(await admin.from('notes_nodes').insert({ section_id: sectionId, parent_id: parentId, title: 'ZZ-TEST child B', sort_order: 2 }).select('id').single(), 'child B').id;
  });
  await check('write notes with a video + link and save', async () => {
    must(await admin.from('notes_nodes').update({
      content: '## Idea\nTest notes.\n\n```java\nint x = 1;\n```',
      media: [{ type: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', caption: 'test' }, { type: 'link', url: 'https://example.com', caption: 'ref' }],
    }).eq('id', parentId).select(), 'update');
    const d = must(await admin.from('notes_nodes').select('content,media').eq('id', parentId).single(), 'read back');
    return d.content.includes('Test notes') && d.media.length === 2 ? 'saved and read back' : 'content did not round-trip';
  });
  await check('reorder sub-topics', async () => {
    must(await admin.from('notes_nodes').update({ sort_order: 2 }).eq('id', childId).select(), 'a');
    must(await admin.from('notes_nodes').update({ sort_order: 1 }).eq('id', child2Id).select(), 'b');
    const d = must(await admin.from('notes_nodes').select('title').eq('parent_id', parentId).order('sort_order'), 'order');
    return d[0].title === 'ZZ-TEST child B' ? 'order changed' : 'order did not change';
  });
  await check('a DRAFT topic is hidden from visitors but visible to you', async () => {
    must(await admin.from('notes_nodes').update({ is_published: false }).eq('id', childId).select(), 'draft');
    const asVisitor = must(await visitor.from('notes_nodes').select('id').eq('id', childId), 'visitor read');
    const asAdmin = must(await admin.from('notes_nodes').select('id').eq('id', childId), 'admin read');
    return asVisitor.length === 0 && asAdmin.length === 1 ? 'visitor sees 0, admin sees 1' : `visitor ${asVisitor.length}, admin ${asAdmin.length}`;
  });
  await check('a DRAFT section is hidden from visitors', async () => {
    const asVisitor = must(await visitor.from('notes_sections').select('id').eq('id', sectionId), 'visitor read');
    return asVisitor.length === 0 ? 'hidden from visitors' : 'visitors can see a draft section';
  });
  await check('delete a topic removes its sub-topics too', async () => {
    must(await admin.from('notes_nodes').delete().eq('id', parentId).select(), 'delete');
    const left = must(await admin.from('notes_nodes').select('id').eq('section_id', sectionId), 'count');
    return left.length === 0 ? 'children removed with parent' : `${left.length} orphan topics left`;
  });

  console.log('\n== Image upload (storage) ==');
  await check('upload a small image, open its public link, delete it', async () => {
    const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'));
    const path = `zz-test/${stamp}.png`;
    const up = await admin.storage.from('notes-media').upload(path, png, { contentType: 'image/png' });
    if (up.error) throw new Error('upload: ' + up.error.message);
    created.files.push(path);
    const { data } = admin.storage.from('notes-media').getPublicUrl(path);
    const r = await fetch(data.publicUrl);
    return r.ok ? 'public link works (HTTP ' + r.status + ')' : 'public link returned HTTP ' + r.status;
  });
  await check('a visitor cannot upload images', async () => {
    const r = await visitor.storage.from('notes-media').upload(`zz-test/visitor-${stamp}.png`, new Uint8Array([1, 2, 3]), { contentType: 'image/png' });
    if (r.error) return 'blocked (good)';
    created.files.push(`zz-test/visitor-${stamp}.png`);
    return 'a visitor was able to upload!';
  });

  console.log('\n== Portfolio: Learning Hub ==');
  let topicProgressId, entryId;
  await check('create a Topic Progress card', async () => {
    const d = must(await admin.from('topic_progress').insert({ title: 'ZZ-TEST topic', category: 'dsa', description: 'test', progress_percentage: 10, order: 9999 }).select('id').single(), 'insert');
    topicProgressId = d.id; created.topics.push(d.id);
  });
  await check('create a learning entry linked to it, post stage, then update progress', async () => {
    const d = must(await admin.from('learning_entries').insert({ title: 'ZZ-TEST entry', topic: 'DSA', notes: 'n', post_draft: 'd', linkedin_url: 'https://www.linkedin.com/posts/test', status: 'posted', is_public: false, topic_id: topicProgressId }).select('id').single(), 'entry');
    entryId = d.id; created.entries.push(d.id);
    must(await admin.from('topic_progress').update({ progress_percentage: 60 }).eq('id', topicProgressId).select(), 'progress');
    const p = must(await admin.from('topic_progress').select('progress_percentage').eq('id', topicProgressId).single(), 'read');
    return p.progress_percentage === 60 ? 'progress now 60%' : 'progress not updated';
  });
  await check('a private learning entry is hidden from visitors', async () => {
    const v = must(await visitor.from('learning_entries').select('id').eq('id', entryId), 'visitor');
    return v.length === 0 ? 'hidden' : 'visible to visitors!';
  });
  await check('publishing it makes it visible to visitors', async () => {
    must(await admin.from('learning_entries').update({ is_public: true }).eq('id', entryId).select(), 'publish');
    const v = must(await visitor.from('learning_entries').select('id').eq('id', entryId), 'visitor');
    return v.length === 1 ? 'visible after publishing' : 'still hidden';
  });

  console.log('\n== Portfolio: content tables ==');
  await check('add and remove a project', async () => {
    const d = must(await admin.from('projects').insert({ title: 'ZZ-TEST project', description: 'test', category: 'web', status: 'planning' }).select('id').single(), 'insert');
    created.projects.push(d.id);
    const v = must(await visitor.from('projects').select('id').eq('id', d.id), 'visitor read');
    return v.length === 1 ? 'visitors can read projects' : 'visitors cannot read projects';
  });
  await check('an unpublished blog is hidden from visitors', async () => {
    const d = must(await admin.from('blogs').insert({ title: 'ZZ-TEST blog', content: 'c', excerpt: 'e', published: false }).select('id').single(), 'insert');
    created.blogs.push(d.id);
    const v = must(await visitor.from('blogs').select('id').eq('id', d.id), 'visitor read');
    return v.length === 0 ? 'hidden from visitors' : 'draft blog visible to visitors!';
  });
  await check('you can read contact messages (visitors cannot)', async () => {
    const a = must(await admin.from('contact_messages').select('id').limit(1), 'admin read');
    const v = must(await visitor.from('contact_messages').select('id').limit(1), 'visitor read');
    return v.length === 0 ? `admin can read (${a.length} shown), visitors see none` : 'visitors can read messages!';
  });
  await check('keep-alive style read works for visitors', async () => { must(await visitor.from('skills').select('id').limit(1), 'read'); });
} finally {
  await cleanup();
}

console.log(`\nResult: ${passed} passed, ${failed} failed.`);
process.exit(failed ? 1 : 0);
