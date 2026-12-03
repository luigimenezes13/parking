import path from 'node:path';

import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';

import dddPlugin from './eslint-ddd-plugin.mjs';

const linter = new Linter({ configType: 'flat' });

const config = [
  {
    files: ['**/*.ts'],
    plugins: { ddd: dddPlugin },
    languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
    rules: { 'ddd/layer-imports': 'error' },
  },
];

function lint(layer, code) {
  const filename = path.join(process.cwd(), 'src', layer, 'sample.ts');
  return linter.verify(code, config, { filename });
}

describe('ddd/layer-imports', () => {
  it('should report an alias import from the app layer inside the domain layer', () => {
    expect(lint('domain', "import { a } from '@app/dto/a.ts';")).toHaveLength(1);
  });

  it('should report an alias import from the infra layer inside the domain layer', () => {
    expect(lint('domain', "import { a } from '@infra/http/a.ts';")).toHaveLength(1);
  });

  it('should report an alias import from the infra layer inside the app layer', () => {
    expect(lint('app', "import { a } from '@infra/http/a.ts';")).toHaveLength(1);
  });

  it('should report a bare alias import from the infra layer', () => {
    expect(lint('app', "import { a } from '@infra';")).toHaveLength(1);
  });

  it('should report a relative import that reaches the infra layer', () => {
    expect(lint('app', "import { a } from '../infra/http/a.ts';")).toHaveLength(1);
  });

  it('should report a re-export from a forbidden layer', () => {
    expect(lint('app', "export { a } from '@infra/http/a.ts';")).toHaveLength(1);
  });

  it('should report an export all from a forbidden layer', () => {
    expect(lint('domain', "export * from '@app/dto/a.ts';")).toHaveLength(1);
  });

  it('should report a dynamic import of a forbidden layer', () => {
    expect(lint('app', "const load = () => import('@infra/http/a.ts');")).toHaveLength(1);
  });

  it('should allow the infra layer to import from the app layer', () => {
    expect(lint('infra', "import { a } from '@app/dto/a.ts';")).toHaveLength(0);
  });

  it('should allow the app layer to import from the domain layer', () => {
    expect(lint('app', "import { a } from '@domain/shared/a.ts';")).toHaveLength(0);
  });

  it('should allow the app layer to import from its own layer', () => {
    expect(lint('app', "import { a } from '@app/dto/a.ts';")).toHaveLength(0);
  });

  it('should allow a dynamic import of an allowed layer', () => {
    expect(lint('app', "const load = () => import('@domain/shared/a.ts');")).toHaveLength(0);
  });

  it('should ignore package imports and exports without a source', () => {
    expect(lint('domain', "import { z } from 'zod/v4'; export const a = 1;")).toHaveLength(0);
  });
});
