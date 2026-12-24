# Hapus entri "jalankan saat menyala" ketika aplikasi di-uninstall,
# tetapi pertahankan saat installer hanya memperbarui versi.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "StickyDesk"
  ${endIf}
!macroend
