/* ===== 1. ATURAN & HITUNGAN ===== */
const PERL={
  umum:{nama:'Umum',ket:'Barang/jasa kena pajak biasa. PPN 12% × 11/12 harga jual.',trx:'Normal',lamp:'IA5',xl:'Umum (PPN 12% x 11/12)'},
  mewah:{nama:'Barang mewah',ket:'Barang yang terutang PPnBM. PPN 12% penuh dari harga jual.',trx:'Normal',lamp:'IA5',xl:'Barang mewah (PPN 12% penuh)'},
  k07:{nama:'Tidak dipungut (07)',ket:'Ada fasilitas PPN tidak dipungut.',trx:'07',lamp:'IA9',xl:'PPN tidak dipungut (kode 07)'},
  k08:{nama:'Dibebaskan (08)',ket:'Ada fasilitas PPN dibebaskan.',trx:'08',lamp:'IA9',xl:'PPN dibebaskan (kode 08)'},
  non:{nama:'Tidak terutang PPN',ket:'Bukan objek PPN. PPN nol.',trx:'NoVAT',lamp:'IB',xl:'Tidak terutang PPN'}
};
const LAMP={IA5:{no:'I.A.5',nama:'Penyerahan digunggung yang PPN-nya dipungut'},IA9:{no:'I.A.9',nama:'Penyerahan digunggung yang mendapat fasilitas'},IB:{no:'I.B',nama:'Penyerahan yang tidak terutang PPN'}};
const TAG=['TrxCode','BuyerName','BuyerIdOpt','BuyerIdNumber','GoodServiceOpt','SerialNo','TransactionDate','TaxBaseSellingPrice','OtherTaxBaseSellingPrice','VAT','STLG','Info'];
const penuh12=(perl,tgl)=>perl==='mewah'&&!(tgl&&tgl<'2025-02-01'); // Januari 2025: masa transisi PMK 131/2024
function hitungDari(dpp,perl,tgl){
  if(perl==='non') return {dpp,dppl:dpp,ppn:0};
  const dppl=penuh12(perl,tgl)?dpp:bagi(11*dpp,12);
  return {dpp,dppl,ppn:bagi(12*dppl,100)};
}
/* o: {perl,tgl,nilai,termasuk,ppnbm,khusus,dppl,ppn} */
function hitung(o){
  const n=Math.round(o.nilai)||0,bm=Math.round(o.ppnbm)||0,kena=o.perl==='umum'||o.perl==='mewah';
  if(o.khusus){ const p=Math.round(o.ppn)||0; return {dpp:o.termasuk&&kena?n-bm-p:n,dppl:Math.round(o.dppl)||0,ppn:p}; }
  const dpp=o.termasuk&&kena?bagi(100*(n-bm),penuh12(o.perl,o.tgl)?112:111):n;
  return hitungDari(dpp,o.perl,o.tgl);
}
/* ===== 2. PEMERIKSAAN: setiap temuan punya alasan dan cara memperbaiki ===== */
const ATURAN={
  npwp_kosong:['salah','NPWP penjual belum diisi','Coretax mencocokkan TIN di XML dengan NPWP yang sedang login.','Isi 16 angka NPWP di langkah 1.'],
  npwp_15:['salah','NPWP masih format lama 15 digit','Coretax memakai NPWP 16 digit.','Badan: tambahkan angka 0 di depan. Orang pribadi: pakai NIK.'],
  npwp_22:['salah','Yang diisi adalah NITKU (22 digit), bukan NPWP','TIN di XML harus 16 digit. NITKU adalah nomor tempat kegiatan usaha.','Pakai 16 angka pertama.'],
  npwp_salah:['salah','NPWP penjual bukan 16 angka','TIN harus tepat 16 angka tanpa titik, strip, atau spasi.','Periksa lagi di profil Coretax atau kartu NPWP.'],
  npwp_nol:['salah','NPWP penjual berisi angka yang sama semua','Nomor 0000000000000000 hanya untuk pembeli yang tidak diketahui, bukan untuk penjual.','Isi NPWP PKP yang melapor.'],
  masa:['salah','Masa atau tahun pajak belum benar','TaxPeriodMonth harus 1 sampai 12 dan TaxPeriodYear 4 angka.','Pilih masa dan tahun di langkah 1.'],
  masa_lama:['salah','Masa pajak sebelum Januari 2025','SPT Masa PPN sebelum 2025 tidak memakai skema XML Coretax ini.','Periksa tahun pajaknya. Pembetulan masa lama mengikuti saluran lamanya.'],
  masa_depan:['salah','Masa pajak belum dimulai','SPT Masa dibuat untuk masa yang sudah berjalan.','Periksa bulan dan tahun.'],
  kosong:['salah','Belum ada transaksi','Coretax butuh paling sedikit satu RetailInvoice.','Tambahkan penjualan di langkah 2.'],
  tgl:['salah','Tanggal kosong atau tidak terbaca','TransactionDate wajib berisi tanggal yang benar-benar ada.','Isi tanggal seperti 31/01/2026. Di Excel, pastikan selnya tanggal, bukan teks bebas.'],
  tgl_masa:['salah','Tanggal di luar masa pajak','Tanggal transaksi harus jatuh di bulan yang dilaporkan.','Ganti tanggalnya, atau ganti masa pajak bila yang keliru masanya.'],
  tgl_depan:['cek','Tanggal belum terjadi','Tanggal transaksi lebih besar dari tanggal hari ini.','Abaikan bila memakai tanggal akhir bulan untuk gunggungan. Selain itu, perbaiki.'],
  perl:['salah','Perlakuan PPN atau TrxCode tidak dikenal','Coretax hanya mengenal Normal, 07, 08, dan NoVAT.','Pilih salah satu perlakuan PPN yang tersedia.'],
  jenis:['salah','Barang atau jasa belum dipilih','GoodServiceOpt hanya boleh A (barang) atau B (jasa).','Pilih Barang atau Jasa. Bila campur, pisahkan menjadi dua baris.'],
  nilai:['salah','Nilai penjualan kosong atau tidak terbaca','TaxBaseSellingPrice harus angka bulat lebih dari 0.','Ketik angka saja, misalnya 1500000.'],
  nilai_neg:['salah','Nilai penjualan nol atau minus','Alat ini tidak membuat baris minus karena kami belum menemukan petunjuk resmi yang membolehkannya.','Transaksi yang dibatalkan: jangan dimasukkan ke gunggungan. Untuk retur, tanyakan perlakuannya ke KPP atau Kring Pajak 1500200.'],
  uang:['salah','DPP nilai lain, PPN, atau PPnBM tidak terbaca','Ketiganya wajib angka bulat 0 atau lebih.','Isi angkanya. Bila tidak ada PPnBM, isi 0.'],
  non_ppn:['salah','Tidak terutang PPN, tetapi PPN-nya tidak nol','NoVAT berarti tidak ada PPN sama sekali.','Nolkan PPN, atau ganti perlakuannya bila memang kena PPN.'],
  r_lebih:['cek','PPN dihitung 12% dari harga jual, padahal DPP nilai lainnya 11/12','PPN seharusnya 12% × DPP nilai lain. Dengan angka ini PPN yang disetor kelebihan.','Tekan "Hitung ulang dengan rumus umum".'],
  r_dppl:['cek','PPN sudah 11%, tetapi DPP nilai lain masih sama dengan harga jual','PPN = 12% × DPP nilai lain. Kalau DPP nilai lain sama dengan harga jual, PPN-nya tidak cocok.','Isi DPP nilai lain dengan 11/12 × harga jual, atau tekan "Hitung ulang dengan rumus umum".'],
  r_kurang:['cek','PPN dihitung 11% dari DPP nilai lain','Pengurangnya terhitung dua kali: sudah dikali 11/12, tarifnya diturunkan lagi. PPN menjadi kurang bayar.','Tarifnya 12% × DPP nilai lain. Tekan "Hitung ulang dengan rumus umum".'],
  r_beda:['cek','DPP nilai lain atau PPN tidak mengikuti rumus umum','Bisa benar bila memakai nilai lain atau besaran tertentu yang diatur khusus. Bisa juga salah hitung.','Pastikan ada dasar aturannya. Bila tidak ada, tekan "Hitung ulang dengan rumus umum".'],
  mewah_impor:['cek','Dihitung sebagai barang mewah (12% penuh)','DPP nilai lain sama dengan harga jual dan PPN 12%. Itu hanya untuk barang yang terutang PPnBM.','Bila barangnya bukan barang mewah, tekan "Hitung ulang dengan rumus umum".'],
  bm_umum:['cek','Ada PPnBM di penjualan yang bukan barang mewah','PPnBM hanya dikenakan atas barang mewah.','Ganti perlakuan ke Barang mewah, atau nolkan PPnBM.'],
  id:['salah','NIK/NPWP pembeli bukan 16 angka','BuyerIdNumber harus tepat 16 angka.','Perbaiki, atau kosongkan supaya diisi 16 angka nol.'],
  id_nama:['cek','Ada NIK/NPWP pembeli tanpa nama','Identitas yang setengah terisi menyulitkan pencocokan.','Lengkapi namanya, atau kosongkan nomornya.'],
  id_npwp:['cek','Pembeli memakai NPWP badan','Digunggung ditujukan untuk konsumen akhir yang tidak memakai barang/jasa untuk usaha.','Bila pembelinya badan usaha, pertimbangkan e-Faktur biasa supaya PPN-nya bisa dikreditkan pembeli.'],
  ganda:['cek','Ada baris yang persis sama','Bisa jadi memang dua transaksi, bisa juga terketik atau terunggah dua kali.','Bandingkan dengan catatan penjualan, lalu hapus bila dobel.'],
  bulat:['info','Ada nilai desimal yang dibulatkan','SPT Masa PPN memakai rupiah penuh: di bawah 0,5 turun, 0,5 ke atas naik.','Tidak perlu tindakan.'],
  satu_baris:['info','Penjualan ditulis sebagai gunggungan','Coretax menerima satu baris kumulatif.','Simpan kertas kerja yang membuktikan angka itu adalah jumlah transaksi sebulan.'],
  /* khusus file XML */
  x_urut:['salah','Urutan kolom XML tidak sesuai template DJP','Template DJP menetapkan urutan kolom yang tetap.','Tekan "Perbaiki dan buat ulang".'],
  x_kurang:['salah','Ada kolom XML yang hilang','Semua kolom wajib ada, walaupun isinya kosong.','Tekan "Perbaiki dan buat ulang", lalu periksa nilainya.'],
  x_asing:['salah','Ada kolom XML yang tidak dikenal','Nama kolom harus persis seperti template, termasuk huruf besar dan kecilnya.','Tekan "Perbaiki dan buat ulang" untuk membuang kolom itu.'],
  x_desimal:['salah','Ada angka desimal di DPP, DPP nilai lain, PPN, atau PPnBM','Ini penyebab umum galat IA6FormListDomestic… TotalSellingPrice. Pasal 129 PER-11/PJ/2025 meminta rupiah penuh.','Tekan "Perbaiki dan buat ulang". Angkanya dibulatkan otomatis.'],
  x_pisah:['salah','Angka memakai titik/koma pemisah atau Rp','XML hanya menerima angka polos, misalnya 1500000.','Tekan "Perbaiki dan buat ulang".'],
  x_tgl:['salah','Format tanggal bukan YYYY-MM-DD','Di dalam XML, 31 Januari 2026 ditulis 2026-01-31.','Tekan "Perbaiki dan buat ulang".'],
  x_idopt:['cek','BuyerIdOpt bukan NIK atau NPWP','Contoh XML DJP memakai NPWP atau NIK, sedangkan tabel kode di Excel-nya menulis TIN.','Lebih aman pakai NIK atau NPWP. "Perbaiki dan buat ulang" menyesuaikannya.'],
  x_campur:['cek','Satu file berisi beberapa lampiran','I.A.5, I.A.9, dan I.B diunggah di tombol yang berbeda.','Tekan "Perbaiki dan buat ulang". File dipisah per lampiran.']
};
function periksa(h,rows,opt={}){
  const m=new Map(),add=(k,i)=>{ if(!m.has(k)) m.set(k,[]); if(i!=null&&m.get(k).at(-1)!==i) m.get(k).push(i); };
  (opt.awal||[]).forEach(([k,i])=>add(k,i));
  const n=String(h.npwp||''),kini=opt.kini||new Date(),kiniTgl=`${kini.getFullYear()}-${dua(kini.getMonth()+1)}-${dua(kini.getDate())}`;
  if(!n) add('npwp_kosong'); else if(/^\d{15}$/.test(n)) add('npwp_15'); else if(/^\d{22}$/.test(n)) add('npwp_22'); else if(!/^\d{16}$/.test(n)) add('npwp_salah'); else if(/^(\d)\1{15}$/.test(n)) add('npwp_nol');
  const b=+h.bulan,t=+h.tahun,sah=Number.isInteger(b)&&b>=1&&b<=12&&Number.isInteger(t)&&t>=1000&&t<=9999;
  if(!sah) add('masa'); else if(t<2025) add('masa_lama'); else if(`${t}-${dua(b)}-01`>kiniTgl) add('masa_depan');
  if(!rows.length) add('kosong');
  const lihat=new Set(),masa=sah?`${t}-${dua(b)}`:'';
  rows.forEach((r,i)=>{
    if(!r.tgl) add('tgl',i); else if(masa&&r.tgl.slice(0,7)!==masa) add('tgl_masa',i); else if(r.tgl>kiniTgl) add('tgl_depan',i);
    if(!PERL[r.perl]) add('perl',i);
    if(r.jenis!=='A'&&r.jenis!=='B') add('jenis',i);
    if(!Number.isFinite(r.dpp)) add('nilai',i); else if(r.dpp<=0) add('nilai_neg',i);
    if(![r.dppl,r.ppn,r.ppnbm].every(x=>Number.isFinite(x)&&x>=0)) add('uang',i);
    else if(r.dpp>0&&PERL[r.perl]){
      if(r.perl==='non'){ if(r.ppn!==0) add('non_ppn',i); else if(r.dppl!==r.dpp) add('r_beda',i); }
      else{
        const x=hitungDari(r.dpp,r.perl,r.tgl),dekat=(a,b)=>Math.abs(a-b)<=1,l11=bagi(11*r.dpp,12);
        if(!(dekat(x.dppl,r.dppl)&&dekat(x.ppn,r.ppn)))
          add(dekat(r.dppl,l11)&&dekat(r.ppn,bagi(12*r.dpp,100))?'r_lebih':dekat(r.dppl,r.dpp)&&dekat(r.ppn,bagi(11*r.dpp,100))?'r_dppl':dekat(r.dppl,l11)&&dekat(r.ppn,bagi(11*r.dppl,100))?'r_kurang':'r_beda',i);
        else if(r.perl==='mewah'&&r.impor) add('mewah_impor',i);
      }
      if(r.ppnbm>0&&(r.perl==='umum'||r.perl==='non')) add('bm_umum',i);
    }
    if(r.idn&&!/^\d{16}$/.test(r.idn)) add('id',i);
    else if(r.idn&&r.idn!==NOL16){ if(!r.nama||r.nama==='-') add('id_nama',i); if((r.idopt||jenisId(r.idn))==='NPWP') add('id_npwp',i); }
    if(r.bulat) add('bulat',i);
    const k=[r.tgl,r.perl,r.jenis,r.dpp,r.nota,r.nama,r.idn].join('|'); if(lihat.has(k)) add('ganda',i); lihat.add(k);
  });
  if(rows.length&&rows.length<=5&&rows.some(r=>!r.nota||r.nota==='-')) add('satu_baris');
  const u={salah:0,cek:1,info:2};
  return [...m].map(([kode,idx])=>{ const [lvl,judul,kenapa,cara]=ATURAN[kode]; return {kode,lvl,judul,kenapa,cara,idx}; }).sort((a,b)=>u[a.lvl]-u[b.lvl]);
}

