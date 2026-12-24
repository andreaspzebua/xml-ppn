# Generator XML PPN Coretax

Situs statis untuk membuat dan memeriksa XML PPN Coretax. Bukan aplikasi resmi DJP.

`index.html` berisi tiga tab: PPN Digunggung (I.A.5, I.A.9, I.B), Retur Pajak Masukan, dan Hubungi saya. Tautan langsung ke tabnya: `/#digunggung`, `/#retur`, dan `/#hubungi`.

## Pasang di GitHub Pages

1. Pastikan `index.html` ada di folder utama repositori ini.
2. Buka Settings > Pages, pilih Deploy from a branch, branch `main`, folder `/ (root)`.
3. Untuk domain sendiri, isi Custom domain di halaman yang sama, lalu buat CNAME di DNS yang mengarah ke `<username>.github.io`.

Template Excel dan huruf sudah tertanam di HTML.

## Privasi

Semua proses terjadi di peramban. Content-Security-Policy di `<head>` memblokir pengiriman data ke luar. Satu-satunya pengecualian adalah penghitung kunjungan GoatCounter, berupa gambar 1 piksel ke `https://taxyapper.goatcounter.com/count`. Skrip `count.js` sengaja tidak dipakai supaya tidak ada kode pihak lain di halaman yang memuat data pajak. Penghitung hanya jalan di xmlppn.taxyapper.my.id.

## Mengubah isinya

- `src/umum.js`, `src/gaya.css`: dipakai semua halaman (angka, tanggal, baca Excel dan XML, tampilan)
- `src/digunggung.js`, `src/retur.js`: aturan, pemeriksaan, dan XML tiap jenis
- `src/*-ui.js`, `src/*.html`: tampilan dan teks panduan
- `template_digunggung.py`, `template_retur.py`: pembuat template Excel (butuh `openpyxl`)
- `template_djp.py`: menyiapkan template resmi DJP dari file aslinya. Cukup dijalankan lagi bila DJP menerbitkan versi baru

Rakit ulang: `python3 template_digunggung.py && python3 template_retur.py && python3 build.py`

## Hak cipta

© 2026 Andreas Zebua (taxyapper · @tax.in.talk), Asisten Penyuluh Pajak Terampil di KPP Pratama Bandung Bojonagara.

Teks panduan dan template Excel taxyapper berlisensi [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.id). Kode program dan tampilan: hak cipta dilindungi, tidak berlisensi terbuka. Template Excel DJP tetap milik Direktorat Jenderal Pajak.
