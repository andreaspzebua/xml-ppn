/* ===== 5. TAMPILAN ===== */
const $=(s,r=AKAR)=>r.querySelector(s),$$=(s,r=AKAR)=>[...r.querySelectorAll(s)];
const KUNCI='ppn-retur-1',d0=new Date(),HARI_INI=`${d0.getFullYear()}-${dua(d0.getMonth()+1)}-${dua(d0.getDate())}`;
const baruS=()=>({npwp:'',F:[fakturBaru(HARI_INI)],contoh:false});
let S=baruS(),AWAL=[],buka=new Set([0]),cekHasil=null;
const nan=(k,v)=>v===null?NaN:v;
try{ const x=JSON.parse(sessionStorage.getItem(KUNCI),nan); if(x&&Array.isArray(x.F)) S=x; }catch{}
const simpan=()=>{ try{ sessionStorage.setItem(KUNCI,JSON.stringify(S)); }catch{} };
let rt; const roti=t=>{ const r=document.getElementById('roti'); r.textContent=t; r.hidden=false; clearTimeout(rt); rt=setTimeout(()=>r.hidden=true,4500); };
const bersihId=s=>s.replace(/[\s.\-]/g,''),kosongF=f=>!f.no&&!f.penjual&&f.barang.every(b=>!b.nama&&!(b.qty>0)&&!(b.harga>0)),terisi=()=>S.F.filter(f=>!kosongF(f));
function unduh(blob,nama){ const u=URL.createObjectURL(blob),a=document.createElement('a'); a.href=u; a.download=nama; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),5000); }
const tabs=$$('[role=tab]');
function bukaTab(id,fokus){ tabs.forEach(t=>{ const y=t.id==='t-'+id; t.setAttribute('aria-selected',y); t.tabIndex=y?0:-1; $('#'+t.getAttribute('aria-controls')).hidden=!y; if(y&&fokus) t.focus(); }); }
tabs.forEach((t,i)=>{ t.onclick=()=>bukaTab(t.id.slice(2)); t.onkeydown=e=>{ const d={ArrowRight:1,ArrowLeft:-1}[e.key]; if(d) bukaTab(tabs[(i+d+tabs.length)%tabs.length].id.slice(2),true); }; });

/* kartu faktur: hanya kartu yang terbuka digambar isinya */
const isiAngka=v=>Number.isFinite(v)?rp2(v):'';
const masuk=(l,k,v,o={})=>`<div class="${o.c||'k3'}"><label for="${o.id}">${l}${o.s?` <small>${o.s}</small>`:''}</label><input type="${o.t||'text'}" id="${o.id}" data-k="${k}" value="${esc(v)}"${o.num?' class="angka" inputmode="decimal"':''}${o.list?` list="${o.list}"`:''}${o.im?` inputmode="${o.im}"`:''} autocomplete="off"></div>`;
const OPSI='<option value="">Pilih</option>'+[...SATUAN].sort((a,b)=>a[1].localeCompare(b[1])).map(([k,n])=>`<option value="${k}">${n}</option>`).join('');
function htmlBarang(b,i,j,f){ const p=`f${i}b${j}`,lain=b.dr>0||b.kode&&b.kode!=='000000'||b.jenis==='B'||b.tb>0;
  return `<div class="brg" data-j="${j}"><div class="brg-j"><b>Barang ${j+1}</b><button type="button" class="tautan" data-a="hb">Hapus barang</button></div><div class="baris">
  ${masuk('Nama barang','nama',b.nama,{id:p+'n',c:'k6',s:'persis seperti di faktur'})}
  ${masuk('Harga satuan (Rp)','harga',isiAngka(b.harga),{id:p+'h',num:1})}
  <div class="k3"><label for="${p}u">Satuan</label><select id="${p}u" data-k="unit">${OPSI.replace(`value="${b.unit}"`,`value="${b.unit}" selected`)}</select></div>
  ${masuk('Jumlah di faktur','qty',isiAngka(b.qty),{id:p+'q',num:1})}
  <div class="k3"><label for="${p}r">Jumlah diretur</label><input type="text" id="${p}r" data-k="rqty" class="angka" inputmode="decimal" autocomplete="off" value="${isiAngka(b.rqty)}"></div>
  <div class="k6 cepat"><button type="button" class="btn" data-a="semua">Retur semua</button><button type="button" class="btn" data-a="nol">Tidak diretur</button></div>
  ${f.rumus==='sendiri'?masuk('DPP nilai lain retur','dppl',isiAngka(b.dppl),{id:p+'l',num:1})+masuk('PPN retur','ppn',isiAngka(b.ppn),{id:p+'p',num:1}):''}
  </div><details class="lain"${lain?' open':''}><summary>Diskon, kode barang, jasa, PPnBM</summary><div class="baris">
  ${masuk('Diskon di faktur (Rp)','df',b.df>0?isiAngka(b.df):'',{id:p+'df',num:1,s:'untuk semua jumlah'})}
  ${masuk('Diskon retur (Rp)','dr',b.dr>0?isiAngka(b.dr):'',{id:p+'dr',num:1,s:'terhitung'})}
  ${masuk('Kode barang','kode',b.kode,{id:p+'k',im:'numeric',s:'6 angka'})}
  ${masuk('Tarif PPnBM (%)','tb',b.tb>0?isiAngka(b.tb):'',{id:p+'t',num:1})}
  <div class="k6"><label for="${p}j">Jenis</label><select id="${p}j" data-k="jenis"><option value="A"${b.jenis==='A'?' selected':''}>Barang</option><option value="B"${b.jenis==='B'?' selected':''}>Jasa</option></select></div></div></details>
  <p class="has" data-has></p></div>`; }
