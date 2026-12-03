'use client'
import { useEffect, useState, FormEvent } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'

interface ToiletLog {
  id: number
  toilet_location: string
  staff_name: string
  checklist_items: string[]
  before_photo_url: string
  after_photo_url: string
  approval_status: string
  supervisor_note: string
  created_at: string
}

interface StaffAccount {
  id: number
  staff_code: string
  name: string
  pin: string
}

const SUPERVISOR_PIN = '123456'

export default function SupervisorDashboard() {
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState('')

  const [activeTab, setActiveTab] = useState<'laporan' | 'karyawan'>('laporan')

  // State Data Laporan & Notes Ketik Manual
  const [logs, setLogs] = useState<ToiletLog[]>([])
  const [loadingLogs, setLoadingLogs] = useState(true)
  const [notes, setNotes] = useState<Record<number, string>>({})

  // State Kelola Akun Karyawan
  const [staffList, setStaffList] = useState<StaffAccount[]>([])
  const [newCode, setNewCode] = useState('')
  const [newName, setNewName] = useState('')
  const [newPin, setNewPin] = useState('')
  const [savingStaff, setSavingStaff] = useState(false)

  useEffect(() => {
    const savedAuth = sessionStorage.getItem('supervisor_auth')
    if (savedAuth === 'true') {
      setIsAuthorized(true)
      fetchLogs()
      fetchStaff()
    }
  }, [])

  function handleLogin(e: FormEvent) {
    e.preventDefault()
    if (pinInput.trim() === SUPERVISOR_PIN) {
      sessionStorage.setItem('supervisor_auth', 'true')
      setIsAuthorized(true)
      setPinError('')
      fetchLogs()
      fetchStaff()
    } else {
      setPinError('PIN salah! Akses khusus Supervisor.')
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('supervisor_auth')
    setIsAuthorized(false)
    setPinInput('')
  }

  async function fetchLogs() {
    setLoadingLogs(true)
    const { data } = await supabase
      .from('toilet_logs')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setLogs(data)
    setLoadingLogs(false)
  }

  async function fetchStaff() {
    const { data } = await supabase
      .from('staff_accounts')
      .select('*')
      .order('id', { ascending: true })
    if (data) setStaffList(data)
  }

  async function handleApproval(
    logId: number,
    status: 'ACC - Sudah Bersih' | 'Tidak di-ACC - Bersihkan Ulang'
  ) {
    const currentLog = logs.find((l) => l.id === logId)
    const noteText =
      notes[logId] !== undefined ? notes[logId] : currentLog?.supervisor_note || ''

    const { error } = await supabase
      .from('toilet_logs')
      .update({
        approval_status: status,
        supervisor_note: noteText,
        is_read: false,
      })
      .eq('id', logId)

    if (error) {
      alert('Gagal menyimpan evaluasi: ' + error.message)
    } else {
      alert(`Status berhasil diperbarui menjadi: ${status}`)
      fetchLogs()
    }
  }

  async function handleAddStaff(e: FormEvent) {
    e.preventDefault()
    if (!newCode || !newName || !newPin) return
    setSavingStaff(true)

    const { error } = await supabase.from('staff_accounts').insert([
      {
        staff_code: newCode.toUpperCase(),
        name: newName,
        pin: newPin,
      },
    ])

    setSavingStaff(false)
    if (error) {
      alert('Gagal menambah akun karyawan: ' + error.message)
    } else {
      alert(`Akun ${newName} (${newCode.toUpperCase()}) berhasil dibuat!`)
      setNewCode('')
      setNewName('')
      setNewPin('')
      fetchStaff()
    }
  }

  async function handleDeleteStaff(id: number, name: string) {
    if (!confirm(`Hapus akun karyawan ${name}?`)) return
    const { error } = await supabase.from('staff_accounts').delete().eq('id', id)
    if (!error) fetchStaff()
  }

  // ==========================================
  // 1. LAYAR LOGIN SUPERVISOR (TEMA OLIVE & CREAM)
  // ==========================================
  if (!isAuthorized) {
    return (
      <div className="login-bg">
        <div className="login-card">
          <div className="flex justify-center mb-2">
            <span className="bg-[#8F9E78] text-[#1F2912] text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">
              Restricted Area
            </span>
          </div>

          <h1 className="login-title">
            Login
            <br />
            Supervisor
          </h1>
          <p className="login-subtitle">
            Masukkan PIN khusus atasan untuk membuka dashboard audit
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="login-label">PIN Supervisor</label>
              <input
                type="password"
                placeholder="Default: 123456"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                required
                className="login-input text-center text-lg tracking-widest"
              />
              {pinError && (
                <p className="text-xs text-[#E51A1A] mt-2 text-center font-bold">
                  {pinError}
                </p>
              )}
            </div>

            <div className="pt-2 flex justify-center">
              <button type="submit" className="login-btn w-full">
                BUKA DASHBOARD
              </button>
            </div>
          </form>

          <hr className="login-divider" />

          <div className="text-center">
            <Link
              href="/"
              className="text-xs font-extrabold text-[#365023] hover:underline transition"
            >
              ← Kembali ke Pilihan Peran
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ==========================================
  // 2. DASHBOARD UTAMA SUPERVISOR (TEMA OLIVE & CREAM)
  // ==========================================
  return (
    <div className="min-h-screen bg-[#576C32] py-6 px-4 text-[#1F2912]">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* HEADER ATAS */}
        <div className="bg-[#FDFCD7] rounded-[26px] p-5 md:p-6 shadow-lg flex flex-wrap justify-between items-center gap-4">
          <div>
            <span className="bg-[#8F9E78] text-[#1F2912] text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">
              Supervisor Audit Mode
            </span>
            <h1 className="text-2xl font-extrabold text-[#365023] mt-2 tracking-tight">
              Dashboard Audit Kebersihan
            </h1>
            <p className="text-xs font-bold text-[#576C32]">
              Monitoring Real-Time &amp; Verifikasi Visual Cloud Storage
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                fetchLogs()
                fetchStaff()
              }}
              className="bg-[#E8F39C] hover:bg-[#dfec86] text-[#283E17] text-xs font-extrabold px-4 py-3 rounded-2xl shadow-xs transition cursor-pointer"
            >
              ↻ Refresh Data
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="bg-[#E51A1A] hover:bg-[#c81414] text-white text-xs font-extrabold px-4 py-3 rounded-2xl shadow-xs transition cursor-pointer"
            >
              🔒 Kunci / Keluar
            </button>
          </div>
        </div>

        {/* NAVIGASI TAB */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('laporan')}
            className={`px-5 py-3 rounded-[18px] text-xs md:text-sm font-extrabold transition cursor-pointer shadow-sm ${
              activeTab === 'laporan'
                ? 'bg-[#E8F39C] text-[#283E17] ring-2 ring-[#FDFCD7]'
                : 'bg-[#3F5121] text-[#E8F39C] hover:bg-[#35451B]'
            }`}
          >
            📋 Laporan Kebersihan ({logs.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('karyawan')}
            className={`px-5 py-3 rounded-[18px] text-xs md:text-sm font-extrabold transition cursor-pointer shadow-sm ${
              activeTab === 'karyawan'
                ? 'bg-[#E8F39C] text-[#283E17] ring-2 ring-[#FDFCD7]'
                : 'bg-[#3F5121] text-[#E8F39C] hover:bg-[#35451B]'
            }`}
          >
            👷 Kelola Akun Karyawan ({staffList.length})
          </button>
        </div>

        {/* ========================================== */}
        {/* TAB 1: LAPORAN KEBERSIHAN + ACC & NOTES    */}
        {/* ========================================== */}
        {activeTab === 'laporan' &&
          (loadingLogs ? (
            <div className="bg-[#FDFCD7] rounded-[24px] p-10 text-center text-sm font-bold text-[#365023]">
              Memuat data laporan dari server cloud...
            </div>
          ) : logs.length === 0 ? (
            <div className="bg-[#FDFCD7] rounded-[24px] p-10 text-center text-sm font-bold text-[#365023]">
              Belum ada laporan kebersihan yang masuk.
            </div>
          ) : (
            <div className="grid gap-6">
              {logs.map((log) => {
                const isAcc = log.approval_status?.startsWith('ACC -')
                const isRejected = log.approval_status?.startsWith('Tidak di-ACC')
                const isResubmitted =
                  log.approval_status === 'Pengajuan ACC Ulang'

                return (
                  <div
                    key={log.id}
                    className="bg-[#FDFCD7] rounded-[26px] p-5 md:p-6 shadow-lg space-y-4"
                  >
                    {/* Header Kartu Laporan */}
                    <div className="flex flex-wrap justify-between items-start gap-2 border-b border-[#9DA844]/60 pb-3.5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#D3D9B5] text-[#2A3818] text-xs font-extrabold px-3 py-1 rounded-full">
                            {log.toilet_location}
                          </span>
                          <span
                            className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                              isAcc
                                ? 'bg-[#576C32] text-[#FDFCD7]'
                                : isRejected
                                ? 'bg-[#E51A1A] text-white'
                                : isResubmitted
                                ? 'bg-[#2D4722] text-[#E8F39C]'
                                : 'bg-[#C7CD58] text-[#2A3818]'
                            }`}
                          >
                            {isResubmitted
                              ? '🔄 Pengajuan ACC Ulang'
                              : log.approval_status || 'Menunggu ACC'}
                          </span>
                        </div>
                        <h2 className="text-lg font-extrabold mt-2 text-[#283E17]">
                          Petugas: {log.staff_name}
                        </h2>
                      </div>

                      <div className="text-right">
                        <p className="text-[11px] font-bold text-[#6E7D3B]">
                          Stempel Waktu Server Cloud:
                        </p>
                        <p className="text-xs font-extrabold text-[#365023] bg-[#E8F39C] px-3 py-1 rounded-full mt-1 inline-block">
                          {new Date(log.created_at).toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>

                    {/* Foto Before, After & Hasil Checklist */}
                    <div className="grid md:grid-cols-3 gap-4 items-start">
                      <div className="bg-[#E8F39C] p-3 rounded-2xl">
                        <p className="text-xs font-extrabold text-[#365023] mb-1.5 pl-1">
                          KONDISI BEFORE
                        </p>
                        <img
                          src={log.before_photo_url}
                          alt="Before"
                          className="w-full h-48 object-cover rounded-xl bg-[#A3B008]"
                        />
                      </div>

                      <div className="bg-[#E8F39C] p-3 rounded-2xl">
                        <p className="text-xs font-extrabold text-[#365023] mb-1.5 pl-1">
                          KONDISI AFTER
                        </p>
                        <img
                          src={log.after_photo_url}
                          alt="After"
                          className="w-full h-48 object-cover rounded-xl bg-[#A3B008]"
                        />
                      </div>

                      <div className="bg-[#C7CD58] p-4 rounded-2xl h-full">
                        <p className="text-xs font-extrabold text-[#2A3818] mb-2.5 border-b border-[#FDFCD7]/80 pb-1.5">
                          Hasil Pengecekan SOP:
                        </p>
                        <ul className="text-xs space-y-2 text-[#2A3818]">
                          {log.checklist_items?.map((item, idx) => {
                            const isWarning =
                              item.includes('Kotor') ||
                              item.includes('Habis') ||
                              item.includes('Kurang') ||
                              item.includes('Penuh')
                            return (
                              <li
                                key={idx}
                                className="flex items-center justify-between gap-2"
                              >
                                <span className="font-bold">
                                  {item.split(':')[0]}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                                    isWarning
                                      ? 'bg-[#E51A1A] text-white'
                                      : 'bg-[#FFFDD0] text-[#283E17]'
                                  }`}
                                >
                                  {item.split(':')[1] || 'Baik'}
                                </span>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    </div>

                    {/* Panel Notes Ketik Manual & Tombol ACC */}
                    <div className="bg-[#DCE48C] p-4 rounded-2xl">
                      <label className="block text-xs font-extrabold text-[#283E17] mb-2">
                        Notes Evaluasi Supervisor (Ketik manual bagian yang masih
                        ada noda / belum bersih):
                      </label>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          type="text"
                          placeholder="Ketik catatan manual di sini..."
                          value={
                            notes[log.id] !== undefined
                              ? notes[log.id]
                              : log.supervisor_note || ''
                          }
                          onChange={(e) =>
                            setNotes({ ...notes, [log.id]: e.target.value })
                          }
                          className="flex-1 min-w-[230px] bg-[#FDFCD7] text-[#2A3818] placeholder-[#7A8741] rounded-xl px-3.5 py-2.5 text-xs font-bold outline-none focus:ring-2 focus:ring-[#576C32]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleApproval(log.id, 'ACC - Sudah Bersih')
                          }
                          className="bg-[#576C32] hover:bg-[#465827] text-[#FDFCD7] text-xs font-extrabold px-4 py-2.5 rounded-xl transition cursor-pointer shadow-xs"
                        >
                          ✅ ACC (Sudah Bersih)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleApproval(
                              log.id,
                              'Tidak di-ACC - Bersihkan Ulang'
                            )
                          }
                          className="bg-[#E51A1A] hover:bg-[#c81414] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition cursor-pointer shadow-xs"
                        >
                          ❌ Tidak di-ACC
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}

        {/* ========================================== */}
        {/* TAB 2: KELOLA AKUN KARYAWAN                */}
        {/* ========================================== */}
        {activeTab === 'karyawan' && (
          <div className="grid md:grid-cols-3 gap-6">
            {/* Form Tambah Akun */}
            <div className="bg-[#FDFCD7] p-5 rounded-[26px] shadow-lg h-fit">
              <h2 className="text-base font-extrabold text-[#365023] mb-1">
                Tambah Akun Karyawan
              </h2>
              <p className="text-xs font-semibold text-[#576C32] mb-4">
                Buat kode ID, nama petugas, dan PIN custom.
              </p>

              <form onSubmit={handleAddStaff} className="space-y-3.5">
                <div>
                  <label className="login-label">Kode ID Karyawan</label>
                  <input
                    type="text"
                    placeholder="Contoh: EMP-04"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    required
                    className="login-input uppercase"
                  />
                </div>
                <div>
                  <label className="login-label">Nama Petugas</label>
                  <input
                    type="text"
                    placeholder="Contoh: Andi Wijaya"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                    className="login-input"
                  />
                </div>
                <div>
                  <label className="login-label">Custom PIN Login</label>
                  <input
                    type="text"
                    placeholder="Contoh: 4444"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    required
                    className="login-input tracking-widest"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingStaff}
                  className="w-full bg-[#E8F39C] hover:bg-[#dfec86] text-[#283E17] text-xs font-extrabold py-3.5 rounded-2xl transition cursor-pointer shadow-xs mt-1"
                >
                  {savingStaff ? 'MENYIMPAN...' : '+ SIMPAN AKUN KARYAWAN'}
                </button>
              </form>
            </div>

            {/* Tabel Daftar Akun Aktif */}
            <div className="md:col-span-2 bg-[#FDFCD7] p-5 rounded-[26px] shadow-lg">
              <h2 className="text-base font-extrabold text-[#365023] mb-4">
                Daftar Akun Karyawan Aktif
              </h2>
              <div className="overflow-x-auto rounded-2xl bg-[#E8F39C] p-2">
                <table className="w-full text-left border-collapse text-xs md:text-sm">
                  <thead>
                    <tr className="border-b border-[#9DA844] text-[#365023] font-extrabold">
                      <th className="p-3">Kode ID</th>
                      <th className="p-3">Nama Petugas</th>
                      <th className="p-3">PIN Login</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.map((staff) => (
                      <tr
                        key={staff.id}
                        className="border-b border-[#9DA844]/40 last:border-b-0 hover:bg-[#dfec86]/60 transition"
                      >
                        <td className="p-3 font-extrabold text-[#365023]">
                          {staff.staff_code}
                        </td>
                        <td className="p-3 font-bold text-[#1F2912]">
                          {staff.name}
                        </td>
                        <td className="p-3">
                          <span className="bg-[#FDFCD7] text-[#283E17] px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold">
                            {staff.pin}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteStaff(staff.id, staff.name)
                            }
                            className="bg-[#E51A1A] hover:bg-[#c81414] text-white text-[11px] font-extrabold px-3 py-1 rounded-full transition cursor-pointer"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}