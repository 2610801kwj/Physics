import { access, readFile } from 'node:fs/promises';
const html = await readFile('out/index.html', 'utf8');
if (!html.includes('64th Physics Club')) throw new Error('홈페이지 빌드 결과에서 사이트 제목을 찾지 못했습니다.');
for (const route of ['club','research','competitions','resources','archive','submissions','admin']) {
  await access(`out/${route}/index.html`);
}
console.log('Static export smoke test passed.');
