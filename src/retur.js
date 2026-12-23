/* ===== 1. ATURAN & HITUNGAN RETUR ===== */
const SATUAN=@@SATUAN@@;
const NAMA_SAT=Object.fromEntries(SATUAN);
const RUMUS={
  lain:{nama:'11/12 × 12%',ket:'DPP nilai lain. Umum untuk faktur 2025 ke atas.',xl:'11/12 x 12% (DPP nilai lain)',f:11/12,t:12,flag:true},
  penuh:{nama:'12% penuh',ket:'Barang mewah, atau DPP nilai lain sama dengan harga.',xl:'12% penuh',f:1,t:12,flag:false},
  p11:{nama:'11%',ket:'Faktur April 2022 sampai 2024.',xl:'11% (faktur sebelum 2025)',f:1,t:11,flag:false},
  sendiri:{nama:'Isi sendiri',ket:'Besaran tertentu atau tarif lain. Salin dari faktur.',xl:'Isi sendiri'}
};
const r2=x=>{ const s=x<0?-1:1; return s*Math.round(Math.abs(x)*100+1e-6)/100; };
const rp2=n=>Number.isFinite(n)?n.toLocaleString('id-ID',{maximumFractionDigits:2}):'?';
const HDR=['InvoiceNumber','SellerTIN','ReturnDate','ReturnTaxBase','ReturnOtherTaxBase','ReturnVAT','ReturnSTLG'];
const ROW=['Type','Name','Code','Quantity','Unit','UnitPrice','STLGRate','ReturnQuantity','ReturnDiscount','ReturnTaxBase','ReturnOtherTaxBase','ReturnOtherTaxBaseCheck','ReturnVAT','ReturnSTLG'];
const FTR=['ReturnTaxBaseTotal','ReturnOtherTaxBaseTotal','ReturnVATTotal','ReturnSTLGTotal'];
/* 17 digit: 2 kode, 2 status, 2 tahun, 11 urut. 16 digit (lama): 2 kode, 1 status, 3 kode seri, 2 tahun, 8 urut. */
function bedahNomor(n){
  if(/^\d{17}$/.test(n)) return {kode:n.slice(0,2),ganti:n.slice(2,4)!=='00',tahun:2000+ +n.slice(4,6)};
  if(/^\d{16}$/.test(n)) return {kode:n.slice(0,2),ganti:n[2]!=='0',tahun:2000+ +n.slice(6,8)};
  return null;
}
function tebakRumus(n){ const b=bedahNomor(n); return !b?'lain':b.kode==='05'||b.tahun<22+2000?'sendiri':b.tahun<2025?'p11':b.kode==='01'?'penuh':'lain'; }
const barangBaru=()=>({jenis:'A',nama:'',kode:'',qty:NaN,unit:'',harga:NaN,rqty:NaN,df:0,dr:0,tb:0,dppl:0,ppn:0});
const fakturBaru=(tgl='')=>({no:'',penjual:'',tgl,rumus:'lain',auto:true,barang:[barangBaru()]});
const aturDiskon=b=>{ if(b.df>0&&b.qty>0) b.dr=r2(b.df*(b.rqty||0)/b.qty); };
function hitungBarang(b,rumus){
  const dpp=r2((b.rqty||0)*(b.harga||0)-(b.dr||0)),R=RUMUS[rumus],bm=r2((b.tb||0)*dpp/100);
  if(rumus==='sendiri') return {...b,dpp,dppl:b.rqty>0?b.dppl:0,ppn:b.rqty>0?b.ppn:0,bm,flag:b.rqty>0&&b.dppl!==dpp};
  const dppl=r2(dpp*R.f); return {...b,dpp,dppl,ppn:r2(dppl*R.t/100),bm,flag:R.flag};
}
function hitungFaktur(f){ const B=f.barang.map(b=>hitungBarang(b,f.rumus)),j=k=>Math.floor(r2(B.reduce((a,b)=>a+(b[k]||0),0))+.5),t={dpp:j('dpp'),dppl:j('dppl'),ppn:j('ppn'),bm:j('bm')}; return {...f,B,hdr:t,ftr:t}; }
function kenaliRumus(B){ // mencocokkan angka jadi dengan rumus
  const q=B.filter(b=>b.dpp>0); if(!q.length) return ''; const dekat=(a,b)=>Math.abs(a-b)<=1;
  return ['lain','penuh','p11'].find(k=>q.every(b=>{ const d=b.dpp*RUMUS[k].f; return dekat(b.dppl,d)&&dekat(b.ppn,d*RUMUS[k].t/100); }))||'';
}

