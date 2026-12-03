'use client'
import { useState, useEffect, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import Link from 'next/link'

interface StaffAccount {
  id: number
  staff_code: string
  name: string
  pin: string
}

const SHIFT_OPTIONS = [
  { key: 'shift1', label: 'Shift 1 (09.00 - 13.00)' },
  { key: 'shift2', label: 'Shift 2 (14.00 - 17.00)' },
  { key: 'full', label: 'Full Shift (09.00 - 17.00)' },
]

export default function StaffLoginPage() {
  const router = useRouter()
  const [staffList, setStaffList] = useState<StaffAccount[]>([])
  const [selectedStaffId, setSelectedStaffId] = useState<number | ''>('')
  const [selectedShiftKey, setSelectedShiftKey] = useState('shift1')
  const [pinInput, setPinInput] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loadingStaff, setLoadingStaff] = useState(true)

  useEffect(() => {
    const saved = sessionStorage.getItem('staff_session')
    if (saved) {
      router.push('/tugas')
      return
    }
    fetchStaffAccounts()
  }, [router])

  async function fetchStaffAccounts() {
    setLoadingStaff(true)
    const { data } = await supabase
      .from('staff_accounts')
      .select('*')
      .order('id', { ascending: true })
    if (data && data.length > 0) {
      setStaffList(data)
      setSelectedStaffId(data[0].id)
    }
    setLoadingStaff(false)
  }

  const SHIFT_OPTIONS = [
  { key: 'shift1', label: 'Shift 1 (09.00 - 13.00)' },
  { key: 'shift2', label: 'Shift 2 (14.00 - 17.00)' },
  { key: 'full', label: 'Full Shift (09.00 - 17.00)' },
  { key: 'demo', label: 'Mode Demo / Testing (Akses Bebas Jam)' },
]

  function handleStaffLogin(e: FormEvent) {
    e.preventDefault()
    const staff = staffList.find((s) => s.id === Number(selectedStaffId))
    if (!staff) return

    if (pinInput === staff.pin) {
      const sessionData = {
        id: staff.staff_code,
        name: staff.name,
        shiftKey: selectedShiftKey,
      }
      sessionStorage.setItem('staff_session', JSON.stringify(sessionData))
      router.push('/tugas')
    } else {
      setLoginError('PIN Karyawan salah! Silakan cek kembali PIN Anda.')
    }
  }

  return (
    <div className="login-bg">
      <div className="login-card">
        <h1 className="login-title">
          CleanCheck
          <br />
          Enterprise
        </h1>
        <p className="login-subtitle">login sesuai jadwal shift</p>

        <form onSubmit={handleStaffLogin} className="space-y-4">
          <div>
            <label className="login-label">Pilih Nama</label>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(Number(e.target.value))}
              disabled={loadingStaff}
              className="login-input"
            >
              {loadingStaff ? (
                <option>Memuat...</option>
              ) : (
                staffList.map((staff) => (
                  <option key={staff.id} value={staff.id}>
                    {staff.staff_code} — {staff.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="login-label">Jadwal Shift Kerja</label>
            <select
              value={selectedShiftKey}
              onChange={(e) => setSelectedShiftKey(e.target.value)}
              className="login-input"
            >
              {SHIFT_OPTIONS.map((shift) => (
                <option key={shift.key} value={shift.key}>
                  {shift.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="login-label">PIN Karyawan</label>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              required
              className="login-input"
            />
            {loginError && (
              <p className="text-xs text-red-700 mt-1.5 font-bold text-center">{loginError}</p>
            )}
          </div>

          <div className="pt-3 flex justify-center">
            <button
              type="submit"
              disabled={loadingStaff || staffList.length === 0}
              className="login-btn"
            >
              LOGIN/MASUK
            </button>
          </div>
        </form>

        <hr className="login-divider" />
        <p className="login-footer-text">Sesi terkunci hingga jam shift selesai</p>
        <div className="text-center mt-2">
            <Link
              href="/"
              className="text-xs font-bold text-[#365023] hover:underline transition"
            >
              ← Ganti Peran (Kembali ke Depan)
            </Link>
          </div>
      </div>
    </div>
  )
}