/* ===== 3. TULIS & BACA XML ===== */
function buatXml(h,rows){
  const isi=rows.map(r=>{
    const id=r.idn||NOL16,v=[PERL[r.perl].trx,r.nama||'-',r.idopt||jenisId(id),id,r.jenis,r.nota||'-',r.tgl,r.dpp,r.dppl,r.ppn,r.ppnbm||0,r.info||'ok'];
    return '\t\t<RetailInvoice>\n'+TAG.map((t,i)=>`\t\t\t<${t}>${xesc(v[i])}</${t}>\n`).join('')+'\t\t</RetailInvoice>\n';
  }).join('');
  return `<?xml version="1.0" encoding="utf-8"?>\n<RetailInvoiceBulk xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="schema.xsd">\n\t<TIN>${xesc(h.npwp)}</TIN>\n\t<TaxPeriodMonth>${+h.bulan}</TaxPeriodMonth>\n\t<TaxPeriodYear>${+h.tahun}</TaxPeriodYear>\n\t<ListOfRetailInvoice>\n${isi}\t</ListOfRetailInvoice>\n</RetailInvoiceBulk>\n`;
}
function tebakPerl(trx,dpp,dppl,ppn,tgl){
  const k={'07':'k07','7':'k07','08':'k08','8':'k08',novat:'non'}[String(trx).trim().toLowerCase()];
  if(k) return k; if(String(trx).trim().toLowerCase()!=='normal') return '';
  return penuh12('mewah',tgl)&&dppl===dpp&&Math.abs(ppn-bagi(12*dpp,100))<=1?'mewah':'umum';
}
const LAIN={TaxInvoiceBulk:'faktur pajak keluaran (e-Faktur)',InputTaxInvoiceReturn:'retur faktur pajak masukan',VATandSTLGCollectedByOtherCollector:'Lampiran C (PPN dipungut pihak lain)'};
function bacaXml(teks){
  const buka=bukaXml(teks); if(buka.fatal) return buka; const akar=buka.akar,gagal=(judul,kenapa,cara,ke)=>({fatal:{judul,kenapa,cara,ke}});
  if(akar.localName!=='RetailInvoiceBulk') return gagal(LAIN[akar.localName]?`Ini XML ${LAIN[akar.localName]}, bukan digunggung`:`Akar XML adalah <${akar.localName}>, bukan <RetailInvoiceBulk>`,'Setiap jenis XML punya tempat unggah sendiri di Coretax.','Pakai XML digunggung (Retail) untuk lampiran I.A.5, I.A.9, atau I.B.',akar.localName==='InputTaxInvoiceReturn'?'retur':'');
  const anak=(n,t)=>[...n.children].find(c=>c.localName===t),isi=(n,t)=>(anak(n,t)?.textContent??'').trim();
  const awal=[],h={npwp:isi(akar,'TIN'),bulan:isi(akar,'TaxPeriodMonth'),tahun:isi(akar,'TaxPeriodYear')};
  const kep=[...akar.children].map(c=>c.localName),wajib=['TIN','TaxPeriodMonth','TaxPeriodYear','ListOfRetailInvoice'];
  if(wajib.some(t=>!kep.includes(t))) awal.push(['x_kurang']); else if(kep.some(t=>!wajib.includes(t))) awal.push(['x_asing']); else if(kep.join()!==wajib.join()) awal.push(['x_urut']);
  const daftar=anak(akar,'ListOfRetailInvoice'),lampiran=new Set();
  const rows=[...(daftar?.children??[])].filter(n=>n.localName==='RetailInvoice').map((n,i)=>{
    const ada=[...n.children].map(c=>c.localName);
    if(TAG.some(t=>!ada.includes(t))) awal.push(['x_kurang',i]);
    if(ada.some(t=>!TAG.includes(t))) awal.push(['x_asing',i]);
    const dikenal=ada.filter(t=>TAG.includes(t)); if(dikenal.join()!==TAG.filter(t=>ada.includes(t)).join()) awal.push(['x_urut',i]);
    const uang=t=>{ const s=isi(n,t); if(/^-?\d+$/.test(s)) return +s; const desi=/^-?\d+\.\d+$/.test(s),a=desi?angka(+s):angka(s); if(a) awal.push([desi||a.desimal?'x_desimal':'x_pisah',i]); return a?a.n:NaN; };
    const tt=isi(n,'TransactionDate'),tgl=bacaTgl(tt); if(tgl&&!/^\d{4}-\d{2}-\d{2}$/.test(tt)) awal.push(['x_tgl',i]);
    const dpp=uang('TaxBaseSellingPrice'),dppl=uang('OtherTaxBaseSellingPrice'),ppn=uang('VAT'),bm=ada.includes('STLG')?uang('STLG'):0;
    const op=isi(n,'BuyerIdOpt'),idn=isi(n,'BuyerIdNumber'); if(op!=='NIK'&&op!=='NPWP') awal.push(['x_idopt',i]);
    const perl=tebakPerl(isi(n,'TrxCode'),dpp,dppl,ppn,tgl); if(perl) lampiran.add(PERL[perl].lamp);
    return {tgl,perl,jenis:isi(n,'GoodServiceOpt'),dpp,dppl,ppn,ppnbm:bm,nota:isi(n,'SerialNo'),nama:isi(n,'BuyerName'),idn,idopt:op==='NPWP'||op==='TIN'?'NPWP':'NIK',info:isi(n,'Info'),khusus:true,impor:true,lbl:`transaksi ke-${i+1}`};
  });
  if(lampiran.size>1) awal.push(['x_campur']);
  return {h,rows,awal};
}

