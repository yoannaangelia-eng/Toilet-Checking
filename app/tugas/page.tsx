'use client'
import { useState, useEffect, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'
import LiveCameraInput from '../../components/LiveCameraInput'

const SHIFT_RULES: Record<string, { label: string; endHour: number }> = {
  shift1: { label: 'Shift 1 (09.00 - 13.00)', endHour: 13 },
  shift2: { label: 'Shift 2 (14.00 - 17.00)', endHour: 17 },
  full: { label: 'Full Shift (09.00 - 17.00)', endHour: 17 },
  demo: { label: 'Mode Demo / Testing (24 Jam)', endHour: 24 },
}

const INSPECTION_ITEMS = [
  { id: 'lantai', label: 'Lantai & Dinding' },
  { id: 'kloset', label: 'Kloset & Urinoir' },
  { id: 'wastafel', label: 'Wastafel & Cermin' },
  { id: 'sabun_tisu', label: 'Sabun & Tisu' },
  { id: 'aroma', label: 'Aroma Ruangan' },
  { id: 'sampah', label: 'Tempat Sampah' },
]

const RATING_CHOICES = [
  { code: 'B', fullLabel: 'Baik' },
  { code: 'C', fullLabel: 'Cukup' },
  { code: 'K', fullLabel: 'Kurang' },
]

export default function StaffWorkspacePage() {
  const router = useRouter()
  const [staffSession, setStaffSession] = useState<{
    id: string
    name: string
    shiftKey: string
  } | null>(null)
  const [notifCount, setNotifCount] = useState(0)

  const [currentTime, setCurrentTime] = useState<Date>(new Date())
  const [canLogout, setCanLogout] = useState(false)
  const [timeRemainingText, setTimeRemainingText] = useState('Menghitung...')

  const [branch, setBranch] = useState('Gedung Utama - Lt. 1')
  const [toiletNo, setToiletNo] = useState('Toilet 01 (Pria)')
  const [conditions, setConditions] = useState<Record<string, string>>({
    lantai: 'B',
    kloset: 'B',
    wastafel: 'B',
    sabun_tisu: 'B',
    aroma: 'B',
    sampah: 'B',
  })
  const [beforeFile, setBeforeFile] = useState<File | null>(null)
  const [afterFile, setAfterFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [cameraResetKey, setCameraResetKey] = useState(0)

  useEffect(() => {
    const saved = sessionStorage.getItem('staff_session')
    if (!saved) {
      router.push('/login')
    } else {
      const parsed = JSON.parse(saved)
      setStaffSession(parsed)
      checkNotifications(parsed.name)

      const handleFocus = () => checkNotifications(parsed.name)
      window.addEventListener('focus', handleFocus)
      return () => window.removeEventListener('focus', handleFocus)
    }
  }, [router])

  async function checkNotifications(staffName: string) {
    const { data, error } = await supabase
      .from('toilet_logs')
      .select('id')
      .eq('staff_name', staffName)
      .neq('approval_status', 'Menunggu ACC')
      .or('is_read.is.null,is_read.eq.false')

    if (!error && data) {
      setNotifCount(data.length)
    }
  }

  useEffect(() => {
    if (!staffSession) return

    const timer = setInterval(() => {
      const now = new Date()
      setCurrentTime(now)

      if (staffSession.shiftKey === 'demo') {
        setCanLogout(true)
        setTimeRemainingText('Mode Demo (Bebas Jam)')
        return
      }

      const rule = SHIFT_RULES[staffSession.shiftKey] || SHIFT_RULES.shift1
      const shiftEnd = new Date()
      shiftEnd.setHours(rule.endHour, 0, 0, 0)

      const diffMs = shiftEnd.getTime() - now.getTime()

      if (diffMs <= 0) {
        setCanLogout(true)
        setTimeRemainingText('Jam kerja selesai!')
        clearInterval(timer)
        alert(`Waktu ${rule.label} telah berakhir. Sistem melakukan Logout Otomatis.`)
        executeLogout()
      } else {
        setCanLogout(false)
        const hours = Math.floor(diffMs / (1000 * 60 * 60))
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
        const seconds = Math.floor((diffMs % (1000 * 60)) / 1000)
        setTimeRemainingText(`${hours}j ${minutes}m ${seconds}d lagi`)
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [staffSession])

  function executeLogout() {
    sessionStorage.removeItem('staff_session')
    router.push('/login')
  }

  function simulateShiftFinished() {
    alert('Simulasi Demo: Waktu shift telah selesai. Sistem melakukan Logout Otomatis sekarang!')
    executeLogout()
  }

  const handleStatusChange = (id: string, code: string) => {
    setConditions((prev) => ({ ...prev, [id]: code }))
  }

  async function uploadPhoto(file: File, prefix: string) {
    const fileExt = file.name.split('.').pop() || 'jpg'
    const fileName = `${prefix}-${Date.now()}.${fileExt}`
    const { error } = await supabase.storage
      .from('toilet-photos')
      .upload(fileName, file)

    if (error) throw error
    const { data } = supabase.storage.from('toilet-photos').getPublicUrl(fileName)
    return data.publicUrl
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!staffSession) return
    if (!beforeFile || !afterFile) {
      return alert('Wajib menjepret foto kamera langsung untuk BEFORE & AFTER!')
    }

    setLoading(true)

    try {
      const beforeUrl = await uploadPhoto(beforeFile, 'before')
      const afterUrl = await uploadPhoto(afterFile, 'after')

      const shiftLabel = (SHIFT_RULES[staffSession.shiftKey] || SHIFT_RULES.shift1).label
      const fullLocation = `${branch} | ${toiletNo} (${shiftLabel})`

      const codeToLabel: Record<string, string> = {
        B: 'Baik',
        C: 'Cukup',
        K: 'Kurang',
      }
      const formattedChecklist = INSPECTION_ITEMS.map(
        (item) => `${item.label}: ${codeToLabel[conditions[item.id]] || 'Baik'}`
      )

      const { error } = await supabase.from('toilet_logs').insert([
        {
          toilet_location: fullLocation,
          staff_name: staffSession.name,
          checklist_items: formattedChecklist,
          before_photo_url: beforeUrl,
          after_photo_url: afterUrl,
        },
      ])

      if (error) throw error
      alert('Laporan SOP Kebersihan berhasil dikirim ke Cloud!')
      setBeforeFile(null)
      setAfterFile(null)
      setCameraResetKey((prev) => prev + 1)
    } catch (err: any) {
      alert('Terjadi kesalahan: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!staffSession) return null

  const formattedClock = currentTime
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .replace(/:/g, '.')

  return (
    <div className="min-h-screen bg-[#576C32] py-6 px-4 flex flex-col items-center">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-stretch gap-3">
          <div className="flex-1 bg-[#E8F39C] rounded-[20px] py-4 px-5 flex items-center justify-center shadow-sm">
            <h1 className="text-[#365023] text-xl font-extrabold tracking-tight text-center">
              Inspeksi Kebersihan
            </h1>
          </div>

          <button
            type="button"
            disabled={!canLogout}
            onClick={executeLogout}
            title={canLogout ? 'Keluar dari sesi' : `Terkunci (${timeRemainingText})`}
            className={`rounded-[20px] px-5 py-4 font-extrabold text-xs tracking-wider uppercase shadow-sm transition flex flex-col items-center justify-center ${
              canLogout
                ? 'bg-[#E51A1A] hover:bg-[#c81414] text-white cursor-pointer active:scale-95'
                : 'bg-[#9E3B3B] text-white/70 cursor-not-allowed'
            }`}
          >
            <span>{canLogout ? 'LOGOUT' : '🔒 LOCK'}</span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#FDFCD7] rounded-[26px] p-5 shadow-lg space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="bg-[#8F9E78] text-[#1F2912] text-xs font-extrabold px-3.5 py-1.5 rounded-full truncate">
              {staffSession.id} &nbsp;{staffSession.name}
            </div>

            <Link
              href="/notifikasi"
              className="relative w-8 h-8 rounded-full bg-[#DCE48C] hover:bg-[#cdd872] flex items-center justify-center text-sm shadow-xs transition shrink-0"
              title="Lihat Notifikasi Supervisor"
            >
              🔔
              {notifCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#E51A1A] text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
                  {notifCount}
                </span>
              )}
            </Link>

            <div className="bg-[#E8F39C] text-[#7D8C38] text-xs font-extrabold px-3.5 py-1.5 rounded-full tracking-wider shrink-0">
              {formattedClock}
            </div>
          </div>

          <hr className="border-t-[1.5px] border-[#3A422E]" />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold text-[#495C29] mb-1 uppercase">
                AREA/CABANG
              </label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full bg-[#D3D9B5] text-[#2A3818] text-xs font-bold rounded-xl px-2.5 py-2.5 outline-none focus:ring-2 focus:ring-[#576C32]"
              >
                <option>Gedung Utama - Lt. 1</option>
                <option>Gedung Utama - Lt. 2</option>
                <option>Area Pelayanan - Lt. 1</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-[#495C29] mb-1 uppercase text-right">
                JENIS TOILET
              </label>
              <select
                value={toiletNo}
                onChange={(e) => setToiletNo(e.target.value)}
                className="w-full bg-[#D3D9B5] text-[#2A3818] text-xs font-bold rounded-xl px-2.5 py-2.5 outline-none focus:ring-2 focus:ring-[#576C32]"
              >
                <option>Toilet 01 (Pria)</option>
                <option>Toilet 02 (Wanita)</option>
                <option>Toilet 03 (VIP)</option>
              </select>
            </div>
          </div>

          <div className="bg-[#DCE48C] rounded-2xl p-3.5">
            <LiveCameraInput
              key={`before-${cameraResetKey}`}
              label="BEFORE (Sebelum Dibersihkan)"
              accentColor="amber"
              onCapture={(file) => setBeforeFile(file)}
            />
          </div>

          <div>
            <div className="flex items-end justify-between px-1 mb-1.5">
              <span className="text-xs font-extrabold text-[#7B9123]">
                Kebersihan &amp; Perlengkapan
              </span>
              <div className="flex gap-2.5 text-[10px] font-extrabold text-[#2A3818] pr-1">
                <span>Baik</span>
                <span>Cukup</span>
                <span>Kurang</span>
              </div>
            </div>

            <div className="bg-[#C7CD58] rounded-2xl p-3.5 space-y-2.5">
              {INSPECTION_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 border-b border-[#FDFCD7]/80 pb-2 last:border-b-0 last:pb-0"
                >
                  <span className="text-xs font-bold text-[#2A3818]">
                    {item.label}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    {RATING_CHOICES.map((choice) => {
                      const isSelected = conditions[item.id] === choice.code
                      return (
                        <button
                          type="button"
                          key={choice.code}
                          onClick={() => handleStatusChange(item.id, choice.code)}
                          title={choice.fullLabel}
                          className={`rating-circle ${
                            isSelected ? 'rating-circle-active' : ''
                          }`}
                        >
                          {choice.code}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#DCE48C] rounded-2xl p-3.5">
            <LiveCameraInput
              key={`after-${cameraResetKey}`}
              label="AFTER (Sesudah Dibersihkan)"
              accentColor="emerald"
              onCapture={(file) => setAfterFile(file)}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-[#495C29] px-1">
            <span>Status: {timeRemainingText}</span>
            <button
              type="button"
              onClick={simulateShiftFinished}
              className="underline hover:text-black"
            >
              [Demo Selesai Shift]
            </button>
          </div>
        </form>

        <button
          type="button"
          disabled={loading}
          onClick={(e) => {
            const form = e.currentTarget.previousElementSibling as HTMLFormElement | null
            form?.requestSubmit()
          }}
          className="w-full bg-[#E8F39C] hover:bg-[#dfec86] active:scale-[0.99] text-[#283E17] font-extrabold text-lg tracking-wide py-4 rounded-[20px] shadow-md transition cursor-pointer disabled:opacity-60"
        >
          {loading ? 'MENGIRIM LAPORAN...' : 'SIMPAN & KIRIM LAPORAN'}
        </button>
      </div>
    </div>
  )
}