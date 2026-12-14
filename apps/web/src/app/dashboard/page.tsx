'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface User {
  id: number
  email: string
  nombre: string
  role: string
}

interface Subscription {
  id: number
  libro: {
    id: number
    titulo: string
    autor: string
    portada_url?: string
  }
  estado: {
    nombre: string
  }
  porcentaje_avance: number
  fecha_proximo_envio: string | null
}

interface Delivery {
  id: number
  fecha_envio: string
  canal: string
  contenido: string
  idioma: { nombre: string }
  ensenanza: { libro: { titulo: string } }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    
    if (!token || !userData) {
      router.replace('/auth/login')
      return
    }

    try {
      setUser(JSON.parse(userData))
    } catch {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      router.replace('/auth/login')
      return
    }

    loadDashboard(token)
  }, [router])

  const loadDashboard = async (token: string) => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` }
      const [subscriptionsResponse, deliveriesResponse] = await Promise.all([
        fetch(`${API_URL}/api/subscriptions`, { headers }),
        fetch(`${API_URL}/api/deliveries/history`, { headers }),
      ])
      if (subscriptionsResponse.status === 401 || deliveriesResponse.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        router.replace('/auth/login')
        return
      }
      if (!subscriptionsResponse.ok || !deliveriesResponse.ok) {
        setError('No se pudieron cargar tus datos. Inténtalo de nuevo.')
        return
      }

      setSubscriptions(await subscriptionsResponse.json())
      setDeliveries(await deliveriesResponse.json())
    } catch {
      setError('No se pudo conectar con el servidor.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    router.replace('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Cargando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <Link href="/dashboard" className="text-2xl font-bold text-primary-600">
                  BookMentor
                </Link>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                <Link
                  href="/dashboard"
                  className="border-primary-500 text-gray-900 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                >
                  Dashboard
                </Link>
                {user?.role === 'administrador' && (
                  <Link
                    href="/admin"
                    className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                  >
                    Administración
                  </Link>
                )}
                <Link
                  href="/books/search"
                  className="border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                >
                  Buscar libros
                </Link>
              </div>
            </div>
            <div className="flex items-center">
              <span className="text-sm text-gray-700 mr-4">
                {user?.nombre}
              </span>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {error && (
            <p className="mb-6 rounded-md bg-red-50 p-4 text-red-700" role="alert">
              {error}
            </p>
          )}
          <h1 className="text-3xl font-bold text-gray-900 mb-6">
            Bienvenido, {user?.nombre}
          </h1>

          <div className="mb-8">
            <Link
              href="/books/search"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
            >
              Agregar Nuevo Libro
            </Link>
          </div>

          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Mis Suscripciones
          </h2>

          {subscriptions.length === 0 ? (
            <div className="bg-white shadow rounded-lg p-6 text-center">
              <p className="text-gray-500 mb-4">
                Aún no tienes suscripciones. ¡Comienza agregando tu primer libro!
              </p>
              <Link
                href="/books/search"
                className="text-primary-600 hover:text-primary-500 font-medium"
              >
                Buscar Libros
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {subscriptions.map((subscription) => (
                <div key={subscription.id} className="bg-white shadow rounded-lg overflow-hidden">
                  {subscription.libro.portada_url && (
                    <img
                      src={subscription.libro.portada_url}
                      alt={subscription.libro.titulo}
                      className="w-full h-48 object-cover"
                    />
                  )}
                  <div className="p-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {subscription.libro.titulo}
                    </h3>
                    <p className="text-sm text-gray-600 mb-2">
                      {subscription.libro.autor}
                    </p>
                    <div className="mb-3">
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Progreso</span>
                        <span>{Math.round(subscription.porcentaje_avance)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-primary-600 h-2 rounded-full"
                          style={{ width: `${subscription.porcentaje_avance}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">
                        Próximo envío: {subscription.fecha_proximo_envio
                          ? new Date(subscription.fecha_proximo_envio).toLocaleDateString()
                          : 'Sin programar'}
                      </span>
                      <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-800">
                        {subscription.estado.nombre}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <h2 className="text-xl font-semibold text-gray-900 mt-10 mb-4">
            Enseñanzas recibidas
          </h2>

          {deliveries.length === 0 ? (
            <div className="bg-white shadow rounded-lg p-6 text-center">
              <p className="text-gray-500">Todavía no tienes enseñanzas disponibles.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {deliveries.map((delivery) => (
                <article key={delivery.id} className="bg-white shadow rounded-lg p-6">
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {delivery.ensenanza.libro.titulo}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {delivery.idioma.nombre} · {new Date(delivery.fecha_envio).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                      Disponible en la plataforma
                    </span>
                  </div>
                  <p className="text-gray-700 whitespace-pre-line">{delivery.contenido}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
