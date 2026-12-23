/* ===== BERSAMA: angka, tanggal, XML, Excel ===== */
const BULAN='Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' ');
const NOL16='0000000000000000';
const bagi=(a,b)=>Math.floor((2*a+b)/(2*b)); // pembulatan 0,5 ke atas, tanpa galat desimal
const dua=n=>String(n).padStart(2,'0');
const akhirBulan=(y,m)=>new Date(y,m,0).getDate();
function angka(v){ // teks rupiah gaya Indonesia/Inggris -> {n,desimal}; null bila bukan angka
  if(typeof v==='number') return isFinite(v)?{v,n:Math.sign(v)*Math.floor(Math.abs(v)+.5),desimal:!Number.isInteger(v)}:null;
  let s=String(v??'').trim().replace(/^rp\.?/i,'').replace(/[\s\u00a0]/g,'').replace(/,-$/,'');
  const neg=/^-|^\(.*\)$/.test(s); s=s.replace(/^-|[()]/g,'');
  if(!/^\d[\d.,]*$/.test(s)) return null;
  const t=s.lastIndexOf('.'),k=s.lastIndexOf(',');
  if(t>=0&&k>=0){ const d=Math.max(t,k); s=s.slice(0,d).replace(/[.,]/g,'')+'.'+s.slice(d+1).replace(/[.,]/g,''); }
  else if(t>=0||k>=0){ s=/^\d{1,3}([.,]\d{3})+$/.test(s)?s.replace(/[.,]/g,''):/^\d+[.,]\d+$/.test(s)?s.replace(',','.'):'x'; }
  const n=Number(s); if(!isFinite(n)) return null;
  return {v:neg?-n:n,n:(neg?-1:1)*Math.floor(n+.5),desimal:!Number.isInteger(n)};
}
function tglSah(y,m,d){ return y>=1990&&y<2100&&m>=1&&m<=12&&d>=1&&d<=akhirBulan(y,m)?`${y}-${dua(m)}-${dua(d)}`:''; }
function bacaTgl(v,th1904){
  if(typeof v==='number'){ if(v<20000||v>80000) return ''; const x=new Date(Date.UTC(th1904?1904:1899,th1904?0:11,th1904?1:30)+Math.floor(v)*864e5); return tglSah(x.getUTCFullYear(),x.getUTCMonth()+1,x.getUTCDate()); }
  const s=String(v??'').trim(); let m;
  if(m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[T ].*)?$/)) return tglSah(+m[1],+m[2],+m[3]);
  if(m=s.match(/^(\d{1,2})[-\/. ](\d{1,2})[-\/. ](\d{4})$/)) return tglSah(+m[3],+m[2],+m[1]);
  if(m=s.match(/^(\d{1,2})[-\/ ]([a-z]{3,})[-\/ ](\d{4})$/i)){ const a=m[2].toLowerCase().slice(0,3),i=BULAN.findIndex(b=>b.toLowerCase().slice(0,3)===a),e={may:4,aug:7,oct:9,dec:11,agt:7}[a]; return tglSah(+m[3],(i>=0?i:e??-1)+1,+m[1]); }
  return '';
}
const jenisId=id=>!id||id===NOL16?'NIK':id[0]==='0'?'NPWP':'NIK';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rb=n=>Number.isFinite(n)?n.toLocaleString('id-ID'):'?';
const tglId=t=>t?t.split('-').reverse().join('/'):'?';

