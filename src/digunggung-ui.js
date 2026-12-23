/* ===== 6. TAMPILAN ===== */
const $=(s,r=AKAR)=>r.querySelector(s),$$=(s,r=AKAR)=>[...r.querySelectorAll(s)];
const KUNCI='ppn-digunggung-1',kini=new Date(),lalu=new Date(kini.getFullYear(),kini.getMonth()-1,1);
let S={h:{npwp:'',bulan:lalu.getMonth()+1,tahun:lalu.getFullYear()},rows:[],contoh:false},cara='bulan',ubah=-1,hal=0,hari={},cekXmlHasil=null;
try{ const x=JSON.parse(sessionStorage.getItem(KUNCI)); if(x&&Array.isArray(x.rows)) S=x; }catch{}
const simpan=()=>{ try{ sessionStorage.setItem(KUNCI,JSON.stringify(S)); }catch{} };
let rt; const roti=t=>{ const r=document.getElementById('roti'); r.textContent=t; r.hidden=false; clearTimeout(rt); rt=setTimeout(()=>r.hidden=true,4500); };
const val=id=>$('#'+id).value.trim(),rp=id=>angka(val(id))?.n??0,pilih=n=>$(`input[name=${n}]:checked`).value;
const bersihId=s=>s.replace(/[\s.\-]/g,'');

function unduh(blob,nama){ const u=URL.createObjectURL(blob),a=document.createElement('a'); a.href=u; a.download=nama; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),5000); }
const namaFile=(k)=>`${S.contoh?'CONTOH_':''}Digunggung_${k}_${S.h.npwp}_${S.h.tahun}-${dua(S.h.bulan)}`;

/* tab */
const tabs=$$('[role=tab]');
function bukaTab(id,fokus){ tabs.forEach(t=>{ const y=t.id==='t-'+id; t.setAttribute('aria-selected',y); t.tabIndex=y?0:-1; $('#'+t.getAttribute('aria-controls')).hidden=!y; if(y&&fokus) t.focus(); }); }
tabs.forEach((t,i)=>{ t.onclick=()=>bukaTab(t.id.slice(2)); t.onkeydown=e=>{ const d={ArrowRight:1,ArrowLeft:-1}[e.key]; if(d) bukaTab(tabs[(i+d+tabs.length)%tabs.length].id.slice(2),true); }; });

/* identitas */
$('#bulan').innerHTML=BULAN.map((b,i)=>`<option value="${i+1}">${b}</option>`).join('');
function isiKepala(){ $('#npwp').value=S.h.npwp; $('#bulan').value=S.h.bulan||''; $('#tahun').value=S.h.tahun; ketKepala(); }
function ketKepala(){
  const n=S.h.npwp,b=$('#npwp-b'),t=!n?'':/^\d{16}$/.test(n)&&!/^(\d)\1+$/.test(n)?['ok','16 digit, sudah pas']:/\D/.test(n)?['no','Hanya angka']:n.length===15?['no','15 digit. Badan: tambah 0 di depan. Orang pribadi: pakai NIK']:n.length===22?['no','Ini NITKU. Pakai 16 angka pertama']:n.length===16?['no','Angkanya sama semua']:['',`${n.length} dari 16 digit`];
  b.textContent=t?t[1]:''; b.className='bantu '+(t?t[0]:''); $('#npwp').setAttribute('aria-invalid',!!t&&t[0]==='no');
  const m=+S.h.bulan,y=+S.h.tahun; if(m&&y>=2025){ const q=new Date(y,m+1,0); $('#batas').textContent=`SPT Masa PPN ${BULAN[m-1]} ${y} paling lambat dilaporkan ${q.getDate()} ${BULAN[q.getMonth()]} ${q.getFullYear()}.`; } else $('#batas').textContent='';
}
$('#npwp').oninput=e=>{ S.h.npwp=bersihId(e.target.value); segar(1); };
for(const k of ['bulan','tahun']) $('#'+k).oninput=e=>{ S.h[k]=+e.target.value; hari={}; aturTgl(); gambarHari(); hitungLangsung(); segar(1); };

