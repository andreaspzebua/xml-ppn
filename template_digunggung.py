from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, Protection
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.comments import Comment
import datetime as dt
INK='0E5E5A'; PEACH='FFE1D3'; CREAM='FFF6EC'; AUTO='EAF2F1'; RED='B3261E'
F='Calibri'
def fill(c): return PatternFill('solid',fgColor=c)
thin=Side(style='thin',color='D5C8B8'); box=Border(left=thin,right=thin,top=thin,bottom=thin)
wrap=Alignment(wrap_text=True,vertical='top')
UM='Umum (PPN 12% x 11/12)'; MW='Barang mewah (PPN 12% penuh)'; T7='PPN tidak dipungut (kode 07)'; T8='PPN dibebaskan (kode 08)'; NV='Tidak terutang PPN'
BULAN='Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split()
wb=Workbook()
# ---------- petunjuk
g=wb.active; g.title='Petunjuk'; g.sheet_view.showGridLines=False
g.column_dimensions['A'].width=3; g.column_dimensions['B'].width=30; g.column_dimensions['C'].width=92
def t(r,b,c=None,h=None,head=False):
    g.cell(r,2,b).font=Font(name=F,bold=True,size=14 if head else 11,color=INK); g.cell(r,2).alignment=wrap
    if c: g.cell(r,3,c).font=Font(name=F,size=11); g.cell(r,3).alignment=wrap
    if h: g.row_dimensions[r].height=h
g['B1']='Template PPN Digunggung'; g['B1'].font=Font(name=F,bold=True,size=20,color=INK); g.row_dimensions[1].height=32
g['B2']='Isi sheet "Isi Data", simpan, lalu unggah file ini ke https://xmlppn.taxyapper.my.id/#digunggung. Alat bantu edukasi, bukan aplikasi resmi DJP.'
g['B2'].font=Font(name=F,size=11)
r=4
t(r,'Cara mengisi',head=True); r+=1
for a,b,h in [
 ('1. Identitas','Isi NPWP 16 digit, masa pajak, dan tahun di bagian atas sheet "Isi Data". Pilih juga apakah nilai penjualan yang diketik sudah termasuk PPN atau belum.',32),
 ('2. Kolom oranye','Wajib: tanggal, perlakuan PPN, barang/jasa, nilai penjualan. Empat kolom ini saja sudah cukup untuk penjualan biasa.',32),
 ('3. Kolom putih','Opsional. Kosongkan bila tidak ada. Pembeli yang tidak diketahui otomatis ditulis "-" dengan NIK 16 angka nol di XML.',32),
 ('4. Kolom hijau','Terhitung sendiri. Jangan diketik. Kolom "Hasil cek" menjelaskan baris mana yang masih salah.',32),
 ('5. Unggah','Unggah file .xlsx ini ke halaman generator. Halaman itu menghitung ulang, memeriksa, dan membuat XML-nya.',32)]:
    t(r,a,b,h); r+=1
r+=1; t(r,'Mau seberapa rinci?',head=True); r+=1
for a,b,h in [
 ('Satu baris sebulan','Isi total penjualan sebulan di satu baris, tanggalnya akhir bulan. Paling cepat, tetapi simpan kertas kerja rinciannya.',32),
 ('Satu baris per hari','Isi total per hari. Mudah dicocokkan dengan laporan kasir.',18),
 ('Satu baris per nota','Isi setiap transaksi. Paling rinci dan paling mudah dijelaskan bila diminta kantor pajak.',18)]:
    t(r,a,b,h); r+=1
r+=1; t(r,'Pilihan perlakuan PPN',head=True); r+=1
for a,b,h in [
 (UM,'Penjualan barang/jasa kena pajak biasa. DPP nilai lain = 11/12 x harga jual, PPN = 12% x DPP nilai lain. Masuk lampiran I.A.5.',32),
 (MW,'Barang yang tergolong mewah dan terutang PPnBM. PPN = 12% x harga jual. Masuk lampiran I.A.5.',32),
 (T7,'Penyerahan dengan fasilitas PPN tidak dipungut. Masuk lampiran I.A.9.',18),
 (T8,'Penyerahan dengan fasilitas PPN dibebaskan. Masuk lampiran I.A.9.',18),
 (NV,'Barang/jasa yang tidak terutang PPN. PPN nol. Masuk lampiran I.B.',18)]:
    t(r,a,b,h); r+=1