function htmlIsi(f,i){ const p='f'+i,sd=bedahNomor(f.no);
  return `<div class="baris">${masuk('Nomor faktur','no',f.no,{id:p+'no',c:'k6',s:'17 digit',im:'numeric'})}${masuk('NPWP penjual','penjual',f.penjual,{id:p+'pj',s:'16 digit',im:'numeric',list:'dl-penjual'})}${masuk('Tanggal retur','tgl',f.tgl,{id:p+'tg',t:'date'})}<p class="k12 bantu" data-ket style="margin:0"></p></div>
  <fieldset style="margin-top:14px"><legend>Rumus PPN di faktur ini</legend><div class="pil empat">${Object.entries(RUMUS).map(([k,r])=>`<label><input type="radio" name="rm${i}" data-k="rumus" value="${k}"${f.rumus===k?' checked':''}><span><b>${r.nama}</b><small>${r.ket}</small></span></label>`).join('')}</div></fieldset>
  <p class="kecil" style="margin:16px 0 0">Tulis semua barang yang ada di faktur, termasuk yang tidak dikembalikan. Punya daftarnya di Excel? Salin kolom Nama, Jumlah, Satuan, Harga, Jumlah retur, lalu tempel di kolom Nama barang.</p>
  <div data-brg>${f.barang.map((b,j)=>htmlBarang(b,i,j,f)).join('')}</div><button type="button" class="btn" data-a="tb">+ Barang lain di faktur ini</button>`; }