/* formulir */
$('#perl').innerHTML=Object.entries(PERL).map(([k,p],i)=>`<label><input type="radio" name="perl" value="${k}"${i?'':' checked'}><span><b>${p.nama}</b><small>${p.ket}</small></span></label>`).join('');
function pilihCara(c){ cara=c; $$('#cara button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===c)); $('#f-isi').hidden=c==='excel'; $('#w-excel').hidden=c!=='excel';
  $$('[data-m]').forEach(e=>e.hidden=!e.dataset.m.split(' ').includes(c)); $('#l-nilai').textContent=c==='bulan'?'Total penjualan sebulan (Rp)':'Nilai penjualan (Rp)'; if(c==='hari'&&$('#khusus').checked){ $('#khusus').checked=false; aturKh(); } hitungLangsung(); }
$('#cara').onclick=e=>{ const b=e.target.closest('button'); if(b){ if(ubah>=0) selesaiUbah(); pilihCara(b.dataset.c); } };
const aturKh=()=>$$('.kh').forEach(e=>e.hidden=!$('#khusus').checked);
$('#khusus').onchange=()=>{ aturKh(); hitungLangsung(); };
function aturTgl(){ const m=+S.h.bulan,y=+S.h.tahun,i=$('#tgl'); if(!m||y<2025) return; const a=`${y}-${dua(m)}-`; i.min=a+'01'; i.max=a+dua(akhirBulan(y,m)); if(i.value&&!i.value.startsWith(a)&&ubah<0) i.value=''; }
AKAR.addEventListener('input',e=>{ const t=e.target; if(!t.classList?.contains('rp')) return;
  const kanan=t.value.slice(t.selectionStart).replace(/\D/g,'').length,d=t.value.replace(/\D/g,'').replace(/^0+(?=\d)/,'').slice(0,15); t.value=d?rb(+d):'';
  let p=t.value.length,n=kanan; while(n>0&&p>0){ if(/\d/.test(t.value[--p])) n--; } t.setSelectionRange(p,p); });
AKAR.addEventListener('paste',e=>{ const t=e.target; if(!t.classList?.contains('rp')||t.dataset.h) return; const a=angka(e.clipboardData.getData('text')); if(a){ e.preventDefault(); t.value=rb(Math.abs(a.n)); t.dispatchEvent(new Event('input',{bubbles:true})); } });

/* rekap harian */
function gambarHari(){ const m=+S.h.bulan,y=+S.h.tahun,w=$('#hari'); if(!m||y<2025){ w.innerHTML='<p class="kecil">Pilih masa pajak dulu.</p>'; return; }
  const mulai=(new Date(y,m-1,1).getDay()+6)%7; let o=['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>`<span class="nm">${x}</span>`).join('')+'<span class="ks"></span>'.repeat(mulai);
  for(let d=1;d<=akhirBulan(y,m);d++) o+=`<div class="${(mulai+d)%7===0?'ming':''}"><label for="h${d}">${d}</label><input type="text" class="angka rp" id="h${d}" data-h="${d}" inputmode="numeric" value="${hari[d]?rb(hari[d]):''}"></div>`; w.innerHTML=o; }
$('#hari').addEventListener('input',e=>{ if(e.target.dataset.h){ hari[e.target.dataset.h]=angka(e.target.value)?.n||0; hitungLangsung(); } });
$('#hari').addEventListener('paste',e=>{ const t=e.target; if(!t.dataset.h) return; e.preventDefault();
  const br=e.clipboardData.getData('text').replace(/\r/g,'').replace(/\n+$/,'').split('\n'),mk=`${S.h.tahun}-${dua(S.h.bulan)}`,akhir=akhirBulan(+S.h.tahun,+S.h.bulan); let d=+t.dataset.h,isi=0,lewat=0;
  for(const l of br){ const k=l.split('\t').map(x=>x.trim()),tg=k.length>1?bacaTgl(k[0]):'',a=angka(k.at(-1)),neg=a&&a.n<0;
    if(tg){ if(tg.slice(0,7)===mk&&a&&!neg){ const q=+tg.slice(8); hari[q]=(hari['_'+q]?hari[q]:0)+a.n; hari['_'+q]=1; isi++; } else lewat++; }
    else { if(!l.trim()){ d++; continue; } if(!a){ if(br.length>1&&l===br[0]) continue; lewat++; d++; continue; } if(d<=akhir&&!neg){ hari[d]=a.n; isi++; } else lewat++; d++; } }
  for(const k in hari) if(k[0]==='_') delete hari[k];
  gambarHari(); hitungLangsung(); $('#h'+t.dataset.h)?.focus(); roti(`${isi} nilai ditempel`+(lewat?`, ${lewat} baris dilewati karena bukan angka positif atau di luar masa`:'')); });

/* hitungan langsung: menunjukkan asal angkanya */
function bacaForm(){ const perl=pilih('perl'),m=+S.h.bulan,y=+S.h.tahun; return {perl,jenis:pilih('jenis'),termasuk:pilih('incl')==='1',ppnbm:cara==='hari'?0:rp('ppnbm'),khusus:cara!=='hari'&&$('#khusus').checked,dppl:rp('kdppl'),ppn:rp('kppn'),
  tgl:cara==='satu'?$('#tgl').value:m&&y>=2025?`${y}-${dua(m)}-${dua(akhirBulan(y,m))}`:''}; }
const hariIsi=()=>Object.entries(hari).filter(([,n])=>n>0).map(([d,n])=>[+d,n]).sort((a,b)=>a[0]-b[0]);
function hitungLangsung(){
  if(cara==='excel') return; const f=bacaForm(),kena=f.perl==='umum'||f.perl==='mewah'; $('#w-incl').hidden=!kena;
  let L; if(cara==='hari'){ const q=hariIsi(); L=q.map(([d,n])=>hitung({...f,tgl:f.tgl.slice(0,8)+dua(d),nilai:n})); $('#hari-j').textContent=q.length?`${q.length} hari terisi`:''; } else L=rp('nilai')?[hitung({...f,nilai:rp('nilai')})]:[];
  $('#tambah').textContent=ubah>=0?'Simpan perubahan':cara==='hari'?(L.length?`Tambahkan ${L.length} hari`:'Tambahkan'):'Tambahkan';
  const w=$('#hitung'); if(!L.length){ w.innerHTML='<p style="margin:0">Ketik nilainya, dan hitungan PPN-nya muncul di sini langkah demi langkah.</p>'; return; }
  const j=k=>L.reduce((a,x)=>a+x[k],0),penuh=penuh12(f.perl,f.tgl),nilai=cara==='hari'?hariIsi().reduce((a,x)=>a+x[1],0):rp('nilai'),incl=f.termasuk&&kena;
  const br=(a,b,c,k='')=>`<dt class="${k}">${a}<span>${b}</span></dt><dd class="angka ${k}">${c}</dd>`;
  let o=''; if(incl) o+=br('Uang yang diterima','sudah termasuk PPN',rb(nilai));
  o+=br('Harga jual (DPP)',incl?(f.khusus?'uang diterima dikurangi PPN':`${f.ppnbm?'(uang diterima − PPnBM)':'uang diterima'} ÷ ${penuh?'1,12':'1,11'}`):f.perl==='non'?'dilaporkan, tetapi tidak dikenai PPN':'nilai sebelum PPN',rb(j('dpp')));
  o+=br('DPP nilai lain',f.khusus?'diisi sendiri':f.perl==='non'?'disamakan dengan harga jual':penuh?'barang mewah: sama dengan harga jual':'11/12 × harga jual',rb(j('dppl')));
  o+=br('PPN',f.khusus?'diisi sendiri':f.perl==='non'?'tidak terutang':'12% × DPP nilai lain'+(f.perl==='k07'?', tidak dipungut':f.perl==='k08'?', dibebaskan':''),`<span class="tot">${rb(j('ppn'))}</span>`,'g');
  const cat=j('dpp')<=0?'<p class="bantu no">Harga jual menjadi nol atau minus. Periksa PPN dan PPnBM-nya.</p>':'';
  w.innerHTML=`<h3>${cara==='hari'?'Jumlah semua hari':'Begini hitungannya'}</h3><dl>${o}</dl>${cat}<p class="kecil" style="margin:12px 0 0">Masuk lampiran <b>${LAMP[PERL[f.perl].lamp].no}</b>${cara==='bulan'&&f.tgl?`, bertanggal ${tglId(f.tgl)}`:''}.${cara==='hari'&&L.length>1?' Dihitung dan dibulatkan per hari, lalu dijumlahkan.':''}${kena&&f.perl==='mewah'&&!penuh?' Masa Januari 2025 masih transisi: barang mewah ke konsumen akhir memakai 11/12.':''}</p>`;
}
$('#f-isi').addEventListener('input',()=>setTimeout(hitungLangsung));
$('#f-isi').onsubmit=e=>{ e.preventDefault(); const f=bacaForm(),salah=(id,t)=>{ roti(t); $('#'+id)?.focus(); };
  if(!f.tgl&&cara!=='satu') return salah('bulan','Pilih masa dan tahun pajak dulu di langkah 1.');
  if(cara==='satu'&&!f.tgl) return salah('tgl','Isi tanggal transaksinya dulu.');
  const baru=(tgl,nilai)=>({tgl,perl:f.perl,jenis:f.jenis,...hitung({...f,tgl,nilai}),ppnbm:f.ppnbm,khusus:f.khusus,nota:cara==='satu'?val('nota'):'',nama:cara==='hari'?'':val('nama'),idn:cara==='hari'?'':bersihId(val('idn'))});
  if(cara==='hari'){ const q=hariIsi(); if(!q.length) return salah('h1','Isi paling sedikit satu hari.'); S.rows.push(...q.map(([d,n])=>baru(f.tgl.slice(0,8)+dua(d),n))); hari={}; gambarHari(); roti(`${q.length} hari ditambahkan`); }
  else{ if(!rp('nilai')) return salah('nilai','Isi nilai penjualannya dulu.'); if(f.khusus&&!val('kppn')) return salah('kppn','Isi DPP nilai lain dan PPN khususnya.');
    const r=baru(f.tgl,rp('nilai')); if(ubah>=0){ if(S.rows[ubah].info) r.info=S.rows[ubah].info; S.rows[ubah]=r; selesaiUbah(); roti('Perubahan disimpan'); } else { S.rows.push(r); roti(`Ditambahkan ke ${LAMP[PERL[r.perl].lamp].no}`); }
    kosongkan(); if(cara==='satu') $('#nilai').focus(); }
  hitungLangsung(); segar(); };
function kosongkan(){ for(const i of ['nilai','ppnbm','nama','idn','nota','kdppl','kppn']) $('#'+i).value=''; $('#khusus').checked=false; aturKh(); }
function selesaiUbah(){ ubah=-1; $('#batal').hidden=true; $('#j-isi').textContent='2. Isi penjualan'; kosongkan(); }
$('#batal').onclick=()=>{ selesaiUbah(); hitungLangsung(); };
function mulaiUbah(i){ const r=S.rows[i]; pilihCara('satu'); ubah=i; const c=(n,v)=>{ const x=$(`input[name=${n}][value="${v}"]`); if(x) x.checked=true; };
  c('perl',PERL[r.perl]?r.perl:'umum'); c('jenis',r.jenis||'A'); c('incl','0'); const x=hitungDari(r.dpp||0,r.perl,r.tgl),kh=r.dppl!==x.dppl||r.ppn!==x.ppn;
  $('#tgl').value=r.tgl; $('#nota').value=r.nota==='-'?'':r.nota||''; $('#nilai').value=r.dpp>0?rb(r.dpp):''; $('#ppnbm').value=r.ppnbm>0?rb(r.ppnbm):''; $('#nama').value=r.nama==='-'?'':r.nama||''; $('#idn').value=r.idn===NOL16?'':r.idn||'';
  $('#khusus').checked=kh&&r.dpp>0; aturKh(); $('#kdppl').value=r.dppl>0?rb(r.dppl):'0'; $('#kppn').value=r.ppn>0?rb(r.ppn):'0'; $('#op').open=kh||r.ppnbm>0||!!$('#nama').value||!!$('#idn').value;
  $('#batal').hidden=false; $('#j-isi').textContent=`2. Ubah baris ${i+1}`; hitungLangsung(); $('#j-isi').scrollIntoView({block:'start'}); $('#nilai').focus({preventScroll:true}); }

const TPL={taxyapper:'@@TEMPLATE@@',djp:'@@TPL_DJP_DG@@'};
async function simpanExcel(b,buat,nama){ b.disabled=true; try{ unduh(await buat(),nama+'.xlsx'); roti('Excel disimpan. File ini bisa diunggah lagi ke sini.'); }catch(e){ console.error(e); roti('Excel gagal dibuat. Perbarui browser ke versi terbaru, lalu coba lagi.'); } b.disabled=false; }

/* temuan */
const NAMA_LVL={salah:'Salah',cek:'Perlu dicek',info:'Info'},HU=['r_lebih','r_dppl','r_kurang','r_beda','mewah_impor'];
function htmlTemuan(T,rows,bisa){ return T.length?`<ul class="temuan">${T.map(t=>{ const d=t.idx.slice(0,12).map(i=>rows[i]?.lbl&&!bisa?rows[i].lbl:`baris ${i+1}`+(rows[i]?.lbl?` (${rows[i].lbl})`:'')),sisa=t.idx.length-12;
  return `<li><span class="cap ${t.lvl}">${NAMA_LVL[t.lvl]}</span><h3>${esc(t.judul)}</h3><p>${esc(t.kenapa)}</p><p><b>Yang dilakukan:</b> ${esc(t.cara)}</p>${d.length?`<p class="di">Di ${esc(d.join(', '))}${sisa>0?` dan ${sisa} lainnya`:''}</p>`:''}${bisa&&HU.includes(t.kode)?`<button class="btn" style="margin-top:10px" data-a="ulang" data-k="${t.kode}">Hitung ulang dengan rumus umum</button>`:''}</li>`; }).join('')}</ul>`:''; }
const htmlFatal=f=>`<div class="vonis salah"><h3>${esc(f.judul)}</h3><p>${esc(f.kenapa)}</p><p><b>Yang dilakukan:</b> ${esc(f.cara)}</p>${f.ke?`<button class="btn" style="margin-top:10px" data-ke>Periksa di tab ${f.ke==='retur'?'Retur Pajak Masukan':'PPN Digunggung'}</button>`:''}</div>`;
const jml=(rows,k)=>rows.reduce((a,r)=>a+(Number.isFinite(r[k])?r[k]:0),0);

/* hasil */
let AWAL=[],tunda;
function segar(cepat){ simpan(); ketKepala(); clearTimeout(tunda); if(cepat&&S.rows.length>500) tunda=setTimeout(gambar,300); else gambar(); }
function gambar(){
  $('#contoh').hidden=!S.contoh; const w=$('#hasil'),R=S.rows;
  if(!R.length){ w.innerHTML='<div class="vonis netral"><p style="margin:0">Belum ada penjualan. Setelah ditambahkan di langkah 2, daftar, hasil pemeriksaan, dan tombol unduh muncul di sini.</p></div>'; return; }
  const T=periksa(S.h,R,{awal:AWAL}),ns=T.filter(t=>t.lvl==='salah').length,nc=T.filter(t=>t.lvl==='cek').length,warna=[];
  T.forEach(t=>{ if(t.lvl!=='info') t.idx.forEach(i=>{ if(warna[i]!=='salah') warna[i]=t.lvl; }); });
  const PH=50,H=Math.ceil(R.length/PH); hal=Math.min(hal,H-1);
  const brs=R.slice(hal*PH,hal*PH+PH).map((r,q)=>{ const i=hal*PH+q,td=(l,v,n)=>`<td data-l="${l}"${n?' class="n"':''}>${v}</td>`; return `<tr class="${warna[i]||''}">${td('No',i+1)}${td('Tanggal',tglId(r.tgl))}${td('Perlakuan',`${esc(PERL[r.perl]?.nama||'?')}, ${r.jenis==='A'?'barang':r.jenis==='B'?'jasa':'?'}${r.nota&&r.nota!=='-'?`<br><span class="kecil">${esc(r.nota)}</span>`:''}`)}${td('Harga jual',rb(r.dpp),1)}${td('DPP nilai lain',rb(r.dppl),1)}${td('PPN',rb(r.ppn),1)}${td('Lampiran',LAMP[PERL[r.perl]?.lamp]?.no||'?')}<td data-l=""><button class="tautan" data-a="ubah" data-i="${i}" aria-label="Ubah baris ${i+1}">Ubah</button> <button class="tautan" data-a="hapus" data-i="${i}" aria-label="Hapus baris ${i+1}">Hapus</button></td></tr>`; }).join('');
  const v=ns?['salah',`Belum bisa diunduh: ${ns} hal harus diperbaiki`,'Setiap temuan di bawah menjelaskan penyebab dan cara memperbaikinya.']:nc?['cek',`XML bisa diunduh, tetapi ${nc} hal perlu dicek dulu`,'Tidak selalu salah. Pastikan memang begitu keadaannya.']:['ok','Lolos semua pemeriksaan di halaman ini','Keputusan akhir tetap di Coretax. Cocokkan jumlahnya setelah Posting SPT.'];
  const f=Object.keys(LAMP).map(k=>[k,R.filter(r=>PERL[r.perl]?.lamp===k)]).filter(x=>x[1].length);
  w.innerHTML=`<div class="tbl kartu"><table><thead><tr><th>No</th><th>Tanggal</th><th>Perlakuan</th><th class="n">Harga jual</th><th class="n">DPP nilai lain</th><th class="n">PPN</th><th>Lampiran</th><th><span class="kecil" style="color:inherit">Aksi</span></th></tr></thead><tbody>${brs}</tbody></table></div>
  ${H>1?`<div class="hal"><button class="btn" data-a="hal" data-d="-1"${hal?'':' disabled'}>Sebelumnya</button><span>Halaman ${hal+1} dari ${H}, ${rb(R.length)} baris</span><button class="btn" data-a="hal" data-d="1"${hal<H-1?'':' disabled'}>Berikutnya</button></div>`:''}
  <div class="vonis ${v[0]}"><h3>${v[1]}</h3><p>${v[2]}</p></div>${htmlTemuan(T,R,true)}
  <div class="berkas">${f.map(([k,q])=>`<article><div><h3>XML ${LAMP[k].no}</h3><p class="kecil">${LAMP[k].nama}</p><p>${rb(q.length)} baris, harga jual ${rb(jml(q,'dpp'))}, DPP nilai lain ${rb(jml(q,'dppl'))}, PPN ${rb(jml(q,'ppn'))}${jml(q,'ppnbm')?`, PPnBM ${rb(jml(q,'ppnbm'))}`:''}</p></div><div class="aksi" style="margin:0"><button class="btn" data-a="lihat" data-k="${k}"${ns?' disabled':''}>Lihat isi</button><button class="btn utama" data-a="xml" data-k="${k}"${ns?' disabled':''}>Unduh XML</button></div></article>`).join('')}</div><div id="pratinjau"></div>
  ${htmlSimpanExcel(ns,'Semua baris masuk ke satu file, lengkap dengan peta XML bawaan DJP.'+(f.length>1?' Isinya untuk '+f.length+' lampiran, jadi untuk Coretax pakai tombol Unduh XML di atas yang sudah dipisah.':''),R.some(r=>isiAsli(r.info)&&r.info!=='ok')?'Isi kolom Info hanya ikut tersimpan di template DJP.':'')}
  <div class="aksi"><button class="btn" data-a="kerja">Unduh kertas kerja (Excel)</button><button class="tautan" data-a="unggah">Cara mengunggah ke Coretax</button><button class="tautan" data-a="kosong" style="margin-left:auto;color:var(--merah)">Hapus semua data</button></div>
  <p class="kecil" style="margin:14px 0 0">Isian tersimpan sementara di tab ini dan hilang saat tab ditutup. XML yang sudah diunduh bisa dibuka lagi lewat tab Cek XML.</p>`;
}
AKAR.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(!b) return; const a=b.dataset.a,i=+b.dataset.i;
  if(a==='ubah') mulaiUbah(i);
  if(a==='hapus'){ if(ubah>=0) selesaiUbah(); S.rows.splice(i,1); AWAL=AWAL.flatMap(([k,x])=>x==null||x<i?[[k,x]]:x===i?[]:[[k,x-1]]); segar(); roti(`Baris ${i+1} dihapus`); }
  if(a==='hal'){ hal+=+b.dataset.d; gambar(); $('#s-hasil').scrollIntoView(); }
  if(a==='ulang'){ const T=periksa(S.h,S.rows,{awal:AWAL}).find(t=>t.kode===b.dataset.k); T?.idx.forEach(q=>{ const r=S.rows[q]; if(r.perl==='mewah') r.perl='umum'; Object.assign(r,hitungDari(r.dpp,r.perl,r.tgl)); r.khusus=false; }); segar(); roti(`${T?T.idx.length:0} baris dihitung ulang`); }
  if(a==='xml'){ const k=b.dataset.k; unduh(new Blob([buatXml(S.h,S.rows.filter(r=>PERL[r.perl].lamp===k))],{type:'application/xml'}),namaFile(k)+'.xml'); roti(`XML ${LAMP[k].no} diunduh. Unggah di baris ${LAMP[k].no}, lalu tekan Posting SPT.`); }
  if(a==='lihat'){ const x=buatXml(S.h,S.rows.filter(r=>PERL[r.perl].lamp===b.dataset.k)),p=$('#pratinjau'); p.innerHTML='<pre tabindex="0" aria-label="Isi XML"></pre>'; p.firstChild.textContent=x.length>6000?x.slice(0,6000)+'\n… (dipotong, file unduhan tetap lengkap)':x; p.scrollIntoView({block:'nearest'}); }
  if(a==='excel') simpanExcel(b,()=>xlDigunggung[b.dataset.t](TPL[b.dataset.t],S.h,S.rows),namaFile(b.dataset.t));
  if(a==='kerja') unduh(kertasKerja(S.h,S.rows),namaFile('KertasKerja')+'.xlsx');
  if(a==='unggah'){ bukaTab('panduan'); $('#unggah').scrollIntoView(); }
  if(a==='kosong'){ if(!S.contoh&&b.dataset.y!=='1'){ b.dataset.y='1'; b.textContent='Yakin? Tekan sekali lagi untuk menghapus semua'; return; } S={h:{npwp:S.contoh?'':S.h.npwp,bulan:lalu.getMonth()+1,tahun:lalu.getFullYear()},rows:[],contoh:false}; AWAL=[]; hal=0; if(ubah>=0) selesaiUbah(); isiKepala(); aturTgl(); gambarHari(); $('#h-excel').innerHTML=''; segar(); hitungLangsung(); }
  if(a==='contoh'){ if(S.rows.length&&!S.contoh) return roti('Hapus dulu datamu bila ingin melihat contoh.'); const y=lalu.getFullYear(),m=lalu.getMonth()+1,d=x=>`${y}-${dua(m)}-${dua(x)}`,q=(tgl,perl,jenis,n,z={})=>({tgl,perl,jenis,...hitungDari(n,perl,tgl),ppnbm:0,nota:'',nama:'',idn:'',...z});
    S={h:{npwp:'0123456789012345',bulan:m,tahun:y},contoh:true,rows:[q(d(akhirBulan(y,m)),'umum','A',185000000),q(d(4),'umum','B',3500000,{nota:'NT-0012'}),q(d(9),'umum','A',10000000,{nota:'NT-0031',ppn:1200000}),q(d(12),'non','A',8750000)]}; AWAL=[]; isiKepala(); segar(); $('#s-hasil').scrollIntoView(); roti('Contoh dimuat. Baris 3 sengaja salah hitung supaya kamu bisa melihat penjelasannya.'); }
  if(a==='perbaiki'&&cekXmlHasil){ if(S.rows.length&&!S.contoh&&b.dataset.y!=='1'){ b.dataset.y='1'; b.textContent='Ganti isian di tab Buat XML? Tekan lagi'; return; } muat(cekXmlHasil,[]); bukaTab('buat'); $('#s-hasil').scrollIntoView(); roti('Isi XML dimuat. Susunan dan format angkanya sudah dirapikan.'); }
});
function muat(x,awal){ if(ubah>=0) selesaiUbah(); S={h:x.h,rows:x.rows,contoh:false}; AWAL=awal; hal=0; isiKepala(); aturTgl(); gambarHari(); segar(); hitungLangsung(); }