r+=1; t(r,'Tidak boleh digunggung',head=True); r+=1
t(r,'Wajib e-Faktur','Menurut Pasal 55 PER-11/PJ/2025: penjualan maupun persewaan kendaraan bermotor, kapal pesiar/ekskursi/feri/yacht, pesawat/helikopter/balon udara, serta tanah dan/atau bangunan; juga penjualan senjata api dan pelurunya.',48)
r+=2; t(r,'Lebih dari 1.000 baris','Tabel terkunci supaya rumus tidak terhapus, tanpa kata sandi. Buka lewat Tinjau > Buka Proteksi Lembar, lalu lanjutkan mengisi di bawah baris terakhir. Generator tetap membacanya.',32)
r+=1; t(r,'DPP nilai lain / PPN khusus','Dipakai hanya bila perhitunganmu memakai nilai lain atau besaran tertentu di luar rumus umum. Isi keduanya, jangan salah satu.',32)
# ---------- daftar
d=wb.create_sheet('Daftar')
for i,x in enumerate([UM,MW,T7,T8,NV],1): d.cell(i,1,x)
for i,x in enumerate(BULAN,1): d.cell(i,2,x)
d['C1']='Barang'; d['C2']='Jasa'; d['D1']='Belum termasuk PPN'; d['D2']='Sudah termasuk PPN'
d.sheet_state='hidden'
# ---------- isi data
def lembar(name,data,npwp,masa,tahun,mode,N):
    w=wb.create_sheet(name); w.sheet_view.showGridLines=False
    for c,x in zip('ABCDEFGHIJKLMNOP',[5,27,32,11,20,20,15,24,21,18,16,18,18,16,10,58]): w.column_dimensions[c].width=x
    w['A1']='Isi Data Penjualan Digunggung' if name=='Isi Data' else 'Contoh pengisian (tidak ikut dibaca)'
    w['A1'].font=Font(name=F,bold=True,size=18,color=INK); w.row_dimensions[1].height=30
    for r,(l,v,h) in enumerate([('NPWP penjual (16 digit)',npwp,'Ketik 16 angka. Sel ini berformat Teks supaya angka terakhir tidak berubah jadi 0.'),
        ('Masa pajak',masa,'Pilih bulan.'),('Tahun pajak',tahun,'Contoh: 2026'),('Nilai penjualan yang diketik',mode,'Pilih sekali untuk semua baris.')],3):
        w.merge_cells(start_row=r,start_column=1,end_row=r,end_column=2)
        w.cell(r,1,l).font=Font(name=F,bold=True,color=INK)
        c=w.cell(r,3,v); c.fill=fill(PEACH); c.border=box; c.font=Font(name=F,bold=True,size=12); c.alignment=Alignment(horizontal='left'); c.protection=Protection(locked=False)
        w.cell(r,4,h).font=Font(name=F,italic=True,size=10,color='4A6866')
    w['C3'].number_format='@'
    e=9+N
    w['I3']='Baris terisi'; w['J3']=f'=COUNTIF(P10:P{e},"?*")'
    w['I4']='Baris masih salah'; w['J4']=f'=J3-COUNTIF(P10:P{e},"OK*")'
    w['I5']='Total DPP'; w['J5']=f'=SUM(L10:L{e})'
    w['I6']='Total PPN I.A.5'; w['J6']=f'=SUMIF(O10:O{e},"I.A.5",N10:N{e})'
    for r in range(3,7):
        w.cell(r,9).font=Font(name=F,bold=True,color=INK); c=w.cell(r,10); c.number_format='#,##0'; c.fill=fill(AUTO); c.border=box; c.font=Font(name=F,bold=True)
    w['A7']='=IF(OR(LEN(C3)<>16,NOT(ISNUMBER(--C3))),"NPWP harus tepat 16 angka. ","")&IF(C4="","Masa pajak belum dipilih. ","")&IF(NOT(ISNUMBER(C5)),"Tahun belum diisi. ",IF(C5<2025,"Coretax dipakai mulai masa Januari 2025. ",""))&IF(C6="","Pilih nilai sudah/belum termasuk PPN.","")'
    w['A7'].font=Font(name=F,bold=True,color=RED)
    heads=[('No',0),('Tanggal *',1),('Perlakuan PPN *',1),('Barang / Jasa *',1),('Nilai penjualan (Rp) *',1),('No. nota',2),('PPnBM (Rp)',2),('Nama pembeli',2),('NIK / NPWP pembeli',2),('DPP nilai lain khusus',2),('PPN khusus',2),('DPP / harga jual',3),('DPP nilai lain',3),('PPN',3),('Lampiran',3),('Hasil cek',3)]
    w.row_dimensions[9].height=34
    for i,(h,k) in enumerate(heads,1):
        c=w.cell(9,i,h); c.border=box; c.alignment=Alignment(wrap_text=True,horizontal='center',vertical='center')
        c.fill=fill({0:INK,1:'FF8A65',2:'F1E4D4',3:INK}[k]); c.font=Font(name=F,bold=True,color='FFFFFF' if k in(0,3) else '222222')
    for i in range(N):
        r=10+i; w.cell(r,1,i+1)
        vals=data[i] if i<len(data) else []
        for j,v in enumerate(vals): 
            if v is not None: w.cell(r,2+j,v)
        any_=f'COUNTA(B{r}:K{r})=0'
        ok=f'AND(ISNUMBER(B{r}),C{r}<>"",ISNUMBER(E{r}))'
        ful=f'AND(C{r}="{MW}",B{r}>=DATE(2025,2,1))'
        kh=f'AND(ISNUMBER(J{r}),ISNUMBER(K{r}))'
        w[f'L{r}']=f'=IF({ok},IF(AND($C$6="Sudah termasuk PPN",OR(C{r}="{UM}",C{r}="{MW}")),ROUND(IF({kh},E{r}-N(G{r})-K{r},(E{r}-N(G{r}))*100/IF({ful},112,111)),0),ROUND(E{r},0)),"")'
        w[f'M{r}']=f'=IF(L{r}="","",IF({kh},ROUND(J{r},0),IF(OR(C{r}="{NV}",{ful}),L{r},ROUND(11*L{r}/12,0))))'
        w[f'N{r}']=f'=IF(L{r}="","",IF(C{r}="{NV}",0,IF({kh},ROUND(K{r},0),ROUND(12*M{r}/100,0))))'
        w[f'O{r}']=f'=IF(C{r}="","",IF(C{r}="{NV}","I.B",IF(OR(C{r}="{T7}",C{r}="{T8}"),"I.A.9","I.A.5")))'
        w[f'P{r}']=(f'=IF({any_},"",IF(NOT(ISNUMBER(B{r})),"Tanggal kosong atau bukan tanggal. Ketik seperti 31/01/2026",'
          f'IF(OR(TEXT(MONTH(B{r}),"0")<>TEXT(IFERROR(MATCH($C$4,Daftar!$B$1:$B$12,0),0),"0"),YEAR(B{r})<>$C$5),"Tanggal di luar masa pajak yang dipilih di atas",'
          f'IF(C{r}="","Pilih perlakuan PPN",IF(D{r}="","Pilih Barang atau Jasa",'
          f'IF(NOT(ISNUMBER(E{r})),"Nilai penjualan kosong atau berupa teks. Ketik angka saja",IF(E{r}<=0,"Nilai penjualan harus lebih dari 0",'
          f'IF(COUNT(J{r}:K{r})=1,"Isi DPP nilai lain khusus DAN PPN khusus, jangan salah satu",'
          f'IF(AND(I{r}<>"",LEN(I{r})<>16),"NIK/NPWP pembeli harus 16 angka, atau kosongkan","OK")))))))))')
        for j in range(1,17):
            c=w.cell(r,j); c.border=box; c.font=Font(name=F,color='4A6866' if j in(1,) else '1F2A29')
            if j==1 or j>11: c.fill=fill(AUTO if j>1 else CREAM)
            else: c.protection=Protection(locked=False)
        w.cell(r,2).number_format='dd/mm/yyyy'
        for j in (5,7,10,11,12,13,14): w.cell(r,j).number_format='#,##0'
        for j in (6,8,9): w.cell(r,j).number_format='@'
    def dv(ref,f,title,msg,**k):
        v=DataValidation(type='list',formula1=f,allow_blank=True,showErrorMessage=True,errorTitle=title,error=msg); w.add_data_validation(v); v.add(ref)
    dv(f'C10:C{e}','Daftar!$A$1:$A$5','Perlakuan PPN','Pilih dari daftar.'); dv(f'D10:D{e}','Daftar!$C$1:$C$2','Barang / Jasa','Pilih Barang atau Jasa.')
    dv('C4','Daftar!$B$1:$B$12','Masa pajak','Pilih bulan dari daftar.'); dv('C6','Daftar!$D$1:$D$2','Nilai penjualan','Pilih dari daftar.')
    w.conditional_formatting.add(f'P10:P{e}',FormulaRule(formula=['AND($P10<>"",$P10<>"OK")'],font=Font(color=RED,bold=True),fill=fill('FBE3E0')))
    w.conditional_formatting.add(f'P10:P{e}',FormulaRule(formula=['$P10="OK"'],font=Font(color='1B6B3A',bold=True)))
    w.freeze_panes='D10'
    w.page_setup.orientation='landscape'; w.page_setup.fitToWidth=1; w.page_setup.fitToHeight=0; w.sheet_properties.pageSetUpPr.fitToPage=True
    w.protection.sheet=True; w.protection.formatColumns=False; w.protection.formatRows=False; w.protection.sort=False; w.protection.autoFilter=False
    return w
from openpyxl.worksheet.properties import PageSetupProperties
import openpyxl.worksheet.worksheet as W
_o=W.Worksheet.__init__
def _i(self,*a,**k): _o(self,*a,**k); self.sheet_properties.pageSetUpPr=PageSetupProperties()
W.Worksheet.__init__=_i
lembar('Isi Data',[],None,None,None,'Belum termasuk PPN',1000)
D=lambda x: dt.date(2026,11,x)
lembar('Contoh',[
 [D(30),UM,'Barang',250000000],
 [D(3),UM,'Jasa',4500000,'NT-0012'],
 [D(5),MW,'Barang',30000000,'NT-0020',6000000],
 [D(9),T8,'Barang',12000000],
 [D(12),NV,'Barang',8750000],
 [D(15),UM,'Barang',1500000,'NT-0044',None,'Siti Contoh','3171000000000001']],'0123456789012345','November',2026,'Belum termasuk PPN',12)
wb.move_sheet('Isi Data',-(wb.sheetnames.index('Isi Data')-1)); wb.active=1
for s in wb: s.sheet_view.tabSelected=(s.title=='Isi Data')
wb['Isi Data'].sheet_properties.tabColor='FF8A65'
wb.save('Template_PPN_Digunggung.xlsx')
