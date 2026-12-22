// G2 · lint de api/ e web/ (usado por scripts/gates.mjs e por qualquer editor ou agente).
// Rejeita variável ou import sem uso e `any` explícito; avisos também reprovam o gate.
// Parâmetros obrigatórios pela assinatura usam prefixo "_".
import typescript from 'typescript-eslint'

export default [
  {
    files: ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    languageOptions: { parser: typescript.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { '@typescript-eslint': typescript.plugin },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { args: 'all', argsIgnorePattern: '^_', caughtErrors: 'all' }],
    },
  },
]