/* berkas */
function zona(id,inp,fn){ const z=$(id),i=$(inp); i.onchange=()=>{ if(i.files[0]) fn(i.files[0]); i.value=''; }; z.ondragover=e=>{ e.preventDefault(); z.classList.add('atas'); }; z.ondragleave=()=>z.classList.remove('atas'); z.ondrop=e=>{ e.preventDefault(); z.classList.remove('atas'); if(e.dataTransfer.files[0]) fn(e.dataTransfer.files[0]); }; }
let tungguExcel=null;
zona('#j-excel','#fx',async f=>{ const w=$('#h-excel'); w.innerHTML='<p>Membaca Excel…</p>'; const x=await bacaExcel(await f.arrayBuffer());
  if(x.fatal){ w.innerHTML=htmlFatal(x.fatal); return; } if(!x.rows.length){ w.innerHTML=htmlFatal({judul:'Belum ada baris yang terisi',kenapa:`File terbaca sebagai ${x.asal}, tetapi tabelnya kosong.`,cara:'Isi datanya, simpan file Excel-nya, lalu unggah lagi.'}); return; }
  const muatkan=tambah=>{ if(tambah){ const n=S.rows.length; S.rows.push(...x.rows); AWAL.push(...x.awal.map(([k,i])=>[k,i==null?i:i+n])); segar(); } else muat(x,x.awal); w.innerHTML=`<div class="vonis ok"><h3>${rb(x.rows.length)} baris terbaca dari ${esc(f.name)}</h3><p>Dikenali sebagai ${x.asal}. Di langkah 3, tekan Ubah untuk mengganti isi baris, lalu unduh sebagai XML atau simpan ke Excel.</p></div>`; $('#s-hasil').scrollIntoView(); };
  if(S.rows.length&&!S.contoh){ tungguExcel=muatkan; w.innerHTML=`<div class="vonis netral"><h3>${rb(x.rows.length)} baris terbaca. Daftar sudah berisi ${rb(S.rows.length)} baris.</h3><p>Kalau file yang sama sudah pernah diunggah, pilih Ganti supaya tidak dobel.</p><div class="aksi"><button class="btn utama" id="xg">Ganti isi daftar</button><button class="btn" id="xt">Tambahkan ke daftar</button></div></div>`; $('#xg').onclick=()=>tungguExcel(false); $('#xt').onclick=()=>tungguExcel(true); } else muatkan(false); });