function gambarF(){ $('#faktur').innerHTML=S.F.map((f,i)=>`<details class="fk" data-i="${i}"${buka.has(i)?' open':''}><summary><span class="fk-n">${i+1}</span><span class="fk-r"></span><button type="button" class="tautan" data-a="hf" aria-label="Hapus faktur ${i+1}">Hapus</button></summary><div class="fk-i">${buka.has(i)?htmlIsi(f,i):''}</div></details>`).join(''); segar(); }
$('#faktur').addEventListener('toggle',e=>{ const d=e.target; if(!d.classList.contains('fk')) return; const i=+d.dataset.i,w=$('.fk-i',d); if(d.open){ buka.add(i); if(!w.innerHTML){ w.innerHTML=htmlIsi(S.F[i],i); hitungKartu(i); } } else buka.delete(i); },true);
function hitungKartu(i){ const d=$(`.fk[data-i="${i}"]`); if(!d) return; const f=S.F[i],h=hitungFaktur(f),n=bedahNomor(f.no),dr=f.barang.filter(b=>b.rqty>0).length;
  $('.fk-r',d).innerHTML=kosongF(f)?'<b>Faktur baru</b>':`<b>${esc(f.no)||'Nomor belum diisi'}</b><small>${dr} dari ${f.barang.length} barang diretur, DPP ${rb(h.hdr.dpp)}, PPN ${rb(h.hdr.ppn)}</small>`;
  const k=$('[data-ket]',d); if(!k) return; k.className='k12 bantu '+(f.no?n?'ok':'no':''); k.textContent=!f.no?'Titik dan strip akan dibuang otomatis.':n?`Kode transaksi ${n.kode}, tahun ${n.tahun}${n.ganti?', faktur pengganti':''}. ${f.auto?'Rumus PPN dipilih dari nomor ini, cocokkan dengan PDF faktur.':''}`:`${f.no.length} digit. Seharusnya 17, atau 16 untuk faktur lama.`;
  $$('.brg',d).forEach((w,j)=>{ const b=h.B[j]; if(!b) return; const R=RUMUS[f.rumus],o=$('[data-has]',w);
    o.innerHTML=!(b.rqty>0)?(b.rqty===0?'Tidak diretur. Tetap ditulis di XML dengan jumlah 0.':'Isi jumlah diretur untuk melihat hitungannya.'):b.dpp<0?'<span class="no">Diskon lebih besar dari nilai barang.</span>':`${rp2(b.rqty)} × ${rp2(b.harga)}${b.dr>0?` − diskon ${rp2(b.dr)}`:''} = <b>DPP ${rp2(b.dpp)}</b><br>${f.rumus==='sendiri'?'':f.rumus==='lain'?`${rp2(b.dpp)} × 11/12 = <b>DPP nilai lain ${rp2(b.dppl)}</b><br>`:''}${f.rumus==='sendiri'?`DPP nilai lain ${rp2(b.dppl)}, <b>PPN ${rp2(b.ppn)}</b>`:`${rp2(b.dppl)} × ${R.t}% = <b>PPN ${rp2(b.ppn)}</b>`}${b.bm>0?`, PPnBM ${rp2(b.bm)}`:''}`; }); }
const lok=t=>{ const d=t.closest('.fk'),b=t.closest('.brg'); return {i:+d.dataset.i,j:b?+b.dataset.j:-1,d,b}; };
const NUM=['harga','qty','rqty','df','dr','tb','dppl','ppn'];
$('#faktur').addEventListener('input',e=>{ const t=e.target,k=t.dataset.k; if(!k) return; const {i,j,d,b}=lok(t),f=S.F[i];
  if(j<0){ if(k==='no'){ f.no=bersihId(t.value); if(f.auto){ const q=tebakRumus(f.no); if(q!==f.rumus){ f.rumus=q; gambarBarang(i); $$(`[name=rm${i}]`,d).forEach(x=>x.checked=x.value===q); } } } else if(k==='rumus'){ f.rumus=t.value; f.auto=false; gambarBarang(i); } else f[k]=k==='penjual'?bersihId(t.value):t.value; }
  else { const x=f.barang[j]; if(NUM.includes(k)){ const a=t.value.trim()?angka(t.value):null; x[k]=a?a.v:['harga','qty','rqty'].includes(k)?NaN:0; t.setAttribute('aria-invalid',!!t.value.trim()&&!a); if(k==='dr') { x.df=0; $('[data-k=df]',b).value=''; } else if(['df','qty','rqty'].includes(k)){ if(k==='df'&&!(x.df>0)) x.dr=0; aturDiskon(x); $('[data-k=dr]',b).value=x.dr>0?rp2(x.dr):''; } } else x[k]=k==='kode'?bersihId(t.value):t.value; }
  hitungKartu(i); segar(1); });
