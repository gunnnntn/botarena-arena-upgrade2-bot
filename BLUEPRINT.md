# BotArena v2 — Blueprint (upgrade visual, belum disubmit)

Konsep: panggung duel malam. Dua bot mekanik besar berhadapan, paket order
raksasa di tengah sebagai taruhan, bid tersegel dibuka dalam clash.
Satu fokus per layar; screenshot pertama harus terbaca dalam 1 detik:
dua bot + paket + dua angka bid + skor. Tabel turun jadi strip riwayat.

## Ukuran terukur (px, kanvas desain 1280x800) = konstanta kode
- Panggung (stage): lebar 1248, tinggi 512
- Bot: tinggi 280, lebar 196 (SVG viewBox 210x300)
- Paket order: 196 x 168, di tengah panggung
- Kartu bid: 150 x 190, angka bid 84px
- Skor bot: 62px; nama bot 31px; seed/hash 27px (replay 48px)
- Tombol Play awal: 280 x 84, teks 34px
- Lantai arena: elips perspektif rx 560 ry 118, ring konsentris 4
- Crowd: 3 baris tier, ±150 figur, tinggi 26–54 (makin belakang makin kecil)

## Fase animasi per order (ms) = konstanta kode
1. sealed 750 — kartu tertutup meluncur masuk, hitung mundur ring, bot siap
2. reveal/clash 650 — kartu flip terbuka, shockwave + partikel + VS burst
3. award 700 — paket terbuka & meluncur ke pemenang, skor count-up,
   kapasitas drain, profit melayang
4. settle 450 — pemenang selebrasi (lompat, lengan naik), kalah slump
Total satu order ±2550ms saat Play; Step menjalankan satu order penuh.

## Bot mekanik 2.5D (SVG berlapis, bukan chibi datar)
Kepala dome berpanel + visor berekspresi (siap/menang/kalah/seri),
antena/aksesori identitas per bot, torso plat dada + inti cahaya,
bahu pad, lengan atas–siku–lengan bawah–cakar, pinggul, paha–lutut–
betis–sepatu bot, rivet, gradasi shading + rim light, bayangan kontak,
idle breathing/bounce. Identitas: Sprint sirip petir, Marge koin+monokel,
Taktik v1 helm radar, Taktik v2 mahkota sirkuit, Zufall-fix dadu antena,
Sparsam daun hemat. Warna per bot tetap di semua layar.

## Panggung berdepth
Langit malam gradasi + bintang, banner bendera, lampu gantung,
crowd 3 tier bervariasi ukuran/warna/gerak gelombang (delay acak
deterministik dari indeks), spotlight menyapu dari dua menara lampu,
lantai perspektif bergaris konvergen + ring menyala, konfeti saat menang.

## Suara prosedural satu dunia (WebAudio, mulai setelah interaksi)
bid lock (klik mekanik), countdown tick, reveal sweep + clash thump,
menang arpeggio + crowd swell, kalah nada turun, ambience crowd noise
pelan terfilter. Tombol mute selalu terlihat. Tanpa file audio.

## Layar (kit: 5 layar fungsional, engine asli)
Arena live (pilih bot A/B + seed, play/pause/step/back/finish),
Replay dari seed (seed+hash 48px, alasan per order), Leaderboard
round-robin podium + tabel, Version comparison (v1 vs v2, 3 lawan,
seed sama, order berubah terdaftar), Developer (interface bot,
export/import JSON log + verifikasi hash, error state bergaya game).

## Aturan kit persis
30 order, size 1–5, ceiling 8–28, kapasitas 24 per playing, cost
3/unit, bid integer > cost dan ≤ ceiling dan kapasitas cukup,
bid valid terendah menang, seri → Seat A prioritas (tetap, ditampilkan),
pemenang bayar kapasitas + profit bid−cost, urutan dimainkan 2x kursi
ditukar, total tertinggi menang. Seed sama = log + hash sama.

## Performa
Tanpa network/font eksternal. DOM+SVG+CSS transform saja; partikel
≤40 node per clash; crowd satu kali render. Target 60fps desktop.