const xesc=s=>String(s??'').replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function bukaXml(teks){
  teks=teks.replace(/^\uFEFF/,'');
  const gagal=(judul,kenapa,cara)=>({fatal:{judul,kenapa,cara}});
  if(!teks.trim()) return gagal('File kosong','Tidak ada isi yang bisa dibaca.','Unduh ulang XML-nya.');
  if(teks.startsWith('PK')) return gagal('Ini file Excel atau ZIP, bukan XML','Isi file diawali tanda arsip ZIP. Mengganti nama akhiran file tidak mengubahnya menjadi XML.','Unggah Excel di tab Buat XML, atau ekstrak dulu ZIP-nya.');
  if(/^\s+<\?xml/.test(teks)) return gagal('Ada spasi atau baris kosong sebelum <?xml','Deklarasi XML harus berada di karakter pertama.','Hapus semua karakter sebelum <?xml.');
  const amp=teks.search(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/i);
  if(amp>=0) return gagal(`Tanda & belum diubah (baris ${teks.slice(0,amp).split('\n').length})`,'Di XML, tanda & punya arti khusus. Nama seperti "Toko A & B" membuat seluruh file gagal dibaca.','Tulis &amp; sebagai pengganti &, atau buat XML-nya lewat halaman ini.');
  const d=new DOMParser().parseFromString(teks,'application/xml'),e=d.querySelector('parsererror');
  if(e){ const b=(e.textContent.match(/line (?:number )?(\d+)/i)||[])[1]; return gagal('Struktur XML rusak'+(b?` di sekitar baris ${b}`:''),'Ada tag yang tidak ditutup, tertutup dua kali, atau tertukar. Coretax menolak seluruh file.','Bandingkan tag pembuka dan penutup di baris itu, misalnya <VAT> harus ditutup </VAT>.'); }
  return {akar:d.documentElement};
}
/* ===== BACA EXCEL (.xlsx) LANGSUNG DI PERAMBAN ===== */
async function bukaZip(buf){
  const v=new DataView(buf),u=new Uint8Array(buf),td=new TextDecoder();
  let e=u.length-22; while(e>=0&&v.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw Error('bukan-xlsx');
  let p=v.getUint32(e+16,true); const n=v.getUint16(e+10,true),f=new Map();
  for(let i=0;i<n;i++){ const nl=v.getUint16(p+28,true); f.set(td.decode(u.subarray(p+46,p+46+nl)),{c:v.getUint16(p+10,true),crc:v.getUint32(p+16,true),z:v.getUint32(p+20,true),n:v.getUint32(p+24,true),o:v.getUint32(p+42,true)}); p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true); }
  const mentah=nama=>{ const x=f.get(nama); if(!x) return null; const s=x.o+30+v.getUint16(x.o+26,true)+v.getUint16(x.o+28,true); return {...x,d:u.subarray(s,s+x.z)}; };
  const ambil=async nama=>{ const x=mentah(nama); if(!x) return null; const d=x.d;
    return x.c===0?td.decode(d):new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); };
  return Object.assign(ambil,{mentah,daftar:[...f.keys()]});
}
const kol=s=>[...s].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0);
async function bacaXlsx(buf){
  const ambil=await bukaZip(buf),dom=async n=>{ const t=await ambil(n); return t?new DOMParser().parseFromString(t,'application/xml'):null; };
  const T=(n,t)=>[...n.getElementsByTagNameNS('*',t)],wb=await dom('xl/workbook.xml'); if(!wb) throw Error('bukan-xlsx');
  const rel=Object.fromEntries(T(await dom('xl/_rels/workbook.xml.rels'),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  const ss=await dom('xl/sharedStrings.xml'),teks=ss?T(ss,'si').map(s=>T(s,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')):[];
  const th1904=/^(1|true)$/.test(T(wb,'workbookPr')[0]?.getAttribute('date1904')||'');
  const sheet=[]; for(const s of T(wb,'sheet')){
    const t=rel[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id')]; if(!t) continue;
    const d=await dom(t.startsWith('/')?t.slice(1):'xl/'+t); if(!d) continue; const baris=new Map(); let no=0;
    for(const r of T(d,'row')){ no=+r.getAttribute('r')||no+1; const o={}; let k=0;
      for(const c of r.children){ if(c.localName!=='c') continue; const a=c.getAttribute('r'); k=a?kol(a.replace(/\d/g,'')):k+1; const ty=c.getAttribute('t'),x=[...c.children].find(y=>y.localName==='v')?.textContent;
        const val=ty==='inlineStr'?T(c,'t').map(y=>y.textContent).join(''):x==null||x===''||ty==='e'?null:ty==='s'?teks[+x]:ty==='str'||ty==='d'?x:ty==='b'?x==='1':Number(x);
        if(val!=null&&String(val).trim()!=='') o[k]=typeof val==='string'?val.trim():val; }
      if(Object.keys(o).length) baris.set(no,o); }
    sheet.push({nama:s.getAttribute('name'),baris});
  }
  return {sheet,th1904};
}
const teksId=(v,awal,k,i)=>{ // nomor identitas dari sel Excel
  if(v==null) return ''; if(typeof v==='number'){ if(v===0) return NOL16; const s=v.toLocaleString('fullwide',{useGrouping:false}); if(s.length>=16) awal.push([k,i]); return s.padStart(k==='xl_id'?16:s.length,'0'); }
  return String(v).replace(/[\s.\-']/g,''); };
/* ===== TULIS EXCEL ===== */
const CRC=(()=>{ const t=new Uint32Array(256); for(let i=0;i<256;i++){ let c=i; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[i]=c; } return t; })();
const crc32=d=>{ let c=~0; for(const b of d) c=CRC[(c^b)&255]^(c>>>8); return ~c>>>0; };
/* files: [nama, isi]; isi berupa teks, atau {c,crc,n,d} yang sudah dimampatkan */
function zipSimpan(files){
  const te=new TextEncoder(),out=[],cd=[]; let pos=0;
  for(const [nama,isi] of files){ const n=te.encode(nama); let x=isi; if(typeof isi==='string'){ const d=te.encode(isi); x={c:0,crc:crc32(d),n:d.length,d}; }
    const kepala=(sig,pusat)=>{ const v=new DataView(new ArrayBuffer(pusat?46:30)); let p=0; const s=(z,w)=>{ w===4?v.setUint32(p,z,true):v.setUint16(p,z,true); p+=w; }; s(sig,4); if(pusat) s(20,2); s(20,2); s(0x0800,2); s(x.c,2); s(0,2); s(0x21,2); s(x.crc,4); s(x.d.length,4); s(x.n,4); s(n.length,2); s(0,2); if(pusat){ s(0,2); s(0,2); s(0,2); s(0,4); s(pos,4); } return new Uint8Array(v.buffer); };
    const l=kepala(0x04034b50,false); cd.push(kepala(0x02014b50,true),n); out.push(l,n,x.d); pos+=l.length+n.length+x.d.length; }
  const z=cd.reduce((a,b)=>a+b.length,0),v=new DataView(new ArrayBuffer(22)); v.setUint32(0,0x06054b50,true); v.setUint16(8,files.length,true); v.setUint16(10,files.length,true); v.setUint32(12,z,true); v.setUint32(16,pos,true);
  return new Blob([...out,...cd,new Uint8Array(v.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
async function mampatkan(teks){ const d=new TextEncoder().encode(teks); return {c:8,crc:crc32(d),n:d.length,d:new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())}; }
/* ===== ISI TEMPLATE EXCEL: hanya bagian yang berubah ditulis ulang, sisanya disalin apa adanya ===== */
const dariB64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const seriTgl=t=>t?Date.UTC(+t.slice(0,4),+t.slice(5,7)-1,+t.slice(8))/864e5+25569:null;
const ada=v=>typeof v==='number'?(Number.isFinite(v)?v:null):v==null||v===''?null:v;
/* nilai sel: teks, angka, null (kosong), atau {f:rumus,v:hasil} */
function selXl(r,s,x){ const g=s==null||s===''?'':` s="${s}"`,f=x&&typeof x==='object'?x.f:null,v=ada(f?x.v:x);
  if(f) return `<c r="${r}"${g}><f>${xesc(f)}</f>${v==null?'':`<v>${v}</v>`}</c>`;
  return v==null?`<c r="${r}"${g}/>`:typeof v==='number'?`<c r="${r}"${g}><v>${v}</v></c>`:`<c r="${r}"${g} t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`; }
const isiSel=(xml,isi)=>xml.replace(/<c r="([A-Z]+\d+)"(?: s="(\d+)")?[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g,(m,r,s)=>r in isi?selXl(r,s,isi[r]):m);
async function isiTemplate(b64,ubah){ // ubah: {'nama sheet' atau 'xl/…': fn(xml)}
  const z=await bukaZip(dariB64(b64).buffer),wb=await z('xl/workbook.xml'),rel=await z('xl/_rels/workbook.xml.rels'),atr=(t,a)=>(t.match(new RegExp(`\\b${a}="([^"]*)"`))||[])[1],peta={};
  for(const k in ubah){ if(k.startsWith('xl/')){ peta[k]=ubah[k]; continue; }
    const id=atr(wb.match(/<sheet [^>]*>/g).find(t=>atr(t,'name')===k),'r:id'),t=atr(rel.match(/<Relationship [^>]*>/g).find(q=>atr(q,'Id')===id),'Target'); peta[t.startsWith('/')?t.slice(1):'xl/'+t]=ubah[k]; }
  return zipSimpan(await Promise.all(z.daftar.map(async n=>[n,peta[n]?await mampatkan(peta[n](await z(n))):z.mentah(n)])));
}
/* tabel template sendiri: baris siap pakai diisi; bila kurang, baris terakhir digandakan beserta rumusnya */
function isiTabel(xml,awal,baris,kepala){
  const m=xml.indexOf(`<row r="${awal}"`),t=xml.indexOf('</sheetData>'),R=xml.slice(m,t).match(/<row [\s\S]*?<\/row>/g),z=awal+R.length-1,akhir=Math.max(z,baris.length>R.length?awal+baris.length+99:0);
  const contoh=R.at(-1),geser=n=>contoh.replace(`<row r="${z}"`,`<row r="${n}"`).replace(/\b([A-Z])(\d+)\b/g,(q,k,x)=>+x===z?k+n:+x===z-1?k+(n-1):q);
  for(let n=z+1;n<=akhir;n++) R.push(geser(n));
  const isi=R.map((r,i)=>{ const v=baris[i]; if(!v&&i<=z-awal) return r; const o={}; for(const k in v||{}) o[k+(awal+i)]=v[k]; if(i>z-awal&&/^[^>]*><c r="A\d+"[^>]*><v>/.test(r)) o['A'+(awal+i)]=i+1; return isiSel(r,o); }).join('');
  const luas=s=>akhir===z?s:s.replace(new RegExp(`([A-Z]\\d+:\\$?[A-Z]\\$?)${z}\\b`,'g'),`$1${akhir}`);
  return luas(isiSel(xml.slice(0,m),kepala))+isi+luas(xml.slice(t));
}
const htmlSimpanExcel=(ns,djp,cat)=>`<section class="simpan-xl"><h3>Simpan ke Excel</h3><p>${ns?'Belum selesai? Simpan dulu, lalu unggah lagi ke sini untuk melanjutkan.':'Perubahan di halaman ini ikut tersimpan, dan filenya bisa diunggah lagi ke sini.'}</p><div class="berkas">
  <article><div><h4>Template taxyapper</h4><p class="kecil">Paling mudah dilanjutkan di Excel. Ada pilihan, rumus, dan hasil cek per baris.</p></div><button class="btn" data-a="excel" data-t="taxyapper">Simpan Excel taxyapper</button></article>
  <article><div><h4>Template DJP</h4><p class="kecil">${djp}</p></div><button class="btn" data-a="excel" data-t="djp">Simpan Excel DJP</button></article></div>${cat?`<p class="kecil">${cat}</p>`:''}</section>`;