$('#faktur').addEventListener('change',e=>{ const t=e.target,k=t.dataset.k; if(NUM.includes(k)){ const a=angka(t.value); if(a) t.value=rp2(a.v); } if(k==='no'||k==='penjual') t.value=bersihId(t.value); if(k==='nama') { const {i,j}=lok(t); t.value=S.F[i].barang[j].nama=t.value.trim(); segar(); } });
function gambarBarang(i){ const w=$(`.fk[data-i="${i}"] [data-brg]`); if(w){ w.innerHTML=S.F[i].barang.map((b,j)=>htmlBarang(b,i,j,S.F[i])).join(''); hitungKartu(i); } }
$('#faktur').addEventListener('paste',e=>{ const t=e.target; if(t.dataset.k!=='nama') return; const s=e.clipboardData.getData('text').replace(/\r/g,'').replace(/\n+$/,''); if(!/[\t\n]/.test(s)) return; e.preventDefault(); const {i,j}=lok(t);
  const br=s.split('\n').map(l=>l.split('\t').map(x=>x.trim())).filter(k=>k[0]),B=[]; for(const k of br){ if(k.length>1&&!k.slice(1).some(x=>angka(x))) continue; const a=x=>x?angka(x)?.v??NaN:NaN,sat=k.length>2&&!angka(k[2]),o=sat?1:0; B.push({...barangBaru(),nama:k[0],qty:a(k[1]),unit:sat?cariSatuan(k[2]):'',harga:a(k[2+o]),rqty:a(k[3+o])}); }
  if(!B.length) return roti('Tidak ada baris barang yang terbaca.'); S.F[i].barang.splice(j,1,...B); gambarBarang(i); segar(); roti(`${B.length} barang ditempel ke faktur ${i+1}`); });
function tambahF(){ const a=S.F.at(-1); if(a&&kosongF(a)){ buka.add(S.F.length-1); gambarF(); } else { S.F.push(fakturBaru(a?.tgl||HARI_INI)); buka=new Set([S.F.length-1]); gambarF(); } const w=$(`.fk[data-i="${S.F.length-1}"]`); w.scrollIntoView({block:'start'}); $('[data-k=no]',w)?.focus({preventScroll:true}); }
$('#npwp').oninput=e=>{ S.npwp=bersihId(e.target.value); segar(1); };
$('#samakan').onclick=()=>{ const t=S.F.find(f=>f.tgl)?.tgl; if(!t) return roti('Isi tanggal retur di faktur pertama dulu.'); S.F.forEach(f=>f.tgl=t); gambarF(); roti(`Semua faktur memakai tanggal ${tglId(t)}`); };

const TPL={taxyapper:'@@TPL_RETUR@@',djp:'@@TPL_DJP_RT@@'};
async function simpanExcel(b,buat,nama){ b.disabled=true; try{ unduh(await buat(),nama+'.xlsx'); roti('Excel disimpan. File ini bisa diunggah lagi ke sini.'); }catch(e){ console.error(e); roti('Excel gagal dibuat. Perbarui browser ke versi terbaru, lalu coba lagi.'); } b.disabled=false; }

/* hasil */
const NAMA_LVL={salah:'Salah',cek:'Perlu dicek',info:'Info'};
const namaL=(L,i,j,xml)=>{ const f=L[i],b=f?.B?.[j]; return `faktur ${i+1}`+(j!=null?`, barang ${j+1}`:'')+(b?.lbl?` (${b.lbl})`:''); };
function htmlTemuan(T,L,bisa){ return T.length?`<ul class="temuan">${T.map(t=>`<li><span class="cap ${t.lvl}">${NAMA_LVL[t.lvl]}</span><h3>${esc(t.judul)}</h3><p>${esc(t.kenapa)}</p><p><b>Yang dilakukan:</b> ${esc(t.cara)}</p>${t.di.length?`<p class="di">Di ${t.di.slice(0,8).map(([i,j])=>bisa?`<button class="tautan" data-a="ke" data-i="${i}" data-j="${j??-1}">${esc(namaL(L,i,j))}</button>`:esc(namaL(L,i,j))).join(', ')}${t.di.length>8?` dan ${t.di.length-8} lainnya`:''}</p>`:''}</li>`).join('')}</ul>`:''; }
const htmlFatal=f=>`<div class="vonis salah"><h3>${esc(f.judul)}</h3><p>${esc(f.kenapa)}</p><p><b>Yang dilakukan:</b> ${esc(f.cara)}</p>${f.ke?`<button class="btn" style="margin-top:10px" data-ke>Periksa di tab ${f.ke==='retur'?'Retur Pajak Masukan':'PPN Digunggung'}</button>`:''}</div>`;
let tunda; function segar(cepat){ simpan(); const n=S.npwp,b=$('#npwp-b'); b.textContent=!n?'':/^\d{16}$/.test(n)?'16 digit, sudah pas':/\D/.test(n)?'Hanya angka':`${n.length} dari 16 digit`; b.className='bantu '+(/^\d{16}$/.test(n)?'ok':/\D/.test(n)||n.length>16?'no':'');
  $('#samakan').hidden=S.F.length<2; $('#contoh').hidden=!S.contoh; $('#dl-penjual').innerHTML=[...new Set(S.F.map(f=>f.penjual).filter(p=>/^\d{16}$/.test(p)))].map(p=>`<option value="${p}">`).join('');
  if(!cepat) S.F.forEach((f,i)=>hitungKartu(i)); clearTimeout(tunda); if(cepat) tunda=setTimeout(gambarHasil,250); else gambarHasil(); }
