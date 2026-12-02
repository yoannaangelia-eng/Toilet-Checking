'use client'
import { useState, FormEvent } from 'react'
import { supabase } from '../lib/supabase'

const INSPECTION_ITEMS = [
  { id: 'lantai', label: 'Lantai & Dinding', options: ['Bersih', 'Cukup', 'Kotor'] },
  { id: 'kloset', label: 'Kloset & Urinoir', options: ['Bersih', 'Cukup', 'Kotor'] },
  { id: 'wastafel', label: 'Wastafel & Cermin', options: ['Bersih', 'Cukup', 'Kotor'] },
  { id: 'sabun_tisu', label: 'Sabun & Tisu', options: ['Ada', 'Habis'] },
  { id: 'aroma', label: 'Aroma Ruangan', options: ['Tidak Bau', 'Kurang Sedap'] },
  { id: 'sampah', label: 'Tempat Sampah', options: ['Kosong/Bersih', 'Penuh'] },
]

export default function CleaningForm() {
  const [branch, setBranch] = useState('Gedung Utama - Lt. 1')
  const [toiletNo, setToiletNo] = useState('Toilet 01 (Pria)')
  const [shift, setShift] = useState('Shift 1 (07.00 - 12.00)')
  const [staffName, setStaffName] = useState('')
  const [conditions, setConditions] = useState<Record<string, string>>({
    lantai: 'Bersih',
    kloset: 'Bersih',
    wastafel: 'Bersih',
    sabun_tisu: 'Ada',
    aroma: 'Tidak Bau',
    sampah: 'Kosong/Bersih',
  })
  const [beforeFile, setBeforeFile] = useState<File | null>(null)
  const [afterFile, setAfterFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)

  const handleStatusChange = (id: string, value: string) => {
    setConditions((prev) => ({ ...prev, [id]: value }))
  }

  async function uploadPhoto(file: File, prefix: string) {
    const fileExt = file.name.split('.').pop()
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
    if (!beforeFile || !afterFile) return alert('Wajib melampirkan foto Before & After!')
    setLoading(true)

    try {
      const beforeUrl = await uploadPhoto(beforeFile, 'before')
      const afterUrl = await uploadPhoto(afterFile, 'after')

      const fullLocation = `${branch} | ${toiletNo} (${shift})`
      const formattedChecklist = INSPECTION_ITEMS.map(
        (item) => `${item.label}: ${conditions[item.id]}`
      )

      const { error } = await supabase.from('toilet_logs').insert([
        {
          toilet_location: fullLocation,
          staff_name: staffName,
          checklist_items: formattedChecklist,
          before_photo_url: beforeUrl,
          after_photo_url: afterUrl,
        },
      ])

      if (error) throw error
      alert('Laporan SOP Kebersihan berhasil dikirim ke Cloud!')
      setStaffName('')
      setBeforeFile(null)
      setAfterFile(null)
      e.currentTarget.reset()
    } catch (err: any) {
      alert('Terjadi kesalahan: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8 text-slate-800">
      <div className="max-w-xl mx-auto bg-white rounded-xl shadow-md p-6 border">
        <div className="flex justify-between items-center mb-6 border-b pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
              Digital SOP System
            </span>
            <h1 className="text-xl font-bold text-slate-900 mt-1">CleanCheck Enterprise</h1>
            <p className="text-xs text-slate-500">Log Inspeksi & Kebersihan Toilet Berbasis Cloud</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Area / Cabang</label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full border rounded-lg p-2.5 text-sm bg-white"
              >
                <option>Gedung Utama - Lt. 1</option>
                <option>Gedung Utama - Lt. 2</option>
                <option>Area Pelayanan - Lt. 1</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Nomor / Jenis Toilet</label>
              <select
                value={toiletNo}
                onChange={(e) => setToiletNo(e.target.value)}
                className="w-full border rounded-lg p-2.5 text-sm bg-white"
              >
                <option>Toilet 01 (Pria)</option>
                <option>Toilet 02 (Wanita)</option>
                <option>Toilet 03 (Disabilitas/VIP)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Waktu / Shift Pengecekan</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="w-full border rounded-lg p-2.5 text-sm bg-white"
              >
                <option>Shift 1 (07.00 - 12.00)</option>
                <option>Shift 2 (12.00 - 17.00)</option>
                <option>Shift 3 (17.00 - 22.00)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Nama Petugas Pelaksana</label>
              <input
                type="text"
                placeholder="Contoh: Budi Santoso"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                required
                className="w-full border rounded-lg p-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-amber-800 mb-1">
              1. Bukti Foto BEFORE (Sebelum Dibersihkan)
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => setBeforeFile(e.target.files?.[0] || null)}
              required
              className="w-full text-sm border border-amber-300 rounded-lg p-2 bg-amber-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              2. Evaluasi Kondisi Kebersihan & Perlengkapan
            </label>
            <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-lg border">
              {INSPECTION_ITEMS.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b last:border-b-0 pb-2 last:pb-0">
                  <span className="text-sm font-medium text-slate-700">{item.label}</span>
                  <div className="flex gap-1.5">
                    {item.options.map((opt) => (
                      <button
                        type="button"
                        key={opt}
                        onClick={() => handleStatusChange(item.id, opt)}
                        className={`px-2.5 py-1 rounded text-xs font-semibold border transition ${
                          conditions[item.id] === opt
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-emerald-800 mb-1">
              3. Bukti Foto AFTER (Sesudah Dibersihkan)
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => setAfterFile(e.target.files?.[0] || null)}
              required
              className="w-full text-sm border border-emerald-300 rounded-lg p-2 bg-emerald-50"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition shadow-sm"
          >
            {loading ? 'Mengirim Data & Foto ke Cloud...' : 'Simpan & Kirim Laporan Digital'}
          </button>
        </form>
      </div>
    </div>
  )
}