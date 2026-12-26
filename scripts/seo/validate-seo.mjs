import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const errors = [];
const warnings = [];

function walk(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

// 1. Check robots.txt
const robotsPath = join(root, 'public/robots.txt');
const robots = readFileSync(robotsPath, 'utf8');
if (!robots.includes('Disallow: /admin/')) errors.push('robots.txt missing Disallow: /admin/');
if (!robots.includes('Sitemap:')) errors.push('robots.txt missing Sitemap reference');

// 2. Check no service-role key reference inside client scripts or public components
const srcFiles = walk(join(root, 'src'));
for (const file of srcFiles) {
  const content = readFileSync(file, 'utf8');
  if (
    content.includes('SUPABASE_SERVICE_ROLE_KEY') &&
    !file.endsWith('src/lib/supabase/client.ts')
  ) {
    errors.push(`Unexpected SUPABASE_SERVICE_ROLE_KEY reference in ${file}`);
  }
  if (
    !file.endsWith('src/config/site.ts') &&
    (content.includes('wa.me/91') || /\+91\s?\d{5}\s?\d{5}/.test(content))
  ) {
    // Allow placeholder examples in form placeholder attributes only
    if (!content.includes('placeholder=')) {
      warnings.push(`Potential hardcoded phone number in ${file}`);
    }
  }
  if (file.endsWith('.astro') && !file.includes('/admin/') && !file.includes('/layouts/') && !file.includes('/components/')) {
    const h1Count = (content.match(/<h1\b/g) || []).length;
    if (h1Count === 0 && !content.includes('ListingView')) {
      warnings.push(`Public page ${file} has no direct <h1> tag`);
    }
  }
}

// 3. Check all 8 service-area localities (Mumbai’s Central Suburbs & Thane) are present in config
const locFile = readFileSync(join(root, 'src/config/localities.ts'), 'utf8');
for (const slug of ['thane', 'new-thane', 'mulund', 'bhandup', 'kanjurmarg', 'vikhroli', 'powai', 'chembur']) {
  if (!locFile.includes(`slug: '${slug}'`)) {
    errors.push(`Missing locality config for ${slug}`);
  }
}

if (warnings.length > 0) {
  console.warn('SEO Audit Warnings:');
  for (const w of warnings) console.warn(`  - ${w}`);
}

if (errors.length > 0) {
  console.error('SEO Audit Failed:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`SEO Audit passed (${srcFiles.length} src files inspected, ${warnings.length} warnings).`);
