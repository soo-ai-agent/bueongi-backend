import tsParser from '@typescript-eslint/parser';
import reactHooks from 'eslint-plugin-react-hooks';

// 최소 설정: 조건문·반복문을 항상 여러 줄 블록({ })으로 강제한다(curly: all).
// 기초 문법 가독성 규칙 — "한 줄 if" 금지. 그 외 규칙은 도입하지 않는다.
// react-hooks 플러그인은 코드의 기존 disable 주석이 참조하는 규칙을 인식시키기 위해서만
// 등록하고, 규칙 자체는 off(이 설정의 목적은 오직 curly).
export default [
  {
    files: ['src/**/*.ts', 'src/**/*.tsx', 'tests/**/*.ts'],
    plugins: {
      'react-hooks': reactHooks,
    },
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      curly: ['error', 'all'],
      'react-hooks/exhaustive-deps': 'off',
      'react-hooks/rules-of-hooks': 'off',
    },
  },
];
