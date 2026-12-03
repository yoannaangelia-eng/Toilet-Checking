'use client'
import { useRef, useState } from 'react'

interface LiveCameraProps {
  label: string
  onCapture: (file: File | null) => void
  accentColor?: 'amber' | 'emerald' | 'red'
}

export default function LiveCameraInput({
  label,
  onCapture,
  accentColor = 'amber',
}: LiveCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameraError, setCameraError] = useState('')

  async function startCamera() {
    setCameraError('')
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }, // Prioritaskan kamera belakang HP
        audio: false,
      })
      setStream(mediaStream)
      setIsCameraOpen(true)

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream
        }
      }, 100)
    } catch (err) {
      setCameraError(
        'Izin kamera ditolak atau perangkat tidak memiliki kamera. Pastikan akses kamera diizinkan di browser.'
      )
    }
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
    }
    setIsCameraOpen(false)
  }

  function takePhoto() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Gambar frame dari kamera ke canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    // Tambahkan watermark waktu real-time di pojok kiri bawah foto (anti-manipulasi)
    const timestamp = new Date().toLocaleString('id-ID')
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)'
    ctx.fillRect(10, canvas.height - 38, 250, 28)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 14px sans-serif'
    ctx.fillText(`LIVE • ${timestamp}`, 18, canvas.height - 19)

    // Konversi hasil jepretan menjadi File JPG
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const file = new File([blob], `live-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        })
        setPreviewUrl(URL.createObjectURL(blob))
        onCapture(file)
        stopCamera()
      },
      'image/jpeg',
      0.85
    )
  }

  function resetPhoto() {
    setPreviewUrl(null)
    onCapture(null)
    startCamera()
  }

  const borderClass =
    accentColor === 'emerald'
      ? 'border-emerald-300 bg-emerald-50/60'
      : accentColor === 'red'
      ? 'border-red-300 bg-red-50/60'
      : 'border-amber-300 bg-amber-50/60'

  return (
    <div className={`border-2 border-dashed rounded-xl p-3 ${borderClass}`}>
      <p className="text-xs font-bold text-slate-700 mb-2">{label}</p>

      {/* Kondisi 1: Belum buka kamera & belum ada foto */}
      {!isCameraOpen && !previewUrl && (
        <button
          type="button"
          onClick={startCamera}
          className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition"
        >
          📷 Buka Kamera Langsung (Wajib Foto Real-Time)
        </button>
      )}

      {/* Kondisi 2: Kamera sedang menyala (Live Viewfinder) */}
      {isCameraOpen && (
        <div className="space-y-2">
          <div className="relative rounded-lg overflow-hidden bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full max-h-64 object-cover"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={takePhoto}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 rounded-lg"
            >
              📸 Jepret Foto Sekarang
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="px-3 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-lg"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Kondisi 3: Hasil foto sudah dijepret */}
      {previewUrl && !isCameraOpen && (
        <div className="space-y-2">
          <img
            src={previewUrl}
            alt="Hasil Jepretan Langsung"
            className="w-full max-h-56 object-cover rounded-lg border"
          />
          <div className="flex justify-between items-center">
            <span className="text-[11px] font-bold text-emerald-700">
              ✅ Foto live terverifikasi
            </span>
            <button
              type="button"
              onClick={resetPhoto}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              🔄 Foto Ulang
            </button>
          </div>
        </div>
      )}

      {cameraError && (
        <p className="text-xs text-red-600 mt-2 font-medium">{cameraError}</p>
      )}

      {/* Canvas tersembunyi untuk memproses foto + watermark */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}