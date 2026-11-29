import { BarChart2 } from 'lucide-react'

export default function App() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 flex items-center justify-center">
      <div className="text-center space-y-4">
        <BarChart2 className="mx-auto h-12 w-12 text-blue-600" />
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
          Visão de Ativos
        </h1>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm">
          Projeto iniciado — stack configurada ✓
        </p>
      </div>
    </div>
  )
}
