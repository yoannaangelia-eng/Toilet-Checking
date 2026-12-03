'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'
import LiveCameraInput from '../../components/LiveCameraInput'

interface NotificationLog {
  id: number
  toilet_location: string
  approval_status: string
  supervisor_note: string
  before_photo_url: string
  after_photo_url: string
  is_read: boolean
  created_at: string
}

export default function StaffNotificationsPage() {
  const router = useRouter()
  const [staffSession, setStaffSession] = useState<{
    id: string
    name: string
    shiftKey: string
  } | null>(null)
  const [logs, setLogs] = useState<NotificationLog[]>([])
  const [loading, setLoading] = useState(true)

  // Mode Select (sesuai tombol "Select" di pojok kanan atas mockup)
  const [isSelectMode, setIsSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  // State untuk membuka form kamera pengajuan ACC ulang per kartu
  const [openResubmitId, setOpenResubmitId] = useState<number | null>(null)
  const [recleanFiles, setRecleanFiles] = useState<Record<number, File | null>>({})
  const [submittingId, setSubmittingId] = useState<number | null>(null)

  useEffect(() => {
    const saved = sessionStorage.getItem('staff_session')
    if (!saved) {
      router.push('/login')
    } else {
      const parsed = JSON.parse(saved)
      setStaffSession(parsed)
      fetchNotifications(parsed.name)
    }
  }, [router])

  async function fetchNotifications(staffName: string) {
    setLoading(true)
    const { data } = await supabase
      .from('toilet_logs')
      .select(
        'id, toilet_location, approval_status, supervisor_note, before_photo_url, after_photo_url, is_read, created_at'
      )
      .eq('staff_name', staffName)
      .order('created_at', { ascending: false })

    if (data) setLogs(data)
    setSelectedIds([])
    setLoading(false)
  }

  function toggleSelectMode() {
    setIsSelectMode((prev) => {
      if (prev) setSelectedIds([])
      return !prev
    })
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function toggleSelectAll() {
    if (selectedIds.length === logs.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(logs.map((log) => log.id))
    }
  }

  async function handleMarkAsRead() {
    if (selectedIds.length === 0 || !staffSession) return
    const { error } = await supabase
      .from('toilet_logs')
      .update({ is_read: true })
      .in('id', selectedIds)

    if (error) {
      alert('Gagal menandai sudah dibaca: ' + error.message)
    } else {
      setIsSelectMode(false)
      fetchNotifications(staffSession.name)
    }
  }

  async function handleDeleteSelected() {
    if (selectedIds.length === 0 || !staffSession) return
    if (!confirm(`Yakin ingin menghapus ${selectedIds.length} notifikasi terpilih?`)) return

    const { error } = await supabase
      .from('toilet_logs')
      .delete()
      .in('id', selectedIds)

    if (error) {
      alert('Gagal menghapus notifikasi: ' + error.message)
    } else {
      setIsSelectMode(false)
      fetchNotifications(staffSession.name)
    }
  }

  // Upload foto live & ajukan ACC ulang
  async function handleResubmitAcc(logId: number) {
    if (!staffSession) return
    const newAfterFile = recleanFiles[logId]
    if (!newAfterFile) {
      return alert('Wajib menjepret foto kamera langsung AFTER terbaru!')
    }

    setSubmittingId(logId)
    try {
      const fileExt = newAfterFile.name.split('.').pop() || 'jpg'
      const fileName = `after-reclean-${Date.now()}.${fileExt}`
      const { error: uploadError } = await supabase.storage
        .from('toilet-photos')
        .upload(fileName, newAfterFile)

      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage
        .from('toilet-photos')
        .getPublicUrl(fileName)

      const { error: updateError } = await supabase
        .from('toilet_logs')
        .update({
          after_photo_url: urlData.publicUrl,
          approval_status: 'Pengajuan ACC Ulang',
          is_read: true,
        })
        .eq('id', logId)

      if (updateError) throw updateError

      alert('Foto pembersihan ulang berhasil dikirim! Menunggu ACC ulang dari Supervisor.')
      setRecleanFiles((prev) => ({ ...prev, [logId]: null }))
      setOpenResubmitId(null)
      fetchNotifications(staffSession.name)
    } catch (err: any) {
      alert('Gagal mengajukan ACC ulang: ' + err.message)
    } finally {
      setSubmittingId(null)
    }
  }

  if (!staffSession) return null

  const unreadCount = logs.filter(
    (l) =>
      l.approval_status !== 'Menunggu ACC' &&
      l.approval_status !== 'Pengajuan ACC Ulang' &&
      !l.is_read
  ).length

  return (
    <div className="min-h-screen bg-[#576C32] py-6 px-4 flex flex-col items-center">
      <div className="w-full max-w-md">
        {/* HEADER ATAS (Sesuai Mockup: Tombol <, All Inboxes, Select, Refresh) */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#FDFCD7]/60">
          <div className="flex items-center gap-3">
            <Link
              href="/tugas"
              className="w-11 h-11 rounded-full bg-[#E8F39C] hover:bg-[#dfec86] text-[#365023] flex items-center justify-center text-xl font-extrabold shadow-xs transition shrink-0"
              title="Kembali ke Halaman Tugas"
            >
              &lt;
            </Link>
            <div>
              <h1 className="text-[#E8F39C] text-2xl font-normal leading-tight tracking-tight">
                All Inboxes
              </h1>
              <p className="text-[#FDFCD7] text-xs font-semibold">
                {unreadCount} Unread
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectMode}
              className={`px-5 py-2.5 rounded-full text-sm font-semibold transition cursor-pointer ${
                isSelectMode
                  ? 'bg-[#2D4722] text-[#E8F39C] ring-2 ring-[#E8F39C]'
                  : 'bg-[#E8F39C] hover:bg-[#dfec86] text-[#365023]'
              }`}
            >
              {isSelectMode ? 'Cancel' : 'Select'}
            </button>

            <button
              type="button"
              onClick={() => fetchNotifications(staffSession.name)}
              className="w-10 h-10 rounded-full bg-[#E8F39C] hover:bg-[#dfec86] text-[#1A1A1A] flex items-center justify-center text-base font-bold transition cursor-pointer shrink-0"
              title="Refresh Kotak Masuk"
            >
              ↻
            </button>
          </div>
        </div>

        {/* BARIS AKSI SELECT ALL, READ, DAN HAPUS (Muncul saat tombol Select diklik) */}
        {isSelectMode && logs.length > 0 && (
          <div className="flex items-center justify-between gap-2 py-3.5 px-1">
            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#FDFCD7] cursor-pointer">
              <input
                type="checkbox"
                checked={logs.length > 0 && selectedIds.length === logs.length}
                onChange={toggleSelectAll}
                className="w-4 h-4 accent-[#E8F39C] rounded cursor-pointer"
              />
              <span>Select all ({selectedIds.length})</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleMarkAsRead}
                className="bg-[#E8F39C] hover:bg-[#dfec86] disabled:opacity-40 text-[#365023] text-xs font-bold px-5 py-1.5 rounded-full transition cursor-pointer disabled:cursor-not-allowed"
              >
                Read
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleDeleteSelected}
                className="w-8 h-8 rounded-full bg-[#E8F39C] hover:bg-[#dfec86] disabled:opacity-40 text-[#1A1A1A] flex items-center justify-center text-xs transition cursor-pointer disabled:cursor-not-allowed"
                title="Hapus Terpilih"
              >
                🗑
              </button>
            </div>
          </div>
        )}

        {/* DAFTAR KARTU NOTIFIKASI */}
        <div className="mt-4 space-y-5">
          {loading ? (
            <p className="text-center py-10 text-xs font-semibold text-[#FDFCD7]">
              Memuat kotak masuk...
            </p>
          ) : logs.length === 0 ? (
            <div className="bg-[#E8F39C] rounded-[22px] p-8 text-center text-[#365023] text-sm font-bold">
              Belum ada notifikasi masuk.
            </div>
          ) : (
            logs.map((item) => {
              const isAcc = item.approval_status?.startsWith('ACC -')
              const isRejected = item.approval_status?.startsWith('Tidak di-ACC')
              const isResubmitted = item.approval_status === 'Pengajuan ACC Ulang'
              const formattedDate = new Date(item.created_at)
                .toLocaleString('id-ID', {
                  day: 'numeric',
                  month: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })
                .replace(/:/g, '.')

              return (
                <div key={item.id} className="flex items-start gap-2.5">
                  {/* Checkbox muncul di samping kartu saat mode Select aktif */}
                  {isSelectMode && (
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      className="w-4 h-4 mt-5 accent-[#E8F39C] rounded cursor-pointer shrink-0"
                    />
                  )}

                  {/* KARTU NOTIFIKASI LIME PASTEL (#E8F39C) */}
                  <div className="flex-1 bg-[#E8F39C] rounded-[22px] p-4 shadow-md">
                    {/* Baris Status Pill + Tombol Ajukan ACC Ulang + Tanggal */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isAcc ? (
                          <span className="bg-[#576C32] text-[#FDFCD7] text-[11px] font-bold px-3.5 py-1 rounded-full">
                            DI ACC
                          </span>
                        ) : isRejected ? (
                          <>
                            <span className="bg-[#E51A1A] text-white text-[11px] font-bold px-3.5 py-1 rounded-full">
                              Tidak di acc
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenResubmitId(
                                  openResubmitId === item.id ? null : item.id
                                )
                              }
                              className="bg-[#2D4722] hover:bg-[#1f3317] text-[#FDFCD7] text-[11px] font-bold px-3.5 py-1 rounded-full transition cursor-pointer"
                            >
                              Ajukan acc ulang
                            </button>
                          </>
                        ) : isResubmitted ? (
                          <span className="bg-[#2D4722] text-[#E8F39C] text-[11px] font-bold px-3.5 py-1 rounded-full">
                            Pengajuan ACC Ulang
                          </span>
                        ) : (
                          <span className="bg-[#8F9E78] text-[#1F2912] text-[11px] font-bold px-3.5 py-1 rounded-full">
                            Menunggu ACC
                          </span>
                        )}
                      </div>

                      <span className="text-[10px] font-semibold text-[#7A8741]">
                        {formattedDate}
                      </span>
                    </div>

                    {/* Lokasi Toilet & Catatan Miring */}
                    <h2 className="text-xs font-extrabold text-[#1F2912]">
                      {item.toilet_location.split(' (')[0]}
                    </h2>
                    <p
                      className={`text-xs italic mt-0.5 ${
                        item.supervisor_note
                          ? 'text-[#B91C1C] font-semibold'
                          : 'text-[#7A8741]'
                      }`}
                    >
                      {item.supervisor_note
                        ? `"${item.supervisor_note}"`
                        : 'Tidak ada catatan'}
                    </p>

                    {/* Garis Pemisah */}
                    <hr className="border-t border-[#9DA844] my-2.5" />

                    {/* Thumbnail Foto Before & After */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-[11px] font-semibold text-[#2A3818] mb-1 pl-1">
                          Before
                        </p>
                        <div className="bg-[#A3B008] rounded-2xl overflow-hidden h-24">
                          <img
                            src={item.before_photo_url}
                            alt="Before"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-[#2A3818] mb-1 pl-1">
                          After
                        </p>
                        <div className="bg-[#A3B008] rounded-2xl overflow-hidden h-24">
                          <img
                            src={item.after_photo_url}
                            alt="After"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </div>

                    {/* FORM KAMERA LIVE UNTUK AJUKAN ACC ULANG (Muncul saat tombol "Ajukan acc ulang" diklik) */}
                    {isRejected && openResubmitId === item.id && (
                      <div className="mt-3.5 pt-3 border-t border-[#9DA844] space-y-2.5">
                        <LiveCameraInput
                          label="Foto AFTER Terbaru (Setelah Dibersihkan Ulang)"
                          accentColor="emerald"
                          onCapture={(file) =>
                            setRecleanFiles((prev) => ({
                              ...prev,
                              [item.id]: file,
                            }))
                          }
                        />
                        <button
                          type="button"
                          disabled={submittingId === item.id}
                          onClick={() => handleResubmitAcc(item.id)}
                          className="w-full bg-[#2D4722] hover:bg-[#1f3317] text-[#FDFCD7] text-xs font-extrabold py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                        >
                          {submittingId === item.id
                            ? 'Mengirim Pengajuan Ulang...'
                            : 'Kirim Foto & Ajukan ACC Ulang'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}