/* ===== 2. PEMERIKSAAN ===== */
const PB='Tekan "Perbaiki dan buat ulang".';
const ATURAN={
  npwp:['salah','NPWP pembeli belum tepat 16 angka','TIN di XML adalah NPWP pihak yang meretur dan harus sama dengan akun Coretax yang dipakai.','Isi 16 angka di langkah 1.'],
  kosong:['salah','Belum ada faktur','XML retur butuh paling sedikit satu faktur.','Isi nomor faktur dan barangnya di langkah 2.'],
  no:['salah','Nomor faktur bukan 17 angka','Faktur Coretax bernomor 17 angka. Faktur lama dari e-Faktur Desktop bernomor 16 angka.','Salin dari PDF faktur. Titik dan strip boleh ikut, nanti dibuang otomatis.'],
  ganda:['salah','Nomor faktur yang sama muncul lebih dari sekali','Satu faktur cukup satu blok yang memuat semua barangnya.','Gabungkan barangnya ke faktur yang pertama, lalu hapus yang kedua.'],
  penjual:['salah','NPWP penjual bukan 16 angka','Penjual harus sama dengan yang tertulis di faktur.','Salin dari faktur atau dari daftar Pajak Masukan di Coretax.'],
  sama:['salah','NPWP penjual sama dengan NPWP pembeli','Retur pajak masukan dibuat oleh pembeli atas faktur dari pihak lain.','Periksa kedua NPWP. Penjual ada di bagian atas faktur.'],
  tgl:['salah','Tanggal retur kosong atau tidak terbaca','Tanggal retur wajib diisi.','Isi tanggal barang dikembalikan.'],
  tgl_depan:['salah','Tanggal retur belum terjadi','Nota retur dibuat saat barang dikembalikan, jadi tanggalnya tidak bisa di masa depan.','Periksa tanggalnya.'],
  tgl_dulu:['salah','Tanggal retur lebih awal dari tahun faktur','Barang tidak mungkin dikembalikan sebelum fakturnya terbit.','Periksa tanggal retur dan nomor fakturnya.'],
  tanpa_barang:['salah','Faktur tidak punya barang di dalam XML','Pada converter DJP, ini terjadi bila kolom Baris di DetailRetur tidak urut atau ada baris kosong. Barangnya hilang tanpa peringatan.','Lengkapi barangnya di sini. Urutannya diatur otomatis.'],
  nol:['salah','Tidak ada barang yang diretur di faktur ini','Semua jumlah diretur berisi 0.','Isi jumlah diretur paling sedikit di satu barang, atau hapus fakturnya.'],
  nama:['salah','Nama barang kosong','Nama harus sama dengan faktur yang diretur.','Salin nama barang dari faktur.'],
  jenis:['salah','Jenis barang atau jasa belum benar','Type hanya boleh A (barang) atau B (jasa).','Pilih Barang atau Jasa.'],
  kode:['salah','Kode barang bukan 6 angka','Kode memakai 6 angka. Bila di faktur tidak ada, pakai 000000.','Samakan dengan faktur, atau kosongkan supaya diisi 000000.'],
  qty:['salah','Jumlah di faktur kosong atau nol','Coretax mencocokkan jumlah ini dengan faktur asal.','Isi jumlah seperti di faktur, bukan jumlah yang diretur.'],
  unit:['salah','Satuan belum dipilih atau kodenya tidak dikenal','Satuan memakai kode DJP, misalnya UM.0021 untuk Piece.','Pilih satuan yang sama dengan faktur.'],
  harga:['salah','Harga satuan kosong atau nol','Harga satuan harus sama dengan faktur.','Isi harga satuan sebelum PPN.'],
  rqty:['salah','Jumlah diretur belum diisi','Barang yang tidak dikembalikan tetap perlu angka 0.','Isi jumlahnya, atau 0.'],
  lebih:['salah','Jumlah diretur melebihi jumlah di faktur','Coretax menolak retur yang melebihi saldo barang.','Kurangi jumlahnya. Bila barang ini pernah diretur, sisanya lebih kecil lagi.'],
  diskon:['salah','Diskon retur minus atau lebih besar dari nilai barang','DPP retur menjadi minus.','Isi diskon untuk seluruh jumlah di faktur. Bagian returnya dihitung otomatis.'],
  uang:['salah','DPP nilai lain atau PPN belum diisi','Rumus "Isi sendiri" butuh kedua angka itu untuk setiap barang yang diretur.','Hitung sebanding: jumlah diretur ÷ jumlah di faktur × nilai di faktur.'],
  dppl_lebih:['salah','DPP nilai lain lebih besar dari DPP retur','Menurut template DJP, nilainya paling besar sama dengan DPP retur.','Periksa lagi. DPP nilai lain biasanya 11/12 dari DPP.'],
  jasa:['info','Ada jasa di daftar ini','Untuk jasa yang batal, dokumennya bernama nota pembatalan. Pengisiannya sama dengan nota retur.','Tidak perlu tindakan.'],
  ganti:['cek','Nomor ini milik faktur pengganti','Angka status di nomornya bukan 0.','Pastikan yang diretur adalah faktur pengganti yang terakhir.'],
  rumus:['cek','Rumus PPN berbeda dari kebiasaan nomor faktur ini','Rumus ditebak dari kode transaksi dan tahun di nomor faktur.','Cocokkan dengan PDF faktur. Bila fakturnya memang begitu, abaikan.'],
  rumus_x:['cek','PPN tidak cocok dengan rumus umum mana pun','Bisa benar untuk besaran tertentu. Bisa juga salah hitung.','Bandingkan dengan perbandingan DPP dan PPN di faktur asal.'],
  tpl11:['salah','Faktur 2025 ke atas masih dihitung 11% tanpa DPP nilai lain','Baris contoh di template Excel DJP memakai rumus 11% dan flag "No". Untuk faktur ber-DPP nilai lain, flag harus "Yes" dan PPN 12% × 11/12.',PB],
  desimal3:['cek','Ada angka lebih dari dua desimal','Template DJP membatasi dua angka di belakang koma.','Pakai angka yang sama dengan faktur. Kelebihannya dibulatkan di XML.'],
  campur_dis:['info','Faktur berdiskon dan tanpa diskon dipisah menjadi dua file','DDTC dan Pajakku menyarankan pemisahan ini untuk menghindari diskon terhitung dua kali.','Unggah kedua filenya.'],
  /* khusus file XML */
  x_kurang:['salah','Ada kolom XML yang hilang','Semua kolom di template DJP wajib ada.',PB+' Lalu periksa isinya.'],
  x_asing:['salah','Ada kolom XML yang tidak dikenal','Nama kolom harus persis seperti template, termasuk huruf besar dan kecilnya.',PB],
  x_urut:['salah','Urutan kolom XML tidak sesuai template DJP','Template menetapkan urutan kolom yang tetap.',PB],
  x_tgl:['salah','Format tanggal bukan DD-MM-YYYY','XML retur menulis 15-12-2026. Format ini berbeda dari XML digunggung dan faktur keluaran.',PB],
  x_angka:['salah','Angka memakai koma, titik ribuan, atau Rp','XML hanya menerima angka polos dengan titik sebagai desimal, misalnya 183333.33.',PB],
  x_flag:['salah','Flag DPP nilai lain tidak sesuai angkanya','Flag harus true bila DPP nilai lain berbeda dari DPP retur, dan false bila sama.',PB],
  x_total:['salah','Total faktur tidak sama dengan jumlah barangnya','Di template DJP total diketik terpisah dan converter tidak mencocokkannya. Ini bisa memicu galat "has been altered".',PB],
  x_footer:['salah','Total di bagian atas dan bawah faktur berbeda','ReturnTaxBase, ReturnVAT, dan lainnya harus sama dengan totalnya di FooterRow.',PB],
  x_dpp:['salah','DPP retur tidak sama dengan jumlah × harga − diskon','Coretax menghitung ulang nilai ini dari data barang.',PB],
  xl_npwp:['cek','NPWP di Excel tersimpan sebagai angka, bukan teks','Excel hanya menyimpan 15 angka. Angka terakhir bisa berubah menjadi 0.','Cocokkan NPWP-nya dengan dokumen asli.'],
  xl_no:['salah','Nomor faktur di Excel tersimpan sebagai angka','Excel hanya menyimpan 15 angka dan membuang angka 0 di depan, jadi nomornya sudah berubah.','Ketik ulang nomornya di sini, atau ubah sel menjadi Teks lalu ketik ulang.'],
  xl_yatim:['salah','Ada barang tanpa nomor faktur di Excel','Baris pertama setiap faktur harus memuat nomor fakturnya.','Isi nomor fakturnya di sini.']
};
/* L: hasil hitungFaktur atau hasil baca XML ({no,penjual,tgl,rumus,B,hdr,ftr}). Lokasi temuan: [faktur, barang]. */
function periksaRetur(npwp,L,opt={}){
  const m=new Map(),add=(k,i,j)=>{ if(!m.has(k)) m.set(k,[]); const a=m.get(k); if(i!=null&&!a.some(x=>x[0]===i&&x[1]===j)) a.push([i,j]); };
  (opt.awal||[]).forEach(x=>add(...x));
  const d=opt.kini||new Date(),kini=`${d.getFullYear()}-${dua(d.getMonth()+1)}-${dua(d.getDate())}`,lihat=new Set();
  if(!/^\d{16}$/.test(npwp)||/^(\d)\1+$/.test(npwp)) add('npwp');
  if(!L.length) add('kosong');
  L.forEach((f,i)=>{
    const n=bedahNomor(f.no); if(!n) add('no',i); else { if(lihat.has(f.no)) add('ganda',i); lihat.add(f.no); if(n.ganti) add('ganti',i); }
    if(!/^\d{16}$/.test(f.penjual)||/^0+$/.test(f.penjual)) add('penjual',i); else if(f.penjual===npwp) add('sama',i);
    if(!f.tgl) add('tgl',i); else if(f.tgl>kini) add('tgl_depan',i); else if(n&&+f.tgl.slice(0,4)<n.tahun) add('tgl_dulu',i);
    if(!f.B.length) return add('tanpa_barang',i);
    f.B.forEach((b,j)=>{
      if(!b.nama) add('nama',i,j); if(b.jenis!=='A'&&b.jenis!=='B') add('jenis',i,j); else if(b.jenis==='B') add('jasa',i,j);
      if(b.kode&&!/^\d{6}$/.test(b.kode)) add('kode',i,j); if(!NAMA_SAT[b.unit]) add('unit',i,j);
      if(!(b.qty>0)) add('qty',i,j); if(!(b.harga>0)) add('harga',i,j);
      if(!(b.rqty>=0)) add('rqty',i,j); else if(b.rqty>b.qty) add('lebih',i,j);
      if(b.dr<0||b.dpp<0) add('diskon',i,j);
      if([b.qty,b.rqty,b.harga].some(x=>Number.isFinite(x)&&Math.abs(r2(x)-x)>1e-7*Math.max(1,x))) add('desimal3',i,j);
      if(b.rqty>0&&b.dpp>0){ if(!(b.dppl>0)||!(b.ppn>=0)) add('uang',i,j); else if(b.dppl>b.dpp+.01) add('dppl_lebih',i,j); }
    });
    const ada=f.B.some(b=>b.rqty>0); if(!ada&&f.B.every(b=>b.rqty>=0)) add('nol',i);
    if(ada&&n&&f.B.every(b=>b.ppn>=0&&b.dppl>=0)){ const k=opt.xml?kenaliRumus(f.B):f.rumus,t=tebakRumus(f.no);
      if(k==='p11'&&t==='lain') add('tpl11',i); else if(opt.xml&&!k&&t!=='sendiri') add('rumus_x',i); else if(k&&k!==t&&t!=='sendiri'&&k!=='sendiri') add('rumus',i); else if(k==='sendiri'&&t!=='sendiri'&&!kenaliRumus(f.B)) add('rumus_x',i); }
  });
  const ds=L.map(f=>f.B.some(b=>b.dr>0)); if(!opt.xml&&ds.includes(true)&&ds.includes(false)) add('campur_dis');
  if(!opt.xml&&m.has('tpl11')){ m.set('rumus',[...(m.get('rumus')||[]),...m.get('tpl11')]); m.delete('tpl11'); }
  const u={salah:0,cek:1,info:2};
  return [...m].map(([kode,di])=>{ const [lvl,judul,kenapa,cara]=ATURAN[kode]; return {kode,lvl,judul,kenapa,cara,di}; }).sort((a,b)=>u[a.lvl]-u[b.lvl]);
}