function periksaXml(t){ const w=$('#h-xml'),x=bacaXml(t); cekXmlHasil=null; if(x.fatal){ w.innerHTML=htmlFatal(x.fatal); const k=$('[data-ke]',w); if(k) k.onclick=()=>pindah(x.fatal.ke,{teks:t}); return; } cekXmlHasil=x;
  const T=periksa(x.h,x.rows,{awal:x.awal}),ns=T.filter(q=>q.lvl==='salah').length,nc=T.filter(q=>q.lvl==='cek').length,b=+x.h.bulan;
  const L=[...new Set(x.rows.map(r=>LAMP[PERL[r.perl]?.lamp]?.no).filter(Boolean))];
  w.innerHTML=`<div class="vonis ${ns?'salah':nc?'cek':'ok'}"><h3>${ns?`Ada ${ns} hal yang harus diperbaiki`:nc?`Strukturnya benar, ${nc} hal perlu dicek`:'XML ini lolos semua pemeriksaan di sini'}</h3><p>NPWP ${esc(x.h.npwp)||'kosong'}, masa ${esc(BULAN[b-1]||x.h.bulan||'?')} ${esc(x.h.tahun)}, ${rb(x.rows.length)} transaksi${L.length?`, untuk lampiran ${L.join(' dan ')}`:''}.</p><p>Harga jual ${rb(jml(x.rows,'dpp'))}, DPP nilai lain ${rb(jml(x.rows,'dppl'))}, PPN ${rb(jml(x.rows,'ppn'))}, PPnBM ${rb(jml(x.rows,'ppnbm'))}.</p></div>${htmlTemuan(T,x.rows,false)}${x.rows.length?`<div class="aksi"><button class="btn utama" data-a="perbaiki">${ns||nc?'Perbaiki dan buat ulang':'Buka dan ubah isinya'}</button></div>`:''}`; }
