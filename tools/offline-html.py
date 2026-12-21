# 오프라인 한 파일 HTML 만들기: VITE_OFFLINE=1 npx vite build --outDir /tmp/off --emptyOutDir 후 실행
# 사용: python3 tools/offline-html.py /tmp/off 출력파일.html
import base64, glob, os, sys
d = sys.argv[1].rstrip('/') + '/'; out = sys.argv[2]
def uri(f, m): return 'data:%s;base64,%s' % (m, base64.b64encode(open(d + f, 'rb').read()).decode())
logo = uri('logo.png', 'image/png'); mark = uri('mark.svg', 'image/svg+xml')
main = [f for f in glob.glob(d + 'assets/index-*.js')][0]
js = open(main).read().replace('./logo.png', logo).replace('./mark.svg', mark).replace('</script', '<\\/script')
css = open(glob.glob(d + 'assets/index-*.css')[0]).read()
for f, m in [('SUIT-Variable.woff2', 'font/woff2'), ('cursor-move.svg', 'image/svg+xml'), ('cursor-move-active.svg', 'image/svg+xml')]:
    css = css.replace('url(../%s)' % f, 'url(' + uri(f, m) + ')')
emo = '{' + ','.join('"%s":"%s"' % (n[:2], uri('emotion/' + n, 'image/webp')) for n in sorted(os.listdir(d + 'emotion'))) + '}'
html = f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>공부9도 플래너 (오프라인)</title>
<link rel="icon" href="{mark}" type="image/svg+xml">
<style>{css}</style>
<script>window.__G9_EMO={emo};</script>
</head>
<body>
<div id="root"></div>
<script type="module">{js}</script>
</body>
</html>'''
open(out, 'w').write(html)
print(out, len(html))