/* ===== 4. BACA EXCEL DIGUNGGUNG ===== */
Object.assign(ATURAN,{
  xl_npwp:['cek','NPWP di Excel tersimpan sebagai angka, bukan teks','Excel hanya menyimpan 15 angka. Angka ke-16 diam-diam berubah menjadi 0.','Cocokkan angka terakhir NPWP di langkah 1 dengan kartu NPWP.'],
  xl_id:['cek','NIK/NPWP pembeli di Excel tersimpan sebagai angka','Excel hanya menyimpan 15 angka. Angka ke-16 bisa berubah menjadi 0.','Ubah format sel menjadi Teks, lalu ketik ulang nomornya.'],
  xl_termasuk:['cek','Pilihan sudah/belum termasuk PPN di Excel kosong','Tanpa pilihan itu, nilai penjualan dianggap belum termasuk PPN.','Isi sel "Nilai penjualan yang diketik", lalu unggah lagi bila nilainya sudah termasuk PPN.'],
  xl_khusus:['salah','DPP nilai lain khusus atau PPN khusus hanya terisi salah satu','Keduanya harus diisi bersama supaya hitungannya lengkap.','Isi keduanya, atau kosongkan keduanya.']
});
async function bacaExcel(buf){
  let x; try{ x=await bacaXlsx(buf); }catch(e){ return {fatal:{judul:'File Excel tidak bisa dibuka',kenapa:'File ini bukan .xlsx, terkunci sandi, atau rusak. Format .xls lama juga tidak didukung.',cara:'Buka di Excel, pilih Simpan Sebagai, lalu pilih Excel Workbook (.xlsx).'}}; }
  const awal=[],rows=[],uang=(v,r)=>{ if(v==null) return 0; const a=angka(v); if(a?.desimal) r.bulat=true; return a?a.n:NaN; };
  // a. template halaman ini
  let s=x.sheet.find(q=>q.nama==='Isi Data')||x.sheet.find(q=>q.nama!=='Contoh'&&/^Perlakuan PPN/.test(q.baris.get(9)?.[3]||''));
  if(s&&/^Perlakuan PPN/.test(s.baris.get(9)?.[3]||'')){
    const g=(r,c)=>s.baris.get(r)?.[c],mode=String(g(6,3)||''),termasuk=/^sudah/i.test(mode);
    const h={npwp:teksId(g(3,3),awal,'xl_npwp'),bulan:BULAN.indexOf(g(4,3))+1||angka(g(4,3))?.n||'',tahun:angka(g(5,3))?.n||''};
    for(const [no,c] of s.baris){ if(no<10||![2,3,4,5,6,7,8,9,10,11].some(k=>c[k]!=null)) continue;
      const i=rows.length,r={nota:String(c[6]??''),nama:String(c[8]??''),idn:teksId(c[9],awal,'xl_id',i),lbl:`Excel baris ${no}`};
      r.tgl=bacaTgl(c[2],x.th1904); r.perl=Object.keys(PERL).find(k=>PERL[k].xl===c[3])||''; r.jenis={barang:'A',jasa:'B'}[String(c[4]||'').toLowerCase()]||''; r.ppnbm=uang(c[7],r);
      const nilai=c[5]==null?NaN:uang(c[5],r); r.khusus=c[10]!=null&&c[11]!=null; if((c[10]!=null)!==(c[11]!=null)) awal.push(['xl_khusus',i]);
      const kl=uang(c[10],r),kp=uang(c[11],r);
      Object.assign(r,Number.isFinite(nilai)?hitung({perl:r.perl,tgl:r.tgl,nilai,termasuk,ppnbm:r.ppnbm,khusus:r.khusus,dppl:kl,ppn:kp}):{dpp:NaN,dppl:0,ppn:0});
      if(r.khusus&&!(Number.isFinite(kl)&&Number.isFinite(kp))) r.ppn=NaN;
      rows.push(r); }
    if(!mode&&rows.some(r=>r.perl==='umum'||r.perl==='mewah')) awal.push(['xl_termasuk']);
    return {h,rows,awal,asal:'template halaman ini'};
  }
  // b. template Retail DJP
  for(s of x.sheet) for(const [no,c] of s.baris){
    const peta={}; for(const k in c) if(typeof c[k]==='string'&&TAG.includes(c[k])) peta[c[k]]=k; if(!peta.TrxCode||!peta.TaxBaseSellingPrice) continue;
    const h={npwp:'',bulan:'',tahun:''}; for(const [q,o] of s.baris) if(q<no) for(const k in o){ const v=o[+k+1]; if(/^NPWP/i.test(o[k])) h.npwp=teksId(v,awal,'xl_npwp'); if(/^Masa/i.test(o[k])) h.bulan=angka(v)?.n||''; if(/^Tahun/i.test(o[k])) h.tahun=angka(v)?.n||''; }
    if(!/^\d*$/.test(h.npwp)) h.npwp='';
    for(const [q,o] of s.baris){ if(q<=no) continue; const g=t=>o[peta[t]]; if(String(g('TrxCode')).toUpperCase()==='END'||['TrxCode','TransactionDate','TaxBaseSellingPrice'].every(t=>g(t)==null)) continue; const i=rows.length,r={lbl:`Excel baris ${q}`,khusus:true,impor:true};
      r.tgl=bacaTgl(g('TransactionDate'),x.th1904); r.dpp=g('TaxBaseSellingPrice')==null?NaN:uang(g('TaxBaseSellingPrice'),r); r.dppl=g('OtherTaxBaseSellingPrice')==null?NaN:uang(g('OtherTaxBaseSellingPrice'),r); r.ppn=g('VAT')==null?NaN:uang(g('VAT'),r); r.ppnbm=uang(g('STLG'),r);
      r.perl=tebakPerl(g('TrxCode')??'',r.dpp,r.dppl,r.ppn,r.tgl); r.jenis=String(g('GoodServiceOpt')||''); r.nota=String(g('SerialNo')??''); r.nama=String(g('BuyerName')??''); r.idn=teksId(g('BuyerIdNumber'),awal,'xl_id',i); r.idopt=/^(NPWP|TIN)$/i.test(g('BuyerIdOpt')||'')?'NPWP':'NIK'; r.info=String(g('Info')??''); rows.push(r); }
    return {h,rows,awal,asal:'template Retail DJP'};
  }
  return {fatal:{judul:'Susunan Excel tidak dikenali',kenapa:'Halaman ini membaca template sendiri (sheet "Isi Data") atau template Retail DJP (kolom TrxCode dan seterusnya).',cara:'Unduh template di bawah, salin datamu ke sana, lalu unggah lagi.'}};
}