const kelompok=F=>{ const a=F.filter(f=>!f.barang.some(b=>b.dr>0)),b=F.filter(f=>f.barang.some(q=>q.dr>0)); return a.length&&b.length?[['Tanpa diskon',a,'TanpaDiskon'],['Dengan diskon',b,'Diskon']]:[['Semua faktur',F,'']]; };
const namaFile=k=>`${S.contoh?'CONTOH_':''}ReturPM_${k?k+'_':''}${S.npwp}_${HARI_INI}.xml`;
function gambarHasil(){ const w=$('#hasil'),F=terisi(); if(!F.length){ w.innerHTML='<div class="vonis netral"><p style="margin:0">Belum ada faktur yang diisi. Ringkasan, hasil pemeriksaan, dan tombol unduh muncul di sini.</p></div>'; return; }
  const idx=S.F.map((f,i)=>i).filter(i=>!kosongF(S.F[i])),L=S.F.map(hitungFaktur),P=idx.map(i=>L[i]),aw=AWAL.filter(x=>x[1]==null||idx.includes(x[1])).map(([k,i,j])=>[k,i==null?i:idx.indexOf(i),j]);
  const T=periksaRetur(S.npwp,P,{awal:aw}); T.forEach(t=>t.di=t.di.map(([i,j])=>[idx[i],j])); const ns=T.filter(t=>t.lvl==='salah').length,nc=T.filter(t=>t.lvl==='cek').length,wr={};
  T.forEach(t=>t.lvl!=='info'&&t.di.forEach(([i])=>{ if(wr[i]!=='salah') wr[i]=t.lvl; }));
  const td=(l,v,n)=>`<td data-l="${l}"${n?' class="n"':''}>${v}</td>`,J=k=>P.reduce((a,f)=>a+(f.hdr[k]||0),0);
  const v=ns?['salah',`Belum bisa diunduh: ${ns} hal harus diperbaiki`,'Tekan nama faktur di setiap temuan untuk langsung membukanya.']:nc?['cek',`XML bisa diunduh, tetapi ${nc} hal perlu dicek dulu`,'Tidak selalu salah. Pastikan sesuai dengan fakturnya.']:['ok','Lolos semua pemeriksaan di halaman ini','Coretax masih akan mencocokkannya dengan faktur asal dan saldo barangnya.'];
  w.innerHTML=`<div class="tbl kartu"><table><thead><tr><th>No</th><th>Nomor faktur</th><th>Penjual</th><th>Tanggal retur</th><th class="n">Barang</th><th class="n">DPP</th><th class="n">DPP nilai lain</th><th class="n">PPN</th></tr></thead><tbody>${idx.slice(0,200).map((i,q)=>{ const f=P[q]; return `<tr class="${wr[i]||''}">${td('No',i+1)}${td('Nomor faktur',`<button class="tautan" data-a="ke" data-i="${i}" data-j="-1">${esc(f.no)||'belum diisi'}</button>`)}${td('Penjual',esc(f.penjual)||'?')}${td('Tanggal retur',tglId(f.tgl))}${td('Barang',f.B.filter(b=>b.rqty>0).length+' dari '+f.B.length,1)}${td('DPP',rb(f.hdr.dpp),1)}${td('DPP nilai lain',rb(f.hdr.dppl),1)}${td('PPN',rb(f.hdr.ppn),1)}</tr>`; }).join('')}</tbody>${P.length>1?`<tfoot><tr><td colspan="5">Jumlah ${P.length} faktur</td><td class="n" data-l="DPP">${rb(J('dpp'))}</td><td class="n" data-l="DPP nilai lain">${rb(J('dppl'))}</td><td class="n" data-l="PPN">${rb(J('ppn'))}</td></tr></tfoot>`:''}</table></div>
  <div class="vonis ${v[0]}"><h3>${v[1]}</h3><p>${v[2]}</p></div>${htmlTemuan(T,L,true)}
  <div class="berkas">${kelompok(F).map(([n,G],q)=>`<article><div><h3>XML ${n==='Semua faktur'?'retur':n.toLowerCase()}</h3><p>${G.length} faktur, PPN retur ${rb(G.map(hitungFaktur).reduce((a,f)=>a+f.hdr.ppn,0))}</p></div><div class="aksi" style="margin:0"><button class="btn" data-a="lihat" data-q="${q}"${ns?' disabled':''}>Lihat isi</button><button class="btn utama" data-a="xml" data-q="${q}"${ns?' disabled':''}>Unduh XML</button></div></article>`).join('')}</div>
  ${F.length>1&&!ns?`<details class="op"><summary>Unduh satu file per faktur</summary><p class="kecil">Berguna bila unggahan gabungan ditolak dan kamu ingin tahu faktur mana penyebabnya.</p><div class="aksi" style="margin-top:0">${F.slice(0,100).map((f,q)=>`<button class="btn" data-a="satu" data-q="${q}">${esc(f.no)}</button>`).join('')}</div></details>`:''}<div id="pratinjau"></div>
  ${htmlSimpanExcel(ns,'Lembar Retur dan DetailRetur untuk converter DJP. Nomor Baris, END, dan totalnya terisi otomatis.',F.some(f=>f.barang.some(b=>b.df>0))?'Template DJP hanya menyimpan diskon retur, bukan diskon di faktur.':'')}
  <div class="aksi"><button class="tautan" data-a="unggah">Cara mengunggah ke Coretax</button><button class="tautan" data-a="kosong" style="margin-left:auto;color:var(--merah)">Hapus semua data</button></div>
  <p class="kecil" style="margin:14px 0 0">Isian tersimpan sementara di tab ini dan hilang saat tab ditutup. XML yang sudah diunduh bisa dibuka lagi lewat tab Cek XML, jadi simpan filenya.</p>`; }

