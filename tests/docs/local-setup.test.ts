import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const PROJECT_ROOT = fileURLToPath(new URL('../..', import.meta.url));

function readProjectFile(path: string): string {
  return readFileSync(resolve(PROJECT_ROOT, path), 'utf8');
}

describe('local setup documentation', () => {
  const readme = readProjectFile('README.md');

  it('documents the fresh-clone commands and the pinned local database commands', () => {
    const packageJson = readProjectFile('package.json');

    expect(readme).toContain('npm ci');
    expect(readme).toContain('22.17.0');
    expect(readme).toContain('npm run dev');
    expect(readme).toContain('npm run check');
    expect(readme).toContain('npm test');
    expect(readme).toContain('npm run build');
    expect(packageJson).toContain('npx --yes supabase@3.5.0 start');
    expect(packageJson).toContain('npx --yes supabase@3.5.0 db reset');
    expect(packageJson).toContain('npx --yes supabase@3.5.0 status');
    expect(packageJson).toContain('npx --yes supabase@3.5.0 stop');
  });

  it('documents every migration and configures the seed to run after migrations', () => {
    const migrationFiles = readdirSync(resolve(PROJECT_ROOT, 'supabase/migrations'))
      .filter((fileName) => fileName.endsWith('.sql'))
      .sort();
    const supabaseConfig = readProjectFile('supabase/config.toml');
    const seedFile = readProjectFile('supabase/seed.sql');

    expect(migrationFiles.length).toBeGreaterThan(0);
    for (const migrationFile of migrationFiles) {
      expect(readme).toContain(migrationFile);
    }

    expect(supabaseConfig).toContain('[db.seed]');
    expect(supabaseConfig).toContain('enabled = true');
    expect(supabaseConfig).toContain('sql_paths = ["./seed.sql"]');
    expect(seedFile).toContain('demo.visitor@jom-bina.test');
  });

  it('documents the same public environment variables used by the app', () => {
    const environmentExample = readProjectFile('.env.example');
    const environmentDefinition = readProjectFile('src/env.ts');
    const requiredVariables = ['PUBLIC_SUPABASE_URL', 'PUBLIC_SUPABASE_PUBLISHABLE_KEY'];

    for (const variableName of requiredVariables) {
      expect(readme).toContain(variableName);
      expect(environmentExample).toContain(variableName);
      expect(environmentDefinition).toContain(variableName);
    }
  });

  it('documents every seeded demo account and its shared local-only password', () => {
    const seedFile = readProjectFile('supabase/seed.sql');
    const demoEmails = [...new Set(seedFile.match(/[\w.-]+@jom-bina\.test/g) ?? [])];

    expect(demoEmails).toHaveLength(5);
    expect(readme).toContain('JomBinaDemo2026!');
    for (const email of demoEmails) {
      expect(readme).toContain(email);
    }
    expect(readme).toContain('local/demo databases only');
  });

  it('keeps deployment-specific instructions in the separate Vercel guide', () => {
    expect(readme).toContain('[`docs/vercel-deployment.md`](docs/vercel-deployment.md)');
  });
});
