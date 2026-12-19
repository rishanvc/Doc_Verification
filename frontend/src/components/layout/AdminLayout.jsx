import { Outlet } from 'react-router-dom'
import AdminNavbar from '../admin/AdminNavbar'

export default function AdminLayout() {
  return (
    <div className="min-h-screen">
      <AdminNavbar />
      <main className="px-4 py-6 sm:px-6 sm:py-8 lg:pl-72">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
