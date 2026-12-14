'use client'

import { FormEvent, useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface PendingBook {
  id: number
  titulo: string
  autor: string
}

interface PendingTeaching {
  id: number
  texto_original: string
  tema: string | null
  libro: { titulo: string; autor: string }
}

interface AiProvider {
  id: number
  proveedor: string
  tipo_uso: string
  modelo: string | null
  limite_tokens: number | null
  limite_peticiones_diarias: number | null
  consumo_tokens: number
  consumo_peticiones_diarias: number
  prioridad: number
  estado: string
  activo: boolean
  fecha_renovacion: string | null
  periodo_renovacion_dias: number | null
}

export default function AdminPage() {
  const router = useRouter()
  const [books, setBooks] = useState<PendingBook[]>([])
  const [teachings, setTeachings] = useState<PendingTeaching[]>([])
  const [providers, setProviders] = useState<AiProvider[]>([])
  const [drafts, setDrafts] = useState<Record<number, { text: string; theme: string }>>({})
  const [teachingEdits, setTeachingEdits] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const request = useCallback(async (path: string, init?: RequestInit) => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.replace('/auth/login')
      throw new Error('Inicia sesión para continuar.')
    }

    const response = await fetch(`${API_URL}/api${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
    const body = await response.json().catch(() => null)
    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        router.replace('/auth/login')
      }
      throw new Error(
        Array.isArray(body?.message) ? body.message.join(' ') : body?.message || 'La solicitud no se pudo completar.',
      )
    }
    return body
  }, [router])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [pendingBooks, pendingTeachings, providerStatus] = await Promise.all([
        request('/admin/books/pending'),
        request('/admin/teachings/pending'),
        request('/admin/providers/status'),
      ])
      setBooks(pendingBooks)
      setTeachings(pendingTeachings)
      setProviders(providerStatus.ai)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los datos.')
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    const user = localStorage.getItem('user')
    try {
      if (!user || JSON.parse(user).role !== 'administrador') {
        router.replace('/dashboard')
        return
      }
    } catch {
      router.replace('/auth/login')
      return
    }
    loadData()
  }, [loadData, router])

  const createManualTeaching = async (event: FormEvent, bookId: number) => {
    event.preventDefault()
    const draft = drafts[bookId]
    if (!draft?.text.trim()) return
    setSavingId(bookId)
    setError('')
    setNotice('')
    try {
      await request(`/admin/books/${bookId}/teachings`, {
        method: 'POST',
        body: JSON.stringify({ text: draft.text, theme: draft.theme || undefined }),
      })
      setDrafts((current) => ({ ...current, [bookId]: { text: '', theme: '' } }))
      setNotice('Enseñanza creada como borrador pendiente de aprobación.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'No se pudo guardar la enseñanza.')
    } finally {
      setSavingId(null)
    }
  }

  const reviewTeaching = async (teachingId: number, decision: 'approve' | 'reject') => {
    setSavingId(teachingId)
    setError('')
    setNotice('')
    try {
      await request(`/admin/teachings/${teachingId}/${decision}`, { method: 'PUT' })
      setNotice(decision === 'approve' ? 'Enseñanza aprobada.' : 'Enseñanza rechazada.')
      await loadData()
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : 'No se pudo actualizar la enseñanza.')
    } finally {
      setSavingId(null)
    }
  }

  const saveTeachingEdit = async (teachingId: number) => {
    const newText = teachingEdits[teachingId]?.trim()
    if (!newText) return
    setSavingId(teachingId)
    setError('')
    setNotice('')
    try {
      await request(`/admin/teachings/${teachingId}/edit`, {
        method: 'PUT',
        body: JSON.stringify({ newText }),
      })
      setNotice('Enseñanza editada y aprobada.')
      await loadData()
    } catch (editError) {
      setError(editError instanceof Error ? editError.message : 'No se pudo guardar la edición.')
    } finally {
      setSavingId(null)
    }
  }

  const saveProvider = async (provider: AiProvider, formData: FormData) => {
    const tokenLimit = formData.get('limite_tokens')
    const requestLimit = formData.get('limite_peticiones_diarias')
    const payload = {
      modelo: String(formData.get('modelo') || '').trim() || null,
      limite_tokens: tokenLimit ? Number(tokenLimit) : null,
      limite_peticiones_diarias: requestLimit ? Number(requestLimit) : null,
      prioridad: Number(formData.get('prioridad')),
      periodo_renovacion_dias: formData.get('periodo_renovacion_dias')
        ? Number(formData.get('periodo_renovacion_dias'))
        : null,
      fecha_renovacion: formData.get('fecha_renovacion') || null,
      activo: formData.get('activo') === 'on',
      estado: formData.get('activo') === 'on' ? 'activo' : 'inactivo',
    }
    setSavingId(-provider.id)
    setError('')
    setNotice('')
    try {
      await request(`/admin/providers/ai/${provider.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      setNotice(`${provider.proveedor} (${provider.tipo_uso}) actualizado.`)
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'No se pudo actualizar el proveedor.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">BookMentor</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">Administración</h1>
          </div>
          <Link href="/dashboard" className="text-sm font-medium text-blue-700 hover:underline">
            Volver al dashboard
          </Link>
        </header>

        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-4 text-red-800">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-lg bg-green-50 p-4 text-green-800">{notice}</p>}
        {loading ? <p className="text-slate-600">Cargando panel...</p> : (
          <div className="space-y-10">
            <section>
              <h2 className="mb-4 text-xl font-bold text-slate-900">Libros pendientes de contenido</h2>
              {books.length === 0 && <p className="text-slate-600">No hay libros esperando una enseñanza.</p>}
              <div className="space-y-4">
                {books.map((book) => (
                  <form
                    key={book.id}
                    onSubmit={(event) => createManualTeaching(event, book.id)}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <h3 className="font-semibold text-slate-900">{book.titulo}</h3>
                    <p className="mb-4 text-sm text-slate-600">{book.autor}</p>
                    <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor={`theme-${book.id}`}>
                      Tema (opcional)
                    </label>
                    <input
                      id={`theme-${book.id}`}
                      value={drafts[book.id]?.theme ?? ''}
                      onChange={(event) => setDrafts((current) => ({
                        ...current,
                        [book.id]: { text: current[book.id]?.text ?? '', theme: event.target.value },
                      }))}
                      className="mb-3 w-full rounded-md border border-slate-300 p-2"
                      maxLength={100}
                    />
                    <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor={`text-${book.id}`}>
                      Enseñanza original
                    </label>
                    <textarea
                      id={`text-${book.id}`}
                      required
                      minLength={1}
                      maxLength={10000}
                      rows={5}
                      value={drafts[book.id]?.text ?? ''}
                      onChange={(event) => setDrafts((current) => ({
                        ...current,
                        [book.id]: { text: event.target.value, theme: current[book.id]?.theme ?? '' },
                      }))}
                      className="w-full rounded-md border border-slate-300 p-3"
                    />
                    <button
                      type="submit"
                      disabled={savingId === book.id}
                      className="mt-3 rounded-md bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
                    >
                      {savingId === book.id ? 'Guardando...' : 'Guardar como borrador'}
                    </button>
                  </form>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-4 text-xl font-bold text-slate-900">Enseñanzas pendientes de revisión</h2>
              {teachings.length === 0 && <p className="text-slate-600">No hay enseñanzas pendientes.</p>}
              <div className="space-y-4">
                {teachings.map((teaching) => (
                  <article key={teaching.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="font-semibold text-slate-900">{teaching.libro.titulo} · {teaching.libro.autor}</h3>
                    {teaching.tema && <p className="mt-1 text-sm text-slate-600">{teaching.tema}</p>}
                    <textarea
                      aria-label={`Editar enseñanza de ${teaching.libro.titulo}`}
                      maxLength={10000}
                      rows={5}
                      value={teachingEdits[teaching.id] ?? teaching.texto_original}
                      onChange={(event) => setTeachingEdits((current) => ({
                        ...current,
                        [teaching.id]: event.target.value,
                      }))}
                      className="mt-3 w-full rounded-md border border-slate-300 p-3"
                    />
                    <div className="mt-4 flex gap-3">
                      <button
                        onClick={() => saveTeachingEdit(teaching.id)}
                        disabled={savingId === teaching.id}
                        className="rounded-md bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
                      >
                        Guardar y aprobar
                      </button>
                      <button
                        onClick={() => reviewTeaching(teaching.id, 'approve')}
                        disabled={savingId === teaching.id}
                        className="rounded-md bg-green-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
                      >
                        Aprobar
                      </button>
                      <button
                        onClick={() => reviewTeaching(teaching.id, 'reject')}
                        disabled={savingId === teaching.id}
                        className="rounded-md border border-red-300 px-4 py-2 font-semibold text-red-700 disabled:opacity-50"
                      >
                        Rechazar
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-2 text-xl font-bold text-slate-900">Catálogo de IA</h2>
              <p className="mb-4 text-sm text-slate-600">
                Solo habilita un proveedor tras verificar que su cuenta no permite facturación ni sobreconsumo.
                Los límites configurados son topes locales conservadores, no garantías del proveedor.
              </p>
              <div className="space-y-4">
                {providers.map((provider) => (
                  <form
                    key={provider.id}
                    onSubmit={(event) => {
                      event.preventDefault()
                      void saveProvider(provider, new FormData(event.currentTarget))
                    }}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-semibold text-slate-900">
                        {provider.proveedor} <span className="text-sm font-normal text-slate-600">· {provider.tipo_uso}</span>
                      </h3>
                      <span className="text-xs text-slate-600">
                        Uso actual: {provider.consumo_tokens} tokens · {provider.consumo_peticiones_diarias} solicitudes hoy
                      </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <label className="text-sm text-slate-700">
                        Modelo
                        <input name="modelo" defaultValue={provider.modelo ?? ''} className="mt-1 w-full rounded border p-2" />
                      </label>
                      <label className="text-sm text-slate-700">
                        Límite tokens por periodo
                        <input name="limite_tokens" type="number" min="1" defaultValue={provider.limite_tokens ?? ''} className="mt-1 w-full rounded border p-2" />
                      </label>
                      <label className="text-sm text-slate-700">
                        Solicitudes por día
                        <input name="limite_peticiones_diarias" type="number" min="1" defaultValue={provider.limite_peticiones_diarias ?? ''} className="mt-1 w-full rounded border p-2" />
                      </label>
                      <label className="text-sm text-slate-700">
                        Prioridad (menor primero)
                        <input name="prioridad" type="number" min="1" defaultValue={provider.prioridad} required className="mt-1 w-full rounded border p-2" />
                      </label>
                      <label className="text-sm text-slate-700">
                        Reinicio de tokens (hora local)
                        <input name="fecha_renovacion" type="datetime-local" defaultValue={provider.fecha_renovacion ? new Date(new Date(provider.fecha_renovacion).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} className="mt-1 w-full rounded border p-2" />
                      </label>
                      <label className="text-sm text-slate-700">
                        Periodo de renovación (días)
                        <input name="periodo_renovacion_dias" type="number" min="1" defaultValue={provider.periodo_renovacion_dias ?? ''} className="mt-1 w-full rounded border p-2" />
                      </label>
                    </div>
                    <label className="mt-4 flex items-center gap-2 text-sm text-slate-800">
                      <input name="activo" type="checkbox" defaultChecked={provider.activo} />
                      Habilitar (requiere ENABLE_CLOUD_AI=true y clave en el servidor)
                    </label>
                    <button
                      type="submit"
                      disabled={savingId === -provider.id}
                      className="mt-4 rounded-md bg-slate-800 px-4 py-2 font-semibold text-white disabled:opacity-50"
                    >
                      {savingId === -provider.id ? 'Guardando...' : 'Guardar proveedor'}
                    </button>
                  </form>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
