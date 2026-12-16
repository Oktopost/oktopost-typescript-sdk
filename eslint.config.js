import eslintConfigPrettier from 'eslint-config-prettier/flat';
import tseslint from 'typescript-eslint';

// The types of parameters; CONTRIBUTING.md has the same list of endings.
const PARAMETER_TYPE = '[id.name=/(Params|Options|Filters?|Input|Changes|AdvocateEntry|Base)$/]';

export default tseslint.config(
  {
    ignores: ['dist/', 'node_modules/', 'coverage/', 'scripts/check-package/declarations/'],
  },
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            `:matches(TSInterfaceDeclaration, TSTypeAliasDeclaration)${PARAMETER_TYPE} ` +
            'TSPropertySignature[optional=true] > TSTypeAnnotation > ' +
            ':not(TSUndefinedKeyword, TSUnknownKeyword, TSUnionType:has(> TSUndefinedKeyword))',
          message:
            'Add `| undefined`: without it a consumer with exactOptionalPropertyTypes cannot pass ' +
            'on a value that may be undefined.',
        },
      ],
    },
  },
  eslintConfigPrettier,
);
