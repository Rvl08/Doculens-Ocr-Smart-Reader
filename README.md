# Doculens

Platform ekstraksi dokumen berbasis AI yang mengubah invoice, struk, dan rekening koran menjadi data terstruktur yang tervalidasi.

---

## Stack & Pendekatan

### Arsitektur

| Lapisan | Teknologi | Alasan |
|---|---|---|
| **Frontend** | Next.js 16 (static export) | Tidak butuh server — deploy sebagai aset CDN murni di Cloudflare Pages |
| **Backend** | Hono.js on Cloudflare Workers | Cold start di bawah 50ms, berjalan di edge terdekat pengguna, tanpa manajemen VM |
| **Database** | Cloudflare D1 (SQLite) | Fully managed, co-located dengan Worker, tanpa connection pool overhead |
| **File Storage** | Cloudflare R2 | S3-compatible, biaya egress nol, satu jaringan Cloudflare dengan Worker |
| **Session Cache** | Cloudflare KV | Pembacaan key-value cepat untuk sesi JWT dan penghitung rate limit |
| **Async OCR Jobs** | Cloudflare Queues | Memisahkan proses upload dari inferensi LLM yang lambat; retry otomatis saat gagal |
| **Data Fetching** | TanStack Query v5 | Sinkronisasi server-state, caching, serta penanganan loading/error dengan kode minimal |
| **Shared Types** | `packages/shared` (Zod + TS) | Satu sumber kebenaran; kontrak API tidak bisa diam-diam berbeda antara frontend dan backend |

### Pendekatan OCR / AI

Dokumen melewati pipeline empat tahap:

```
Upload (R2) → Queue → Worker Consumer → Vision LLM → D1 (hasil per field)
```

**Mengapa Vision LLM dan bukan OCR tradisional?**  
OCR berbasis template gagal ketika layout bergeser beberapa piksel — hal yang sangat umum terjadi pada invoice yang discan, struk termal, dan rekening koran dari berbagai bank. Vision-language model (GPT-4o secara default, model OpenAI-compatible lain bisa dikonfigurasi via `OCR_BASE_URL`) membaca dokumen secara *semantik*, seperti cara seorang akuntan manusia membacanya, dan memetakan nilai ke skema JSON yang ketat tanpa peduli font, rotasi, atau kualitas cetak.

**Keputusan desain utama pada extraction prompt:**
- `temperature: 0` — memaksa output yang deterministik dan dapat direproduksi
- `response_format: { type: "json_object" }` — menghilangkan kemungkinan model menulis prose yang tidak terstruktur
- Skor confidence per field (`0.00–1.00`) untuk setiap nilai yang diekstrak
- Array `low_confidence_areas` dikembalikan langsung oleh model itu sendiri
- Format tanggal ISO 8601 dan kode mata uang ISO 4217 ditegakkan di dalam prompt

---

## Asumsi yang Diambil

1. **Format dokumen adalah gambar atau PDF.** Sistem tidak menangani invoice HTML, spreadsheet, atau file teks biasa — hanya tipe file yang bisa diinterpretasikan secara visual oleh model.
2. **Satu bahasa dominan per dokumen.** Dokumen dua bahasa (misalnya invoice bilingual) dapat menghasilkan confidence lebih rendah pada field berbahasa kedua.
3. **Koneksi internet tersedia saat pemrosesan.** Worker memanggil API LLM eksternal; ekstraksi offline tidak didukung.
4. **Pengguna jujur soal penggunaan plan mereka.** Kuota dokumen bulanan ditegakkan di sisi server, tetapi tidak ditandatangani secara kriptografis — penyerang dengan JWT valid secara teori bisa mencari celah off-by-one pada kuota.
5. **Infrastruktur eksklusif Cloudflare.** Seluruh backend bersifat Cloudflare-native dan dengan sengaja menghindari Node.js-specific API, sehingga tidak portabel ke runtime lain.
6. **Verifikasi email bersifat opsional selama pengujian awal.** Flag `EMAIL_VERIFICATION_REQUIRED` memungkinkan bypass verifikasi email selagi domain Resend belum diverifikasi — flag ini **harus** diubah ke `"true"` di lingkungan produksi.

---

## AI Workflow Log

**Tool utama:** Claude Code (Anthropic) — dipakai untuk seluruh siklus pengembangan.