/* ===== 5. KERTAS KERJA ===== */
function kertasKerja(h,rows){
  const L=[],sel=(v,s)=>typeof v==='number'?`<c s="${s??1}"><v>${v}</v></c>`:`<c t="inlineStr" s="${s??0}"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`,br=(a,s)=>L.push(`<row>${a.map(v=>sel(v,s)).join('')}</row>`);
  br(['Kertas kerja PPN digunggung'],2); br(['NPWP',String(h.npwp)]); br(['Masa pajak',`${BULAN[h.bulan-1]||''} ${h.tahun}`]); br([]);
  br(['Lampiran','Jumlah baris','DPP / harga jual','DPP nilai lain','PPN','PPnBM'],2);
  for(const k in LAMP){ const q=rows.filter(r=>PERL[r.perl]?.lamp===k); if(q.length) br([LAMP[k].no,q.length,...['dpp','dppl','ppn','ppnbm'].map(f=>q.reduce((a,r)=>a+(r[f]||0),0))]); }
  br([]); br(['No','Tanggal','Perlakuan PPN','Barang/Jasa','DPP / harga jual','DPP nilai lain','PPN','PPnBM','No. nota','Nama pembeli','NIK/NPWP pembeli','Lampiran'],2);
  rows.forEach((r,i)=>br([i+1,tglId(r.tgl),PERL[r.perl]?.nama||'?',r.jenis==='A'?'Barang':'Jasa',r.dpp,r.dppl,r.ppn,r.ppnbm||0,r.nota||'-',r.nama||'-',r.idn||NOL16,LAMP[PERL[r.perl]?.lamp]?.no||'?'].map(v=>typeof v==='number'&&!Number.isFinite(v)?'?':v)));
  const X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',M='http://schemas.openxmlformats.org/',W=[12,14,24,16,20,18,18,16,18,24,22,10];
  return zipSimpan([
    ['[Content_Types].xml',`${X}<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels',`${X}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${M}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',`${X}<workbook xmlns="${M}spreadsheetml/2006/main" xmlns:r="${M}officeDocument/2006/relationships"><sheets><sheet name="Kertas Kerja" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',`${X}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${M}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${M}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',`${X}<styleSheet xmlns="${M}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`],
    ['xl/worksheets/sheet1.xml',`${X}<worksheet xmlns="${M}spreadsheetml/2006/main"><cols>${W.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${L.join('')}</sheetData></worksheet>`]]);
}

/* ===== 6. SIMPAN KE EXCEL ===== */
const isiAsli=v=>v&&v!=='-'?v:null;
const xlDigunggung={
  taxyapper:(b64,h,rows)=>isiTemplate(b64,{'Isi Data':xml=>isiTabel(xml,10,rows.map(r=>{ const x=hitungDari(r.dpp,r.perl,r.tgl),kh=r.perl&&r.dpp>0&&(x.dppl!==r.dppl||x.ppn!==r.ppn);
    return {B:seriTgl(r.tgl),C:PERL[r.perl]?.xl,D:{A:'Barang',B:'Jasa'}[r.jenis],E:r.dpp,F:isiAsli(r.nota),G:r.ppnbm||null,H:isiAsli(r.nama),I:r.idn===NOL16?null:r.idn,J:kh?r.dppl:null,K:kh?r.ppn:null}; }),
    {C3:h.npwp,C4:BULAN[h.bulan-1],C5:+h.tahun||null,C6:'Belum termasuk PPN'})}),
  djp:(b64,h,rows)=>{ const z=4+Math.max(rows.length,1),T='BCDEFGHIJKLM',G=[10,11,11,11,11,14,26,27,17,17,12,13],kol=t=>`Table19[[#This Row],[${t}]]`;
    const baris=rows.map((r,i)=>{ const n=5+i,l=bagi(11*r.dpp,12),nota=r.nota||'-',v=[PERL[r.perl]?.trx,r.nama||'-',r.idopt||jenisId(r.idn),r.idn||NOL16,r.jenis,/^[1-9]\d{0,14}$/.test(nota)?+nota:nota,seriTgl(r.tgl),r.dpp,
        r.dppl===l?{f:`ROUND(11/12*${kol('TaxBaseSellingPrice')}, 0)`,v:l}:r.dppl,r.ppn===bagi(12*r.dppl,100)?{f:`ROUND(${kol('OtherTaxBaseSellingPrice')}*12%,0)`,v:r.ppn}:r.ppn,r.ppnbm||0,r.info||'ok'];
      return `<row r="${n}">${v.map((x,k)=>selXl(T[k]+n,G[k],x)).join('')}</row>`; }).join('')||'<row r="5"/>';
    return isiTemplate(b64,{DATA:xml=>isiSel(xml,{B1:h.npwp,B2:+h.bulan||null,B3:+h.tahun||null}).replace('</sheetData>',baris+'</sheetData>').replace(/([A-Z]\d+:[A-Z])30\b/g,`$1${z}`),
      'xl/tables/table1.xml':xml=>xml.replace(/B4:M30/g,`B4:M${z}`),'xl/workbook.xml':xml=>xml.replace('$M$30',`$M$${z}`)}); }
};
