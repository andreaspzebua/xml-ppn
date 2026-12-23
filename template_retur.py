from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, Protection
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.worksheet.properties import PageSetupProperties
import datetime as dt, json, pathlib
SAT=json.loads((pathlib.Path(__file__).parent/'src/satuan.json').read_text())
INK='0E5E5A'; F='Calibri'; RED='B3261E'
fill=lambda c: PatternFill('solid',fgColor=c)
thin=Side(style='thin',color='D5C8B8'); box=Border(left=thin,right=thin,top=thin,bottom=thin); wrap=Alignment(wrap_text=True,vertical='top')
R1='11/12 x 12% (DPP nilai lain)'; R2='12% penuh'; R3='11% (faktur sebelum 2025)'; R4='Isi sendiri'
wb=Workbook(); g=wb.active; g.title='Petunjuk'; g.sheet_view.showGridLines=False
g.column_dimensions['A'].width=3; g.column_dimensions['B'].width=34; g.column_dimensions['C'].width=95
g['B1']='Template Retur Pajak Masukan'; g['B1'].font=Font(name=F,bold=True,size=20,color=INK); g.row_dimensions[1].height=32
g['B2']='Isi sheet "Isi Retur", simpan, lalu unggah ke https://xmlppn.taxyapper.my.id/#retur. Alat bantu edukasi, bukan aplikasi resmi DJP.'; g['B2'].font=Font(name=F)
r=4
for a,b,h in [('Cara mengisi',None,20),
 ('1. NPWP pembeli','Isi 16 digit di bagian atas. Pembeli adalah pihak yang mengembalikan barang.',18),
 ('2. Satu baris = satu barang','Tidak ada nomor baris, tidak ada END, dan tidak ada sheet kedua.',18),
 ('3. Barang berikutnya','Untuk barang lain di faktur yang sama, kosongkan nomor faktur, NPWP penjual, tanggal, dan rumus. Isinya mengikuti baris di atasnya.',32),
 ('4. Faktur berikutnya','Langsung lanjut di baris bawahnya dengan nomor faktur baru.',18),
 ('5. Barang yang tidak diretur','Tetap tulis, lalu isi jumlah diretur dengan 0.',18),
 ('6. Unggah','Unggah file ini ke halaman generator. Nomor baris, DPP, PPN, dan total dibuat otomatis di XML.',18),
 ('Penting',None,20),
 ('Data harus sama dengan faktur','Nama, kode, jumlah, satuan, dan harga harus persis sama dengan faktur pajak yang diretur.',18),
 ('Rumus PPN','Boleh dikosongkan. Rumusnya ditebak dari nomor faktur, lalu cocokkan dengan PDF faktur. Isi hanya bila tebakannya berbeda.',32),
 ('Rumus "Isi sendiri"','Pilih ini bila faktur memakai besaran tertentu, lalu ketik DPP nilai lain dan PPN yang diretur di kolom N dan O.',18),
 ('Diskon di faktur','Isi diskon untuk seluruh jumlah barang di faktur. Diskon retur dihitung sebanding dengan jumlah yang dikembalikan.',32),
 ('Nomor faktur dan NPWP','Kolomnya berformat Teks. Bila menempel dari file lain, pilih Tempel Nilai supaya angka terakhir tidak berubah menjadi 0.',32)]:
    head=b is None; g.cell(r,2,a).font=Font(name=F,bold=True,size=14 if head else 11,color=INK); g.cell(r,2).alignment=wrap
    if b: g.cell(r,3,b).font=Font(name=F); g.cell(r,3).alignment=wrap
    g.row_dimensions[r].height=h; r+=1
