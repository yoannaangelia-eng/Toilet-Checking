'use client'
import { useEffect, useState, FormEvent } from 'react'
import { supabase } from '../../lib/supabase'

interface ToiletLog {
  id: number
  toilet_location: string
  staff_name: string
  checklist_items: string[]
  before_photo_url: string
  after_photo_url: string
  created_at: string
}

// Ubah PIN Supervisor sesuai keinginanmu di sini:
const SUPERVISOR_PIN = '123456'

export default function SupervisorDashboard() {
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState('')

  const [logs, setLogs] = useState<ToiletLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Cek apakah supervisor sudah login di sesi browser ini
    const savedAuth = sessionStorage.getItem('supervisor_auth')
    if (savedAuth === 'true') {
      setIsAuthorized(true)
      fetchLogs()
    }
  }, [])

  function handleLogin(e: FormEvent) {
    e.preventDefault()
    if (pinInput === SUPERVISOR_PIN) {
      sessionStorage.setItem('supervisor_auth', 'true')
      setIsAuthorized(true)
      setPinError('')
      fetchLogs()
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
    setLoading(true)
    const { data } = await supabase
      .from('toilet_logs')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setLogs(data)
    setLoading(false)
  }

  // TAMPILAN JIKA BELUM LOGIN (MENGUNCI AKSES KARYAWAN)
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 text-slate-800">
        <div className="max-w-sm w-full bg-white rounded-xl shadow-md p-6 border">
          <div className="text-center mb-5">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2.5 py-1 rounded">
              Restricted Area
            </span>
            <h1 className="text-xl font-bold text-slate-900 mt-2">Login Supervisor</h1>
            <p className="text-xs text-slate-500 mt-1">
              Masukkan PIN khusus atasan untuk melihat laporan audit kebersihan.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="password"
                placeholder="Masukkan PIN (Default: 123456)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                required
                className="w-full border rounded-lg p-3 text-center text-lg tracking-widest font-bold"
              />
              {pinError && <p className="text-xs text-red-600 mt-1.5 text-center font-medium">{pinError}</p>}
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-lg transition"
            >
              Buka Dashboard Audit
            </button>
          </form>
        </div>
      </div>
    )
  }

  // TAMPILAN DASHBOARD SUPERVISOR SETELAH LOGIN BERHASIL
  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8 text-slate-800">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6 bg-white p-5 rounded-xl shadow-sm border">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
              Supervisor Mode
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Dashboard Audit Kebersihan Toilet</h1>
            <p className="text-sm text-slate-500">Monitoring Real-Time & Verifikasi Visual Cloud Storage</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={fetchLogs}
              className="bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-medium px-4 py-2 rounded-lg border border-blue-200"
            >
              ↻ Refresh Data
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
            >
              Kunci / Keluar
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-center py-10">Memuat data dari server cloud...</p>
        ) : logs.length === 0 ? (
          <p className="text-center py-10 bg-white rounded-xl border text-slate-500">
            Belum ada laporan kebersihan yang masuk.
          </p>
        ) : (
          <div className="grid gap-6">
            {logs.map((log) => (
              <div key={log.id} className="bg-white rounded-xl shadow-sm p-5 border">
                <div className="flex flex-wrap justify-between items-start gap-2 border-b pb-3 mb-4">
                  <div>
                    <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded">
                      {log.toilet_location}
                    </span>
                    <h2 className="text-lg font-bold mt-1.5 text-slate-800">
                      Petugas: {log.staff_name}
                    </h2>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Stempel Waktu Server Cloud:</p>
                    <p className="text-sm font-bold text-emerald-700">
                      {new Date(log.created_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4 items-start">
                  <div>
                    <p className="text-xs font-bold text-amber-700 mb-1">KONDISI BEFORE</p>
                    <img src={log.before_photo_url} alt="Before" className="w-full h-48 object-cover rounded-lg border" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-emerald-700 mb-1">KONDISI AFTER</p>
                    <img src={log.after_photo_url} alt="After" className="w-full h-48 object-cover rounded-lg border" />
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-lg border h-full">
                    <p className="text-xs font-bold text-slate-700 mb-2 border-b pb-1">
                      Hasil Pengecekan SOP:
                    </p>
                    <ul className="text-xs space-y-1.5 text-slate-700">
                      {log.checklist_items?.map((item, idx) => {
                        const isWarning = item.includes('Kotor') || item.includes('Habis') || item.includes('Kurang') || item.includes('Penuh')
                        return (
                          <li key={idx} className="flex items-center justify-between">
                            <span>{item.split(':')[0]}</span>
                            <span
                              className={`px-2 py-0.5 rounded font-semibold ${
                                isWarning
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {item.split(':')[1] || 'Selesai'}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}