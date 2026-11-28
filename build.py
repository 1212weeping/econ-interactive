# -*- coding: utf-8 -*-
"""一键重建：编译 src/ 里的分章内容，注入图标与 PWA 清单，输出根目录 index.html。

用法：
    python build.py

产物：
    index.html            单文件站点（双击即开，零外部依赖）
"""
import hashlib
import io
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')

HEAD = """<link rel="icon" href="./icons/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="./icons/icon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png">
<link rel="manifest" href="./manifest.webmanifest">
"""


def main():
    # 1) 编译分章内容 -> src/index.html
    subprocess.check_call([sys.executable, os.path.join(SRC, 'build.py')])

    # 2) 注入图标 / manifest
    html = io.open(os.path.join(SRC, 'index.html'), encoding='utf-8').read().replace('\r\n', '\n')
    if 'rel="manifest"' not in html:
        html = html.replace('</head>', HEAD + '</head>', 1)

    out = os.path.join(HERE, 'index.html')
    io.open(out, 'w', encoding='utf-8', newline='\n').write(html)

    data = html.encode('utf-8')
    print('output  %8d B  index.html  sha1=%s'
          % (len(data), hashlib.sha1(data).hexdigest()[:12]))
    sys.path.insert(0, SRC)


if __name__ == '__main__':
    main()
