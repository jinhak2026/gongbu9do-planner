import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import { readFileSync } from 'node:fs';

// 과제로 줄 워크북 목록: 워크북 화면 파일의 목차에서 그대로 뽑음 (워크북을 바꾸면 따라 바뀜)
const book = readFileSync(new URL('./public/workbook/index.html', import.meta.url), 'utf8').match(/^const D=(\{.*\});?$/m);
if (!book) throw new Error('public/workbook/index.html 에서 목차(const D=…)를 찾지 못했어요');
const WB = JSON.parse(book[1]).G.map(g => [g.n, g.a.map(a => [a.id, a.n, a.w])]);

export default defineConfig({ base: './', define: { __WB__: JSON.stringify(WB), __BUILD__: JSON.stringify(Date.now().toString(36)) }, plugins: [react()] });
