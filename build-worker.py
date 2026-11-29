import json
from pathlib import Path

root = Path(__file__).resolve().parent
assets = {}
for path in root.iterdir():
    if path.is_file() and path.suffix in ('.html', '.css', '.js') and path.name != 'worker.js':
        mime = {'.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript'}[path.suffix]
        assets['/' + path.name] = {'body': path.read_text(encoding='utf-8'), 'type': mime + '; charset=utf-8'}
output = root / 'build'
output.mkdir(exist_ok=True)
(output / 'worker.js').write_text('const assets = ' + json.dumps(assets, ensure_ascii=False) + ';\n' + (root / 'worker.js').read_text(encoding='utf-8'), encoding='utf-8')