| Fase | Apa yang Dikerjakan AI |
|---|---|
| Desain arsitektur | Mengevaluasi stack Cloudflare-native vs. server tradisional; mengusulkan layout monorepo pnpm dengan shared types package |
| Scaffolding backend | Membuat struktur router Hono, skema D1, Zod validator, JWT auth middleware, dan queue consumer |
| Rekayasa prompt OCR | Mendesain dan mengiterasi system prompt ekstraksi; menambahkan skor confidence per field dan `low_confidence_areas` |
| Sistem anti-abuse | Mengimplementasikan rate limiting KV berbasis IP, integrasi Cloudflare Turnstile CAPTCHA, dan verifikasi email via Resend |
| Implementasi frontend | Membangun semua halaman (dashboard, daftar dokumen, review dokumen, upload, export, settings, alur autentikasi) dengan TanStack Query |
| Redesain landing page | Mengkonversi referensi desain (`landingpage.tsx`) menjadi halaman Next.js produksi dengan interactive sandbox, bento grid, dan animated pipeline graph |
| Debugging | Menelusuri error 404 di console akibat `prefetch`, teks tidak terlihat di dark mode (perbaikan CSS variable), dan peringatan Turnstile test-key |

**Prompt paling menentukan:**

Prompt yang paling membentuk kualitas ekstraksi adalah system prompt yang dikirim ke vision model (`apps/api/src/services/ocr.ts`). Keputusan desain kritis yang ada di dalamnya:

```
"low_confidence_areas": Daftar nama field (mis. "document_number", "total_amount")
di mana confidence ekstraksi lebih rendah dari 0.7.
```

Meminta *model itu sendiri* untuk melaporkan field mana yang tidak yakin — alih-alih menghitung ketidakpastian secara eksternal — terbukti menjadi sinyal confidence paling andal. Pendekatan ini menggeser beban deteksi ketidakpastian ke reasoning model sendiri, yang memiliki akses ke konteks visual (teks buram, cap tumpang tindih, tinta termal pudar) yang tidak bisa dilihat oleh heuristik pasca-pemrosesan apapun.

---

## Cara Menangani Akurasi Rendah

Ekstraksi dengan confidence rendah tidak diterima atau ditolak secara diam-diam — melainkan ditampilkan ke pengguna untuk ditinjau secara terarah:

1. **Confidence bar per field** — setiap field yang diekstrak menampilkan skor `0–100%`. Field di bawah 70% diberi warna amber atau merah.
2. **Penunjukan `low_confidence_areas`** — model mengembalikan daftar eksplisit nama field yang tidak pasti, yang kemudian disorot frontend dengan overlay bounding box berwarna di atas kanvas dokumen.
3. **Form edit human-in-the-loop** — pengguna dapat langsung mengoreksi nilai yang ditandai secara inline. Mengedit sebuah field secara otomatis memaksa confidence-nya ke `100%` dan menandai dokumen sebagai sudah ditinjau secara manual.
4. **Sinkronisasi dual-pane** — mengarahkan kursor ke field formulir akan menyorot bounding box yang sesuai di gambar dokumen, dan sebaliknya, sehingga pengguna tahu persis region visual mana yang memicu ketidakpastian.
5. **Status gating ekspor** — dokumen tidak dapat diekspor sampai semua `low_confidence_areas` dikonfirmasi atau dikoreksi secara manual. Ini mencegah data buruk masuk ke sistem downstream secara diam-diam.

---

## Yang Akan Diperbaiki Bila Waktu 2× Lipat

**Akurasi & kualitas ekstraksi**
- Fine-tune model ekstraksi khusus pada dataset invoice nyata yang dikurasi, daripada mengandalkan vision LLM serba guna. Ini akan meningkatkan akurasi secara dramatis pada struk termal berkualitas rendah dan koreksi tulisan tangan.
- Tambahkan langkah pre-processing dokumen (deskew, normalisasi kontras, denoising) sebelum dikirim ke LLM, untuk mengurangi jumlah `low_confidence_areas` yang disebabkan oleh kualitas scan — bukan oleh ambiguitas konten.
- Implementasikan validasi lintas field: jika `subtotal + tax_amount ≠ total_amount`, tandai secara otomatis terlepas dari skor confidence masing-masing field.

**Produk & keandalan**
- Selesaikan verifikasi domain Resend dan aktifkan verifikasi email di produksi (`EMAIL_VERIFICATION_REQUIRED = "true"`).
- Tambahkan dukungan webhook agar pengguna dapat berlangganan event ekstraksi-selesai dan meneruskan hasilnya langsung ke ERP mereka tanpa perlu polling.
- Bangun sistem pembelajaran template per-vendor: setelah pengguna mengoreksi field dari vendor X sebanyak tiga kali, simpan koreksi itu sebagai aturan khusus untuk vendor tersebut di masa mendatang.
- Tambahkan UI audit log yang lengkap agar tim keuangan bisa melihat siapa yang menyetujui, mengedit, atau mengekspor setiap dokumen dan kapan waktunya.

**Infrastruktur**
- Integrasikan Cloudflare Workers Analytics Engine untuk metrik akurasi ekstraksi real-time di seluruh deployment, memungkinkan deteksi model drift secara proaktif.
- Implementasikan enkripsi end-to-end untuk file yang tersimpan di R2 sehingga bahkan akses infrastruktur Cloudflare pun tidak dapat mengekspos konten dokumen.
