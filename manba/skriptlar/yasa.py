# Yuklab olingan model va yozuvlardan o'yin faylini yasaydi: python -X utf8 yasa.py  ->  od/odam-data.js, od/mos.js
# Tayyor fayllar prototip/5x5-3d/ ga qo'lda ko'chiriladi (odam-data.js va mos.js -> mos-data.js). Kerak: numpy, scipy, Pillow
import os, sys, runpy
from PIL import Image
os.chdir(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, '.'); os.makedirs('od', exist_ok=True)
for a in ('body_color', 'body_normal', 'head_color', 'head_normal'):
    Image.open(f'../rocketbox/model/m301_{a}.tga').convert('RGB').save(f'od/{a}.png')
# model: to'r va suyaklar; pish: har tekstura nuqtasining 3D joyi; forma, bosh: teksturalar; niqob: qolgan to'qqiz futbolchi uchun umumiy rang niqoblari; klip: yugurish yozuvlari; paket: hammasi bitta faylga; oqi, yasa_mm: harakat moslash uchun 60 ta CMU yozuvi
for f, arg in (('model.py', []), ('pish.py', []), ('forma.py', ['od/forma.png']), ('bosh.py', []), ('niqob.py', []), ('klip.py', []), ('paket.py', []), ('oqi.py', []), ('yasa_mm.py', ['hammasi'])):
    print('==', f, flush=True); sys.argv = [f] + arg; runpy.run_path(f, run_name='__main__')
