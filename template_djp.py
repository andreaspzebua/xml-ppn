"""Menyiapkan template Excel resmi DJP untuk diisi halaman ini: python3 template_djp.py <Retail_XML_Induk.xlsx> <Sample_Retur_Faktur_PM.xlsx>
Baris contoh, nama pembuat, komentar, dan bagian yang tidak dipakai dibuang. Susunan sheet, kolom, gaya, dan peta XML tetap."""
import posixpath,re,sys,zipfile,pathlib
P=pathlib.Path(__file__).parent
BUANG=re.compile(r'^(customXml/|docProps/custom|xl/(comments|threadedComments/|persons/|printerSettings/|calcChain|drawings/vmlDrawing))')
INTI='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator>Direktorat Jenderal Pajak</dc:creator></cp:coreProperties>'
def bersihkan(asal,tujuan,teks_buang,lembar):
    z=zipfile.ZipFile(asal); isi={n:z.read(n) for n in z.namelist() if not BUANG.match(n)}
    for n in list(isi):
        if not n.endswith(('.xml','.rels')): continue
        s=isi[n].decode('utf-8')
        if n=='[Content_Types].xml': s=re.sub(r'<Override [^>]*PartName="/([^"]+)"[^>]*/>',lambda m:'' if BUANG.match(m[1]) else m[0],s); s=re.sub(r'<Default Extension="(vml|bin)"[^>]*/>','',s)
        if n.endswith('.rels'):
            induk=posixpath.dirname(posixpath.dirname(n)); jalur=lambda t: t.lstrip('/') if t.startswith('/') else posixpath.normpath(posixpath.join(induk,t))
            s=re.sub(r'<Relationship [^>]*Target="([^"]+)"[^>]*/>',lambda m:'' if BUANG.match(jalur(m[1])) else m[0],s)
        if n=='docProps/core.xml': s=INTI
        if n=='xl/workbook.xml': s=re.sub(r'<mc:AlternateContent.*?</mc:AlternateContent>|<xr:revisionPtr[^>]*/>','',s,flags=re.S)
        if n.startswith('xl/worksheets/sheet'): s=re.sub(r'<legacyDrawing [^>]*/>','',s); s=re.sub(r'(<pageSetup [^>]*?) r:id="[^"]*"',r'\1',s)
        if n in lembar: # baris contoh dibuang
            a=lembar[n]; s=re.sub(r'<row r="(\d+)".*?</row>',lambda m:m[0] if int(m[1])<=a else '',s,flags=re.S)
        for t in teks_buang: s=s.replace(t,'')
        isi[n]=s.encode('utf-8')
    with zipfile.ZipFile(tujuan,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as o:
        for n,d in isi.items(): o.writestr(zipfile.ZipInfo(n,(2026,1,1,0,0,0)),d,zipfile.ZIP_DEFLATED,9)
    ket=' '.join(isi[n].decode('utf-8','ignore') for n in isi); assert not re.search(r'Irawan|kemenkeu\.go\.id|Radhitya|absPath',ket)
    print(tujuan.name,tujuan.stat().st_size)
if __name__=='__main__':
    bersihkan(sys.argv[1],P/'Template_DJP_Digunggung.xlsx',['isikan npwp disini'],{'xl/worksheets/sheet3.xml':4})
    bersihkan(sys.argv[2],P/'Template_DJP_Retur.xlsx',['3172022407800012','01002482423782332','1091031210920664'],{'xl/worksheets/sheet1.xml':3,'xl/worksheets/sheet2.xml':1})
