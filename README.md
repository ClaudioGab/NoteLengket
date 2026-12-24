# StickyDesk

Aplikasi desktop untuk sticky notes, checklist, dan kalender.

## Struktur proyek

- `src/frontend/` berisi HTML, CSS, JavaScript, dan Electron.
- `src/backend/` berisi proyek Maven serta kerangka Java dan resources.
- `docs/` berisi dokumentasi proyek.
- `src/backend/target/` dihasilkan Maven saat build.

## Menjalankan frontend

Jalankan dari root proyek menggunakan PowerShell.

```powershell
Set-Location src/frontend
npm install
npm start
```

Build backend terlebih dahulu dari root proyek. Setelah itu jalankan `npm start` dari `src/frontend/`. Electron akan menjalankan dan menghentikan backend secara otomatis.

## Backend

Backend memakai Spring Boot dan SQLite. Saat dijalankan oleh Electron, sistem memilih port lokal yang tersedia.

Setelah berada di root proyek, build Maven dapat dijalankan dengan

```powershell
mvn -f src/backend/pom.xml verify
```

Untuk menjalankan backend secara manual saat pengembangan

```powershell
java -jar src/backend/target/stickydesk-backend-0.1.0-SNAPSHOT.jar
```

Tutup backend manual sebelum membangun ulang JAR jika Windows melaporkan file sedang dipakai. Electron menyimpan database dan `backend.log` di folder data pengguna aplikasi. Database lama di direktori kerja tidak dipindahkan otomatis.

## Persiapan runtime Windows

Setelah build Maven, set `JAVA_HOME` ke JDK 25 dan jalankan dari root proyek

```powershell
./scripts/prepare-windows-runtime.ps1
```

Script menyiapkan JAR dan runtime `jlink` di `src/backend/target/desktop-resources/`. Untuk membuat ulang, jalankan `clean verify` Maven terlebih dahulu.

## Membuat installer Windows

Siapkan JDK 25, Maven, Node.js, dan dependency frontend. Pastikan `JAVA_HOME` mengarah ke JDK 25 dan `mvn` tersedia di PATH. Dari root proyek jalankan

```powershell
Set-Location src/frontend
npm install
npm run dist:win
```

Installer tersedia di `src/frontend/dist/StickyDesk-Setup.exe`. Proses ini menjalankan tes backend, membuat runtime Java, lalu mengemas aplikasi untuk Windows x64. Folder build sementara disimpan di `target/windows-build-*`. Installer belum ditandatangani dan masih memakai ikon bawaan Electron.

## Tray dan jalan otomatis

- Menutup jendela tidak mematikan aplikasi. StickyDesk tetap ada di system tray; keluar lewat klik kanan ikon tray lalu **Keluar**.
- Catatan yang di-pin (Always on Top) muncul lagi saat aplikasi dibuka, pada posisi terakhirnya.
- Aplikasi terpasang di Windows otomatis berjalan saat login, tanpa jendela utama. Matikan lewat menu tray **Jalankan saat laptop menyala**. Saat `npm start` fitur ini tidak aktif.