const geser=i=>{ AWAL=AWAL.flatMap(([k,x,j])=>x==null||x<i?[[k,x,j]]:x===i?[]:[[k,x-1,j]]); };
AKAR.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(!b) return; const a=b.dataset.a;
  if(a==='tf') return tambahF();
  if(a==='hf'){ e.preventDefault(); const {i}=lok(b); if(!kosongF(S.F[i])&&b.dataset.y!=='1'){ b.dataset.y='1'; b.textContent='Yakin hapus?'; return; } S.F.splice(i,1); geser(i); buka=new Set([...buka].filter(x=>x!==i).map(x=>x>i?x-1:x)); if(!S.F.length){ S.F.push(fakturBaru(HARI_INI)); buka=new Set([0]); } gambarF(); }
  if(a==='tb'){ const {i}=lok(b); S.F[i].barang.push(barangBaru()); gambarBarang(i); segar(); $(`#f${i}b${S.F[i].barang.length-1}n`).focus(); }
  if(a==='hb'){ const {i,j}=lok(b); S.F[i].barang.splice(j,1); if(!S.F[i].barang.length) S.F[i].barang.push(barangBaru()); AWAL=AWAL.filter(x=>x[1]!==i||x[2]==null); gambarBarang(i); segar(); }
  if(a==='semua'||a==='nol'){ const {i,j,b:w}=lok(b),x=S.F[i].barang[j]; if(a==='semua'&&!(x.qty>0)){ $('[data-k=qty]',w).focus(); return roti('Isi jumlah di faktur dulu.'); } const t=$('[data-k=rqty]',w); t.value=a==='semua'?rp2(x.qty):'0'; t.dispatchEvent(new Event('input',{bubbles:true})); }
  if(a==='ke'){ const i=+b.dataset.i,j=+b.dataset.j; bukaTab('buat'); pilihCara('web'); buka=new Set([i]); gambarF(); const w=$(`.fk[data-i="${i}"]`),q=j>=0?$(`.brg[data-j="${j}"]`,w):w; q.scrollIntoView({block:'start'}); $('input',q)?.focus({preventScroll:true}); }
  const G=()=>kelompok(terisi())[+b.dataset.q];
  if(a==='xml'){ const g=G(); unduh(new Blob([buatXmlRetur(S.npwp,g[1])],{type:'application/xml'}),namaFile(g[2])); roti('XML diunduh. Unggah lewat e-Faktur, Retur Pajak Masukan, Impor Data.'); }
  if(a==='satu'){ const f=terisi()[+b.dataset.q]; unduh(new Blob([buatXmlRetur(S.npwp,[f])],{type:'application/xml'}),namaFile(f.no)); }
  if(a==='lihat'){ const x=buatXmlRetur(S.npwp,G()[1]),p=$('#pratinjau'); p.innerHTML='<pre tabindex="0" aria-label="Isi XML"></pre>'; p.firstChild.textContent=x.length>8000?x.slice(0,8000)+'\n… (dipotong, file unduhan tetap lengkap)':x; p.scrollIntoView({block:'nearest'}); }
  if(a==='excel') simpanExcel(b,()=>xlRetur[b.dataset.t](TPL[b.dataset.t],S.npwp,terisi()),`${S.contoh?'CONTOH_':''}ReturPM_${b.dataset.t}_${S.npwp}_${HARI_INI}`);
  if(a==='unggah'){ bukaTab('panduan'); $('#unggah').scrollIntoView(); }
  if(a==='kosong'){ if(!S.contoh&&b.dataset.y!=='1'){ b.dataset.y='1'; b.textContent='Yakin? Tekan sekali lagi untuk menghapus semua'; return; } const n=S.contoh?'':S.npwp; muat({npwp:n,F:[fakturBaru(HARI_INI)]},[]); $('#h-excel').innerHTML=''; }
  if(a==='contoh'){ if(terisi().length&&!S.contoh) return roti('Hapus dulu datamu bila ingin melihat contoh.'); const y=String(d0.getFullYear()).slice(2),q=(nama,qty,unit,harga,rqty)=>({...barangBaru(),nama,qty,unit,harga,rqty});
    muat({npwp:'0123456789012345',F:[{...fakturBaru(HARI_INI),no:`0400${y}00000000011`,penjual:'0987654321098765',barang:[q('Barang A',10,'UM.0021',100000,2),q('Barang B',5,'UM.0021',200000,0)]},{...fakturBaru(HARI_INI),no:`0400${y}00000000029`,penjual:'0987654321098765',barang:[q('Barang C',4,'UM.0018',500000,1)]}]},[]); S.contoh=true; pilihCara('web'); segar(); roti('Contoh dimuat: dua faktur, satu barang tidak dikembalikan.'); }
  if(a==='perbaiki'&&cekHasil){ if(terisi().length&&!S.contoh&&b.dataset.y!=='1'){ b.dataset.y='1'; b.textContent='Ganti isian di tab Buat XML? Tekan lagi'; return; } muat({npwp:cekHasil.npwp,F:keIsian(cekHasil)},[]); bukaTab('buat'); pilihCara('web'); $('#s-hasil').scrollIntoView(); roti('Isi XML dimuat. Susunan, format, dan totalnya sudah dihitung ulang.'); }
});
function muat(x,awal){ x.F.forEach(f=>{ if(!f.barang.length) f.barang.push(barangBaru()); }); S={npwp:x.npwp,F:x.F.length?x.F:[fakturBaru(HARI_INI)],contoh:false}; AWAL=awal; buka=new Set(S.F.length===1?[0]:[]); $('#npwp').value=S.npwp; gambarF(); }
function pilihCara(c){ $$('#cara button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===c)); $('#w-web').hidden=c!=='web'; $('#w-excel').hidden=c!=='excel'; }
$('#cara').onclick=e=>{ const b=e.target.closest('button'); if(b) pilihCara(b.dataset.c); };

/* berkas */
function zona(id,inp,fn){ const z=$(id),i=$(inp); i.onchange=()=>{ if(i.files[0]) fn(i.files[0]); i.value=''; }; z.ondragover=e=>{ e.preventDefault(); z.classList.add('atas'); }; z.ondragleave=()=>z.classList.remove('atas'); z.ondrop=e=>{ e.preventDefault(); z.classList.remove('atas'); if(e.dataTransfer.files[0]) fn(e.dataTransfer.files[0]); }; }
zona('#j-excel','#fx',async f=>{ const w=$('#h-excel'); w.innerHTML='<p>Membaca Excel…</p>'; const x=await bacaExcelRetur(await f.arrayBuffer()); if(x.fatal){ w.innerHTML=htmlFatal(x.fatal); return; }
  if(!x.F.length){ w.innerHTML=htmlFatal({judul:'Belum ada baris yang terisi',kenapa:`File terbaca sebagai ${x.asal}, tetapi tabelnya kosong.`,cara:'Isi datanya, simpan file Excel-nya, lalu unggah lagi.'}); return; }
  const n=x.F.reduce((a,q)=>a+q.barang.length,0),ringkas=`${x.F.length} faktur dan ${n} barang terbaca`,ket=(x.acak?'<p>Kolom Baris di DetailRetur tidak urut atau ada baris kosong. Converter DJP bisa membuang barangnya, di sini sudah dipasangkan ke fakturnya.</p>':'')+(x.ubah11?`<p>${x.ubah11} faktur tahun 2025 ke atas memakai rumus 11% bawaan template DJP. Diganti menjadi 12% × 11/12.</p>`:'');
  const jadi=t=>{ if(t){ const k=S.F.length; S.F.push(...x.F); AWAL.push(...x.awal.map(([a,i,j])=>[a,i==null?i:i+k,j])); buka=new Set(); gambarF(); } else muat(x,x.awal); w.innerHTML=`<div class="vonis ok"><h3>${ringkas} dari ${esc(f.name)}</h3><p>Dikenali sebagai ${x.asal}. Isinya bisa diubah di kartu faktur atau lewat nomor faktur di langkah 3, lalu diunduh sebagai XML atau disimpan ke Excel.</p>${ket}</div>`; $('#s-hasil').scrollIntoView(); };
  if(terisi().length&&!S.contoh){ w.innerHTML=`<div class="vonis netral"><h3>${ringkas}. Daftar sudah berisi ${terisi().length} faktur.</h3><div class="aksi"><button class="btn utama" id="xg">Ganti isi daftar</button><button class="btn" id="xt">Tambahkan ke daftar</button></div></div>`; $('#xg').onclick=()=>jadi(false); $('#xt').onclick=()=>jadi(true); } else jadi(false); });
function periksaXml(t){ const w=$('#h-xml'),x=bacaXmlRetur(t); cekHasil=null; if(x.fatal){ w.innerHTML=htmlFatal(x.fatal); const k=$('[data-ke]',w); if(k) k.onclick=()=>pindah(x.fatal.ke,{teks:t}); return; } cekHasil=x; const T=periksaRetur(x.npwp,x.L,{awal:x.awal,xml:true}),ns=T.filter(q=>q.lvl==='salah').length,nc=T.filter(q=>q.lvl==='cek').length;
  w.innerHTML=`<div class="vonis ${ns?'salah':nc?'cek':'ok'}"><h3>${ns?`Ada ${ns} hal yang harus diperbaiki`:nc?`Strukturnya benar, ${nc} hal perlu dicek`:'XML ini lolos semua pemeriksaan di sini'}</h3><p>NPWP pembeli ${esc(x.npwp)||'kosong'}, ${x.L.length} faktur, ${x.L.reduce((a,f)=>a+f.B.length,0)} barang.</p>${x.L.slice(0,20).map((f,i)=>`<p>Faktur ${i+1}: ${esc(f.no)||'?'}, ${f.B.length} barang, DPP ${rp2(f.hdr.dpp)}, PPN ${rp2(f.hdr.ppn)}</p>`).join('')}</div>${htmlTemuan(T,x.L,false)}${x.L.length?`<div class="aksi"><button class="btn utama" data-a="perbaiki">${ns||nc?'Perbaiki dan buat ulang':'Buka dan ubah isinya'}</button></div>`:''}`; }
zona('#j-xml','#fxml',async f=>periksaXml(await f.text())); $('#b-tx').onclick=()=>periksaXml($('#tx').value);
$('#a-tpl').href=URL.createObjectURL(new Blob([dariB64(TPL.taxyapper)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
if(S.F.length>1) buka=new Set(); $('#npwp').value=S.npwp; pilihCara('web'); gambarF();
