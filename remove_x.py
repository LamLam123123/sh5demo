import os
import re

files_to_update = ['shop.html', 'xacthuc.html', 'clan.html', 'congdong.html', 'taikhoan.html', 'thanhtoan.html', 'index.html', 'duyetshop.html', 'duyetdon.html', 'naptien.html', 'themtien.html', 'quanly.html']

for filename in files_to_update:
    if not os.path.exists(filename):
        continue
    
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()

    # Xóa div nav-close
    content = re.sub(r'\s*<div\s+class="nav-close"[^>]*>[\s\S]*?</div>', '', content)

    with open(filename, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Updated {filename}")