/* ===== 3. TULIS & BACA XML ===== */
function buatXmlRetur(npwp,F){
  const el=(t,v,n)=>`${'\t'.repeat(n)}<${t}>${xesc(v)}</${t}>\n`,a=x=>String(r2(x||0));
  const isi=F.map(hitungFaktur).map(f=>{ const t=f.hdr,v=[f.no,f.penjual,f.tgl.split('-').reverse().join('-'),t.dpp,t.dppl,t.ppn,t.bm];
    return '\t\t<InputReturnData>\n\t\t\t<TransactionDocumentData>\n'+HDR.map((h,i)=>el(h,v[i],4)).join('')+'\t\t\t</TransactionDocumentData>\n\t\t\t<TransactionDetailsData>\n'+
      f.B.map(b=>{ const w=[b.jenis,b.nama,b.kode||'000000',a(b.qty),b.unit,a(b.harga),a(b.tb),a(b.rqty),a(b.dr),a(b.dpp),a(b.dppl),b.flag,a(b.ppn),a(b.bm)]; return '\t\t\t\t<Rows>\n'+ROW.map((h,i)=>el(h,w[i],5)).join('')+'\t\t\t\t</Rows>\n'; }).join('')+
      '\t\t\t\t<FooterRow>\n'+FTR.map((h,i)=>el(h,v[i+3],5)).join('')+'\t\t\t\t</FooterRow>\n\t\t\t</TransactionDetailsData>\n\t\t</InputReturnData>\n'; }).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<InputTaxInvoiceReturn>\n\t<TIN>${xesc(npwp)}</TIN>\n\t<InputReturnDataList>\n${isi}\t</InputReturnDataList>\n</InputTaxInvoiceReturn>\n`;
}
const LAIN={TaxInvoiceBulk:'faktur pajak keluaran (e-Faktur)',RetailInvoiceBulk:'PPN digunggung',VATandSTLGCollectedByOtherCollector:'Lampiran C (PPN dipungut pihak lain)'};
function bacaXmlRetur(teks){
  const x=bukaXml(teks); if(x.fatal) return x; const akar=x.akar,gagal=(judul,kenapa,cara,ke)=>({fatal:{judul,kenapa,cara,ke}});
  if(akar.localName!=='InputTaxInvoiceReturn') return gagal(LAIN[akar.localName]?`Ini XML ${LAIN[akar.localName]}, bukan retur pajak masukan`:`Akar XML adalah <${akar.localName}>, bukan <InputTaxInvoiceReturn>`,'Setiap jenis XML punya tempat unggah sendiri di Coretax.',akar.localName==='RetailInvoiceBulk'?'Periksa di tab PPN Digunggung.':'Pakai XML retur pajak masukan.',akar.localName==='RetailInvoiceBulk'?'digunggung':'');
  const awal=[],anak=(n,t)=>n&&[...n.children].find(c=>c.localName===t),isi=(n,t)=>(anak(n,t)?.textContent??'').trim();
  const susun=(n,T,i,j)=>{ const a=n?[...n.children].map(c=>c.localName):[]; if(T.some(t=>!a.includes(t))) awal.push(['x_kurang',i,j]); if(a.some(t=>!T.includes(t))) awal.push(['x_asing',i,j]); const k=a.filter(t=>T.includes(t)); if(k.join()!==T.filter(t=>a.includes(t)).join()) awal.push(['x_urut',i,j]); };
  const num=(n,t,i,j)=>{ const s=isi(n,t); if(!s) return NaN; if(/^-?\d+(\.\d+)?$/.test(s)){ if(/\.\d{3,}$/.test(s)&&!/\.\d\d0+$/.test(s)) awal.push(['desimal3',i,j]); return +s; } const a=angka(s); if(a) awal.push(['x_angka',i,j]); return a?a.v:NaN; };
  susun(akar,['TIN','InputReturnDataList']);
  const L=[...(anak(akar,'InputReturnDataList')?.children??[])].filter(n=>n.localName==='InputReturnData').map((n,i)=>{
    const h=anak(n,'TransactionDocumentData'),dt=anak(n,'TransactionDetailsData'),ft=anak(dt,'FooterRow'); susun(h,HDR,i); susun(ft,FTR,i);
    const tt=isi(h,'ReturnDate'),tgl=bacaTgl(tt); if(tgl&&!/^\d{2}-\d{2}-\d{4}$/.test(tt)) awal.push(['x_tgl',i]);
    const B=[...(dt?.children??[])].filter(c=>c.localName==='Rows').map((c,j)=>{ susun(c,ROW,i,j); const q=t=>num(c,t,i,j),fl=isi(c,'ReturnOtherTaxBaseCheck');
      const b={jenis:isi(c,'Type'),nama:isi(c,'Name'),kode:isi(c,'Code'),qty:q('Quantity'),unit:isi(c,'Unit'),harga:q('UnitPrice'),tb:q('STLGRate')||0,rqty:q('ReturnQuantity'),dr:q('ReturnDiscount')||0,df:0,dpp:q('ReturnTaxBase'),dppl:q('ReturnOtherTaxBase'),ppn:q('ReturnVAT'),bm:q('ReturnSTLG')||0,flag:fl==='true'};
      if(b.rqty>0){ if(Math.abs(b.dpp-(b.rqty*b.harga-b.dr))>1) awal.push(['x_dpp',i,j]); if((fl!=='true'&&fl!=='false')||(fl==='false'&&Math.abs(b.dppl-b.dpp)>.01)) awal.push(['x_flag',i,j]); } return b; });
    const T={dpp:0,dppl:1,ppn:2,bm:3},hdr={},ftr={}; for(const k in T){ hdr[k]=num(h,HDR[T[k]+3],i); ftr[k]=num(ft,FTR[T[k]],i); if(Math.abs(hdr[k]-ftr[k])>.01) awal.push(['x_footer',i]); if(B.length&&Math.abs(B.reduce((a,b)=>a+(b[k]||0),0)-hdr[k])>1) awal.push(['x_total',i]); }
    const no=isi(h,'InvoiceNumber').replace(/[\s.\-]/g,''),rumus=kenaliRumus(B)||(B.some(b=>b.rqty>0)?'sendiri':tebakRumus(no));
    return {no,penjual:isi(h,'SellerTIN'),tgl,rumus,auto:false,B,hdr,ftr};
  });
  return {npwp:isi(akar,'TIN'),L,awal};
}
const keIsian=x=>x.L.map(f=>{ const {B,hdr,ftr,...r}=f,n=tebakRumus(f.no); if(r.rumus==='p11'&&n==='lain') r.rumus='lain'; return {...r,barang:B.map(({dpp,bm,flag,...b})=>({...b,unit:NAMA_SAT[b.unit]?b.unit:''}))}; });

/* ===== 4. BACA EXCEL RETUR ===== */
const cariSatuan=s=>{ s=String(s??'').trim().toLowerCase(); const lain={pcs:'piece',pc:'piece',kg:'kilogram',g:'gram',gr:'gram',l:'liter',ltr:'liter',box:'boks',dus:'boks',m:'meter',m2:'meter persegi',cm:'sentimeter',lbr:'lembar',ton:'metrik ton',dozen:'lusin',buah:'piece'}[s]; return SATUAN.find(([k,n])=>k.toLowerCase()===s||n.toLowerCase()===(lain||s))?.[0]||''; };
async function bacaExcelRetur(buf){
  let x; try{ x=await bacaXlsx(buf); }catch(e){ return {fatal:{judul:'File Excel tidak bisa dibuka',kenapa:'File ini bukan .xlsx, terkunci sandi, atau rusak. Format .xls lama juga tidak didukung.',cara:'Buka di Excel, pilih Simpan Sebagai, lalu pilih Excel Workbook (.xlsx).'}}; }
  const awal=[],F=[],n=v=>v==null?NaN:angka(v)?.v??NaN,nol=v=>v==null?0:n(v);
  const nomor=(v,i)=>{ if(typeof v==='number') awal.push(['xl_no',i]); return typeof v==='number'?v.toLocaleString('fullwide',{useGrouping:false}):String(v??'').replace(/[\s.\-']/g,''); };
  const npw=(v,...di)=>{ if(typeof v==='number') awal.push(['xl_npwp',...di]); return typeof v==='number'?v.toLocaleString('fullwide',{useGrouping:false}).padStart(16,'0'):String(v??'').replace(/[\s.\-']/g,''); };
  const jns=v=>v==null?'A':/^(b|jasa)$/i.test(v)?'B':/^(a|barang)$/i.test(v)?'A':'';
  // a. template halaman ini: satu lembar, satu baris per barang
  let s=x.sheet.find(q=>q.nama==='Isi Retur'); if(s&&/^Nomor faktur/.test(s.baris.get(6)?.[1]||'')){
    const sendiri=/isi sendiri/i.test(s.baris.get(6)?.[14]||''); let f=null; for(const [no,c] of s.baris){ if(no<7||![1,2,3,4,5,6,7,8,9,10,11,12,13].some(k=>c[k]!=null)) continue;
      if(c[1]!=null){ const v=String(c[1]).replace(/[\s.\-']/g,''); f=typeof c[1]==='number'?null:F.find(q=>q.no===v); if(!f){ f={no:/^isinomor\d+$/i.test(v)?'':nomor(c[1],F.length),penjual:'',tgl:'',rumus:'',auto:true,barang:[]}; F.push(f); } }
      else if(!f){ awal.push(['xl_yatim',F.length]); f={no:'',penjual:'',tgl:'',rumus:'',auto:true,barang:[]}; F.push(f); }
      const i=F.indexOf(f); if(c[2]!=null&&!f.penjual) f.penjual=npw(c[2],i); if(c[3]!=null&&!f.tgl) f.tgl=bacaTgl(c[3],x.th1904);
      if(c[4]!=null&&!f.rumus){ f.rumus=Object.keys(RUMUS).find(k=>RUMUS[k].xl===c[4])||(/^isi sendiri/i.test(c[4])?'sendiri':''); f.auto=!f.rumus; }
      if(![5,6,7,8,9].some(k=>c[k]!=null)) continue;
      const b={jenis:jns(c[12]),nama:String(c[5]??''),kode:c[11]==null?'':String(c[11]).padStart(6,'0'),qty:n(c[6]),unit:cariSatuan(c[7]),harga:n(c[8]),rqty:n(c[9]),df:nol(c[10]),dr:0,tb:nol(c[13]),dppl:sendiri?nol(c[14]):0,ppn:sendiri?nol(c[15]):0,lbl:`Excel baris ${no}`}; aturDiskon(b); f.barang.push(b); }
    F.forEach(f=>{ if(!f.rumus) f.rumus=tebakRumus(f.no); });
    return {npwp:npw(s.baris.get(3)?.[2]),F,awal,asal:'template halaman ini'};
  }
  // b. template DJP: sheet Retur + DetailRetur, dipasangkan lewat kolom Baris walaupun tidak urut
  s=x.sheet.find(q=>q.nama==='Retur'); const t=x.sheet.find(q=>q.nama==='DetailRetur');
  if(s&&t){ const peta=new Map(); let acak=false,akhir=null;
    for(const [no,c] of s.baris){ if(no<4) continue; if(String(c[1]).toUpperCase()==='END') break; if(c[2]==null&&c[1]==null) continue; const i=F.length; peta.set(String(c[1]??'').trim(),i); F.push({no:nomor(c[2],i),penjual:npw(c[3],i),tgl:bacaTgl(c[4],x.th1904),rumus:'',auto:false,barang:[]}); }
    const urut=[...peta.keys()]; let maks=-1,baris=1;
    for(const [no,c] of t.baris){ if(no<2) continue; if(String(c[1]).toUpperCase()==='END') break; const i=peta.get(String(c[1]??'').trim()); if(no!==baris+1) acak=true; baris=no; if(i==null){ acak=true; continue; } if(i<maks) acak=true; maks=Math.max(maks,i);
      const dpp=n(c[10]),q={jenis:String(c[2]??'').trim().toUpperCase(),nama:String(c[3]??''),kode:c[4]==null?'':String(c[4]).padStart(6,'0'),qty:n(c[5]),unit:cariSatuan(c[6]),harga:n(c[7]),rqty:n(c[8]),df:0,dr:nol(c[9]),tb:nol(c[14]),dppl:nol(c[12]),ppn:nol(c[13]),dpp,lbl:`DetailRetur baris ${no}`}; F[i].barang.push(q); }
    F.forEach(f=>{ const k=kenaliRumus(f.barang),b=tebakRumus(f.no); f.rumus=!k?(f.barang.some(q=>q.rqty>0)?'sendiri':b):k==='p11'&&b==='lain'?'lain':k; if(k==='p11'&&b==='lain') f.ubah11=true; f.barang.forEach(q=>delete q.dpp); });
    return {npwp:npw(s.baris.get(1)?.[3]),F,awal,acak,ubah11:F.filter(f=>f.ubah11).length,asal:'template retur DJP'};
  }
  return {fatal:{judul:'Susunan Excel tidak dikenali',kenapa:'Halaman ini membaca template sendiri (sheet "Isi Retur") atau template DJP (sheet "Retur" dan "DetailRetur").',cara:'Unduh template di sini, salin datamu ke sana, lalu unggah lagi.'}};
}

/* ===== SIMPAN KE EXCEL ===== */
const xlRetur={
  taxyapper:(b64,npwp,F)=>isiTemplate(b64,{'Isi Retur':xml=>isiTabel(xml,7,F.flatMap((f,i)=>f.barang.map((b,j)=>({...(j?{}:{A:f.no||`ISI NOMOR ${i+1}`,B:f.penjual,C:seriTgl(f.tgl),D:f.auto&&f.rumus===tebakRumus(f.no)?null:RUMUS[f.rumus]?.xl}),
    E:b.nama,F:b.qty,G:NAMA_SAT[b.unit],H:b.harga,I:b.rqty,J:b.df>0?b.df:b.dr>0&&b.rqty>0?r2(b.dr*b.qty/b.rqty):null,K:b.kode,L:b.jenis==='B'?'Jasa':'Barang',M:b.tb||null,N:f.rumus==='sendiri'?b.dppl||null:null,O:f.rumus==='sendiri'?b.ppn:null}))),{B3:npwp})}),
  djp:(b64,npwp,F)=>{ const H=F.map(hitungFaktur),n=H.reduce((a,f)=>a+f.B.length,1),jml=(k,r)=>`ROUND(SUMIF(DetailRetur!$A$2:$A$${n},A${r},DetailRetur!$${k}$2:$${k}$${n}),0)`,br=(r,v,g)=>`<row r="${r}">${v.map((x,k)=>selXl('ABCDEFGHIJKLMNO'[k]+r,g[k],x)).join('')}</row>`;
    const atas=H.map((f,i)=>{ const r=4+i,t=f.hdr; return br(r,[String(i+1),f.no,f.penjual,seriTgl(f.tgl),{f:jml('J',r),v:t.dpp},{f:jml('L',r),v:t.dppl},{f:jml('M',r),v:t.ppn},{f:jml('O',r),v:t.bm},{f:'E'+r,v:t.dpp},{f:'F'+r,v:t.dppl},{f:'G'+r,v:t.ppn},{f:'H'+r,v:t.bm}],[5,1,1,6,7,7]); }).join('')+br(4+H.length,['END'],[8]);
    let r=1; const rinci=H.map((f,i)=>f.B.map(b=>{ r++; const R=RUMUS[f.rumus],s=f.rumus==='sendiri';
      return br(r,[i+1,b.jenis,b.nama,b.kode||'000000',b.qty,b.unit,b.harga,b.rqty,b.dr||0,{f:`ROUND(H${r}*G${r}-I${r},2)`,v:b.dpp},b.flag?'Yes':'No',s?b.dppl:{f:f.rumus==='lain'?`ROUND(J${r}*11/12,2)`:'J'+r,v:b.dppl},s?b.ppn:{f:`ROUND(${R.t}%*L${r},2)`,v:b.ppn},b.tb||0,{f:`ROUND(N${r}*J${r}/100,2)`,v:b.bm}],['','','',1]); }).join('')).join('')+br(n+1,['END'],[]);
    const isi=(x,b,z)=>x.replace('</sheetData>',b+'</sheetData>').replace(/<dimension ref="A1:([A-Z])\d+"/,`<dimension ref="A1:$1${z}"`);
    return isiTemplate(b64,{Retur:x=>isi(isiSel(x,{C1:npwp}),atas,4+H.length),DetailRetur:x=>isi(x,rinci,n+1).replace(/<xm:sqref>([A-Z])2<\/xm:sqref>/g,(q,k)=>`<xm:sqref>${k}2:${k}${n}</xm:sqref>`)}); }
};