d=wb.create_sheet('Daftar')
for i,x in enumerate([R1,R2,R3,R4],1): d.cell(i,1,x)
for i,(k,n) in enumerate(SAT,1): d.cell(i,2,n); d.cell(i,3,k)
d['D1']='Barang'; d['D2']='Jasa'; d.sheet_state='hidden'
H=[('Nomor faktur *',1,23),('NPWP penjual *',1,21),('Tanggal retur *',1,14),('Rumus PPN\n(boleh kosong)',2,29),('Nama barang/jasa *',1,34),('Jumlah di faktur *',1,12),('Satuan *',1,16),('Harga satuan *',1,17),('Jumlah diretur *',1,12),('Diskon di faktur',2,15),('Kode barang',2,11),('Barang / Jasa',2,11),('Tarif PPnBM %',2,10),('DPP nilai lain\n(isi sendiri)',2,16),('PPN\n(isi sendiri)',2,16),('DPP retur',3,17),('DPP nilai lain',3,17),('PPN retur',3,16),('Hasil cek',3,60),('f',4,5),('r',4,5),('p',4,5),('t',4,5)]
L='ABCDEFGHIJKLMNOPQRSTUVW'; HR=6
def lembar(name,npwp,data,N):
    w=wb.create_sheet(name); w.sheet_view.showGridLines=False; w.sheet_properties.pageSetUpPr=PageSetupProperties(fitToPage=True)
    w['A1']='Isi Retur Pajak Masukan' if name=='Isi Retur' else 'Contoh pengisian (tidak ikut dibaca)'; w['A1'].font=Font(name=F,bold=True,size=18,color=INK); w.row_dimensions[1].height=30
    w['A3']='NPWP pembeli (16 digit)'; w['A3'].font=Font(name=F,bold=True,color=INK)
    c=w['B3']; c.value=npwp; c.number_format='@'; c.fill=fill('FFE1D3'); c.border=box; c.font=Font(name=F,bold=True,size=12); c.protection=Protection(locked=False)
    w['C3']='=IF(AND(LEN(B3)=16,ISNUMBER(--B3)),"","NPWP pembeli harus tepat 16 angka")'; w['C3'].font=Font(name=F,bold=True,color=RED)
    a,z=HR+1,HR+N
    for i,(l,v) in enumerate([('Baris belum benar',f'=COUNTIF(S{a}:S{z},"?*")-COUNTIF(S{a}:S{z},"OK*")'),('Total DPP retur',f'=SUM(P{a}:P{z})'),('Total PPN retur',f'=SUM(R{a}:R{z})')]):
        w.cell(2+i,8,l).font=Font(name=F,bold=True,color=INK); c=w.cell(2+i,10,v); c.number_format='#,##0.00' if i else '0'; c.fill=fill('EAF2F1'); c.border=box; c.font=Font(name=F,bold=True)
    w.row_dimensions[HR].height=34
    for j,(h,k,wd) in enumerate(H,1):
        w.column_dimensions[L[j-1]].width=wd; w.column_dimensions[L[j-1]].hidden=k==4
        c=w.cell(HR,j,h); c.border=box; c.alignment=Alignment(wrap_text=True,horizontal='center',vertical='center'); c.fill=fill({1:'FF8A65',2:'F1E4D4',3:INK,4:INK}[k]); c.font=Font(name=F,bold=True,color='FFFFFF' if k>2 else '222222')
    for i in range(N):
        r=a+i
        for j,v in enumerate(data[i] if i<len(data) else [],1):
            if v is not None: w.cell(r,j,v)
        up=lambda col: '""' if i==0 else f'{col}{r-1}'
        w[f'T{r}']=f'=IF(A{r}<>"",A{r},{up("T")})'
        yy=f'IF(LEN(A{r})=17,MID(A{r},5,2),MID(A{r},7,2))'
        w[f'U{r}']=f'=IF(D{r}<>"",D{r},IF(A{r}="",{up("U")},IFERROR(IF(LEFT(A{r},2)="05","{R4}",IF(--{yy}<22,"{R4}",IF(--{yy}<25,"{R3}",IF(LEFT(A{r},2)="01","{R2}","{R1}")))),"{R1}")))'
        w[f'V{r}']=f'=IF(B{r}<>"",B{r},IF(A{r}<>"","",{up("V")}))'
        w[f'W{r}']=f'=IF(C{r}<>"",C{r},IF(A{r}<>"","",{up("W")}))'
        w[f'P{r}']=f'=IF(AND(ISNUMBER(F{r}),ISNUMBER(H{r}),ISNUMBER(I{r}),N(F{r})>0),ROUND(I{r}*H{r}-ROUND(N(J{r})*I{r}/F{r},2),2),"")'
        w[f'Q{r}']=f'=IF(P{r}="","",IF(U{r}="{R4}",IF(I{r}=0,0,IF(ISNUMBER(N{r}),N{r},"")),IF(U{r}="{R1}",ROUND(P{r}*11/12,2),P{r})))'
        w[f'R{r}']=f'=IF(Q{r}="","",IF(U{r}="{R4}",IF(I{r}=0,0,N(O{r})),ROUND(Q{r}*IF(U{r}="{R3}",11,12)/100,2)))'
        w[f'S{r}']=(f'=IF(COUNTA(A{r}:O{r})=0,"",IF(T{r}="","Isi nomor faktur di baris pertama",IF(ISNUMBER(T{r}),"Nomor faktur harus Teks, angka terakhirnya bisa berubah",IF(AND(LEN(T{r})<>17,LEN(T{r})<>16),"Nomor faktur harus 17 angka (16 untuk faktur lama), tanpa titik/strip",'
          f'IF(LEN(V{r})<>16,"NPWP penjual harus 16 angka",IF(NOT(ISNUMBER(W{r})),"Tanggal retur kosong atau bukan tanggal",IF(E{r}="","Isi nama barang persis seperti di faktur",'
          f'IF(NOT(ISNUMBER(F{r})),"Isi jumlah di faktur",IF(G{r}="","Pilih satuan",IF(NOT(ISNUMBER(H{r})),"Isi harga satuan",IF(NOT(ISNUMBER(I{r})),"Isi jumlah diretur, 0 bila tidak diretur",'
          f'IF(I{r}>F{r},"Jumlah diretur melebihi jumlah di faktur",IF(P{r}<0,"Diskon lebih besar dari nilai barang",IF(I{r}=0,"OK, tidak diretur",IF(AND(U{r}="{R4}",OR(NOT(ISNUMBER(N{r})),NOT(ISNUMBER(O{r})))),"Isi DPP nilai lain dan PPN di kolom N dan O","OK")))))))))))))))')
        for j in range(1,20):
            c=w.cell(r,j); c.border=box; c.font=Font(name=F)
            if j>15: c.fill=fill('EAF2F1')
            else: c.protection=Protection(locked=False)
        for j in (1,2,11): w.cell(r,j).number_format='@'
        w.cell(r,3).number_format='dd/mm/yyyy'
        for j in (6,8,9,10,14,15,16,17,18): w.cell(r,j).number_format='#,##0.##' if j in(6,9) else '#,##0.00'
    for col,f,t in (('D','Daftar!$A$1:$A$4','Rumus PPN'),('G',f'Daftar!$B$1:$B${len(SAT)}','Satuan'),('L','Daftar!$D$1:$D$2','Barang / Jasa')):
        v=DataValidation(type='list',formula1=f,allow_blank=True,showErrorMessage=True,errorTitle=t,error='Pilih dari daftar.'); w.add_data_validation(v); v.add(f'{col}{a}:{col}{z}')
    rg=f'S{a}:S{z}'
    w.conditional_formatting.add(rg,FormulaRule(formula=[f'AND($S{a}<>"",LEFT($S{a},2)<>"OK")'],font=Font(color=RED,bold=True),fill=fill('FBE3E0')))
    w.conditional_formatting.add(rg,FormulaRule(formula=[f'LEFT($S{a},2)="OK"'],font=Font(color='1B6B3A',bold=True)))
    w.conditional_formatting.add(f'A{a}:R{z}',FormulaRule(formula=[f'$A{a}<>""'],border=Border(top=Side(style='thin',color=INK)),font=Font(bold=True)))
    w.freeze_panes=f'B{a}'; w.page_setup.orientation='landscape'; w.page_setup.fitToWidth=1; w.page_setup.fitToHeight=0
    w.protection.sheet=True; w.protection.formatColumns=False; w.protection.formatRows=False
lembar('Isi Retur',None,[],1000)
D=dt.date(2026,12,15)
lembar('Contoh','0123456789012345',[
 ['04002600000000011','0987654321098765',D,None,'Barang A',10,'Piece',100000,2],
 [None,None,None,None,'Barang B',5,'Piece',200000,0],
 ['04002600000000029','0987654321098765',D,None,'Barang C',4,'Unit',500000,1,100000],
 ['0100002412345678','0876543210987654',D,None,'Barang D',12,'Boks',75000,12]],10)
wb.move_sheet('Isi Retur',-1); wb.active=1
for s in wb: s.sheet_view.tabSelected=s.title=='Isi Retur'
wb['Isi Retur'].sheet_properties.tabColor='FF8A65'
wb.save('Template_Retur_Pajak_Masukan.xlsx')
