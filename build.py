"""Merakit index.html satu file: python3 template_digunggung.py && python3 template_retur.py && python3 build.py"""
import base64,json,pathlib
P=pathlib.Path(__file__).parent; S=P/'src'
b=lambda f: base64.b64encode((P/f).read_bytes()).decode(); t=lambda f:(S/f).read_text()
isi=[('HTML_DG',t('digunggung.html')),('HTML_RETUR',t('retur-masukan.html')),('HTML_HUBUNGI',t('hubungi.html')),('FOTO',b('gambar/profil.webp')),('CSS',t('gaya.css')),('UMUM',t('umum.js')),('ATURAN',t('digunggung.js')),('UI',t('digunggung-ui.js')),('RETUR_UI',t('retur-ui.js')),('RETUR',t('retur.js')),
     ('SATUAN',json.dumps(json.loads(t('satuan.json')))),('TEMPLATE',b('Template_PPN_Digunggung.xlsx')),('TPL_RETUR',b('Template_Retur_Pajak_Masukan.xlsx')),('TPL_DJP_DG',b('Template_DJP_Digunggung.xlsx')),('TPL_DJP_RT',b('Template_DJP_Retur.xlsx')),('FONT_TEKS',b('fonts/teks.woff2')),('FONT_JUDUL',b('fonts/judul.woff2'))]
s=t('index.html')
for k,v in isi: s=s.replace(f'@@{k}@@',v)
assert '@@' not in s
(P/'index.html').write_text(s); print(len(s)//1024,'KB')