zona('#j-xml','#fxml',async f=>periksaXml(await f.text())); $('#b-tx').onclick=()=>periksaXml($('#tx').value);

/* panduan */
$('#t-lamp').innerHTML=Object.values(PERL).map(p=>`<tr><td>${p.nama}</td><td><code>${p.trx}</code></td><td>${LAMP[p.lamp].no}</td></tr>`).join('');
$('#t-kamus').innerHTML=[['TIN','NPWP penjual, 16 digit'],['TaxPeriodMonth','Masa pajak, 1 sampai 12'],['TaxPeriodYear','Tahun pajak'],['TrxCode','Normal, 07, 08, atau NoVAT'],['BuyerName','Nama pembeli, atau "-"'],['BuyerIdOpt','NIK atau NPWP. Isi NIK bila pembeli tidak diketahui'],['BuyerIdNumber','Nomor pembeli 16 digit, atau 16 angka nol'],['GoodServiceOpt','A untuk barang, B untuk jasa'],['SerialNo','Nomor nota atau struk, atau "-"'],['TransactionDate','Tanggal, ditulis tahun-bulan-hari'],['TaxBaseSellingPrice','Harga jual atau DPP'],['OtherTaxBaseSellingPrice','DPP nilai lain. Bila tidak ada, samakan dengan harga jual'],['VAT','PPN'],['STLG','PPnBM, 0 bila tidak ada'],['Info','Keterangan bebas']].map(([a,b])=>`<tr><td><code>${a}</code></td><td>${b}</td></tr>`).join('');
$('#a-tpl').href=URL.createObjectURL(new Blob([dariB64(TPL.taxyapper)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
isiKepala(); aturTgl(); gambarHari(); pilihCara('bulan'); segar();
