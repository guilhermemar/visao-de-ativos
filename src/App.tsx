import { useEffect, useMemo, useRef, useState } from 'react'
import Ajv from 'ajv'
import addFormats from 'ajv-formats'
import * as Dialog from '@radix-ui/react-dialog'
import * as SwitchPrimitive from '@radix-ui/react-switch'
import * as SelectPrimitive from '@radix-ui/react-select'
import {
  Activity, AlertTriangle, ArrowDown, ArrowDownUp, ArrowUp, Banknote, Building2,
  Check, ChevronDown, ChevronUp, CircleHelp, CloudUpload,
  Download, ExternalLink, FileJson, FileText, Filter, Landmark, LockKeyhole,
  Eye, EyeOff, Menu, Moon, Search, Settings, ShieldCheck, SlidersHorizontal, Sun, Trash2,
  TrendingDown, TrendingUp, Upload, Wallet, X,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import schema from '../schemas/portfolio.schema.json'

type Maybe<T> = T | null | undefined
type Fact = { data?: string; categoria?: string; resumo?: string; status?: string | null; data_evento?: string | null; data_votacao?: string | null; fontes?: { titulo?: string | null; url?: string }[] | null }
type Dividend = { tipo?: string; data_com?: string | null; data_pagamento?: string | null; valor_bruto?: number | null; valor_liquido?: number | null }
type Property = { nome?: string | null; cidade?: string | null; uf?: string | null; tipo?: string | null; foto_url?: string | null; area_m2?: number | null; ocupacao?: number | null; vacancia?: number | null; participacao_receita_pct?: number | null; fonte_url?: string | null }
type Asset = {
  ticker: string; tipo_ativo: string; nome?: string | null
  posicao?: { quantidade?: number | null; preco_atual?: number | null; preco_medio?: number | null; preco_medio_com_proventos?: number | null; total_investido?: number | null; variacao_dia?: number | null; rendimento?: number | null; rentabilidade?: number | null; rendimento_com_proventos?: number | null; rentabilidade_com_proventos?: number | null } | null
  indicadores?: { pvp?: number | null; dy_12m?: number | null; valor_patrimonial_cota?: number | null; patrimonio_liquido?: number | null; liquidez_diaria?: number | null; segmento?: string | null; proximo_provento?: { data_com?: string | null; data_pagamento?: string | null; valor?: number | null } | null } | null
  fii?: { classificacao?: string | null; subtipo?: string | null; gestora?: string | null; vacancia_fisica?: number | null; vacancia_financeira?: number | null; taxa_administracao?: number | null; cotistas?: number | null; alavancagem?: number | null; papel?: { indexadores?: string[] | null; duration?: number | null; inadimplencia?: number | null; ltv?: number | null } | null; imoveis?: Property[] | null } | null
  acao?: { setor?: string | null; subsetor?: string | null; p_l?: number | null; roe?: number | null; margem_liquida?: number | null; payout?: number | null; divida_liquida_ebitda?: number | null; valor_mercado?: number | null } | null
  historico_precos?: { data: string; fechamento: number }[] | null
  historico_proventos?: Dividend[] | null
  fatos_relevantes?: Fact[] | null
}
type Portfolio = { meta: { versao?: string; gerado_em?: string; projeto?: string; fonte_relatorio?: string }; ativos: Asset[]; benchmarks?: Record<string, { data: string; acumulado: number }[]> }
type AlertConfig = { enabled: boolean; threshold?: number }
type AppConfig = { dark: boolean; hideValues: boolean; collapsed: Record<string, boolean>; alerts: Record<string, AlertConfig> }
type ModalState = { kind: 'facts' | 'properties' | 'settings'; asset?: Asset } | null

const PORTFOLIO_KEY = 'visao-de-ativos:portfolio'
const CONFIG_KEY = 'visao-de-ativos:config'
const EXPECTED_VERSION = '2026-11-29-2'
const COLORS = ['#2668e8', '#0da778', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316']
const ajv = new Ajv({ allErrors: true, strict: false })
addFormats(ajv)
const validatePortfolio = ajv.compile<Portfolio>(schema)

const defaultConfig: AppConfig = {
  dark: false,
  hideValues: false,
  collapsed: {},
  alerts: {
    AL01: { enabled: true, threshold: 30 }, AL02: { enabled: true, threshold: 30 },
    AL03: { enabled: true }, AL04: { enabled: true }, AL05: { enabled: true, threshold: 0.9 },
    AL06: { enabled: true, threshold: 12 }, AL07: { enabled: true, threshold: 1 },
    AL08: { enabled: true, threshold: 7 },
  },
}
const formatCurrency = (value: Maybe<number>, digits = 2) => value == null || !Number.isFinite(value) ? '—' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)
const formatNumber = (value: Maybe<number>, digits = 2) => value == null || !Number.isFinite(value) ? '—' : new Intl.NumberFormat('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)
const formatPercent = (value: Maybe<number>, fraction = true) => value == null || !Number.isFinite(value) ? '—' : `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value * (fraction ? 100 : 1))}%`
const privateValue = (value: string, hide: boolean) => hide ? '---' : value
const averageCostValue = (asset: Asset) => {
  const position = asset.posicao
  return position?.quantidade != null && position.preco_medio != null ? position.quantidade * position.preco_medio : null
}
const investedValue = (asset: Asset) => {
  const averageCost = averageCostValue(asset)
  if (averageCost != null) return averageCost
  const position = asset.posicao
  return position?.total_investido ?? null
}
const currentValue = (asset: Asset) => asset.posicao?.quantidade != null && asset.posicao.preco_atual != null ? asset.posicao.quantidade * asset.posicao.preco_atual : null
const capitalReturnValue = (asset: Asset) => {
  const current = currentValue(asset)
  const invested = investedValue(asset)
  return current == null || invested == null ? null : current - invested
}
const capitalReturnPercent = (asset: Asset) => {
  const invested = investedValue(asset)
  const gain = capitalReturnValue(asset)
  return invested == null || invested === 0 || gain == null ? null : gain / invested
}
const totalReturnValue = (asset: Asset) => {
  const position = asset.posicao
  const current = currentValue(asset)
  if (position?.quantidade != null && position.preco_medio_com_proventos != null && current != null) {
    return current - position.quantidade * position.preco_medio_com_proventos
  }
  return position?.rendimento_com_proventos ?? null
}
const totalReturnPercent = (asset: Asset) => {
  const invested = investedValue(asset)
  const gain = totalReturnValue(asset)
  return invested == null || invested === 0 || gain == null ? asset.posicao?.rentabilidade_com_proventos ?? null : gain / invested
}
const formatDate = (value?: string | null) => {
  if (typeof value !== 'string' || !value) return '—'
  const date = new Date(`${value.slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('pt-BR').format(date)
}
const valueAt = (asset: Asset, key: string): number | null => {
  const map: Record<string, Maybe<number>> = {
    pvp: asset.indicadores?.pvp, dy: asset.indicadores?.dy_12m, preco: asset.posicao?.preco_atual,
    pm: asset.posicao?.preco_medio, saldoAgora: currentValue(asset), totalInvestido: averageCostValue(asset), retorno: capitalReturnPercent(asset),
    retornoProventos: totalReturnPercent(asset), vacancia: asset.fii?.vacancia_fisica,
    liquidez: asset.indicadores?.liquidez_diaria, pl: asset.acao?.p_l, roe: asset.acao?.roe,
    payout: asset.acao?.payout, mercado: asset.acao?.valor_mercado,
  }
  return typeof map[key] === 'number' ? map[key]! : null
}
const isPending = (fact: Fact) => ['proposto', 'em_andamento'].includes((fact.status ?? '').trim().toLowerCase().split(' ').join('_')) || Boolean((fact.data_evento && fact.data_evento > new Date().toISOString().slice(0, 10)) || (fact.data_votacao && fact.data_votacao > new Date().toISOString().slice(0, 10)))
const pendingFacts = (asset: Asset) => (asset.fatos_relevantes ?? []).filter(isPending)
const labelCategory = (value?: string) => ({ extincao_ticker: 'Extinção do ticker', desdobramento: 'Desdobramento', grupamento: 'Grupamento', votacao: 'Votação' }[value ?? ''] ?? value ?? 'Fato relevante')
const categoryStyle = (value?: string) => ({
  desdobramento: { className: 'category-split', icon: <TrendingUp size={12} /> },
  grupamento: { className: 'category-group', icon: <TrendingDown size={12} /> },
  extincao_ticker: { className: 'category-extinction', icon: <AlertTriangle size={12} /> },
  votacao: { className: 'category-vote', icon: <Check size={12} /> },
}[value ?? ''] ?? { className: '', icon: <FileText size={12} /> })
const formatJsonPath = (pointer: string) => pointer.split('/').filter(Boolean).reduce((path, part) => /^\d+$/.test(part) ? `${path}[${part}]` : path ? `${path}.${part}` : part, '')
const getVersionWarning = (portfolio: Portfolio) => typeof portfolio.meta.versao !== 'string' || !portfolio.meta.versao ? 'Versão do JSON desconhecida.' : portfolio.meta.versao !== EXPECTED_VERSION ? `JSON gerado com a versão ${portfolio.meta.versao}; a página espera a versão ${EXPECTED_VERSION}. Alguns campos podem não aparecer.` : ''
const loadConfig = (): AppConfig => {
  try { const stored = localStorage.getItem(CONFIG_KEY); return stored ? { ...defaultConfig, ...JSON.parse(stored), alerts: { ...defaultConfig.alerts, ...JSON.parse(stored).alerts } } : defaultConfig } catch { return defaultConfig }
}
const validateInput = (input: unknown): { value?: Portfolio; error?: string } => {
  if (!input || typeof input !== 'object') return { error: 'O conteúdo deve ser um objeto JSON.' }
  const candidate = input as Record<string, unknown>
  if (!candidate.meta || typeof candidate.meta !== 'object' || Array.isArray(candidate.meta)) return { error: 'Campo obrigatório ausente ou inválido: meta' }
  if (!Array.isArray(candidate.ativos)) return { error: 'Campo obrigatório ausente ou inválido: ativos' }
  for (const [index, item] of candidate.ativos.entries()) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return { error: `Campo obrigatório ausente ou inválido: ativos[${index}].ticker` }
    const asset = item as Record<string, unknown>
    if (typeof asset.ticker !== 'string' || !asset.ticker.trim()) return { error: `Campo obrigatório ausente ou inválido: ativos[${index}].ticker` }
    if (typeof asset.tipo_ativo !== 'string' || !asset.tipo_ativo.trim()) return { error: `Campo obrigatório ausente ou inválido: ativos[${index}].tipo_ativo` }
  }
  let normalized: Record<string, unknown>
  try { normalized = JSON.parse(JSON.stringify(input)) as Record<string, unknown> } catch { return { error: 'Não foi possível interpretar a estrutura do JSON.' } }
  const meta = normalized.meta as Record<string, unknown>
  // O schema mantém estes campos obrigatórios; a tela também aceita versão/data ausentes.
  if (typeof meta.versao !== 'string') meta.versao = EXPECTED_VERSION
  if (typeof meta.gerado_em !== 'string') meta.gerado_em = '1970-01-01T00:00:00Z'
  for (let attempt = 0; attempt < 160; attempt++) {
    if (validatePortfolio(normalized)) {
      const cleanMeta = normalized.meta as Record<string, unknown>
      const originalMeta = candidate.meta as Record<string, unknown>
      if (typeof originalMeta.versao === 'string') cleanMeta.versao = originalMeta.versao
      else delete cleanMeta.versao
      if (typeof originalMeta.gerado_em === 'string') cleanMeta.gerado_em = originalMeta.gerado_em
      else delete cleanMeta.gerado_em
      return { value: normalized as Portfolio }
    }
    const error = validatePortfolio.errors?.[0]
    if (!error) break
    const parts = (error.instancePath ?? '').split('/').filter(Boolean).map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'))
    const required = error.keyword === 'required' ? String(error.params.missingProperty) : ''
    const fullPath = [...parts, ...(required ? [required] : [])]
    const assetIndex = parts[0] === 'ativos' && /^\d+$/.test(parts[1] ?? '') ? Number(parts[1]) : -1
    const isCoreAssetField = assetIndex >= 0 && (required === 'ticker' || required === 'tipo_ativo' || (parts.length >= 3 && ['ticker', 'tipo_ativo'].includes(parts[2])))
    if (isCoreAssetField) {
      const corePath = [...parts.slice(0, 2), ...(required ? [required] : parts.slice(2))]
      return { error: `Campo obrigatório ausente ou inválido: ${formatJsonPath(`/${corePath.join('/')}`)}` }
    }
    if (required && parts.length === 1 && parts[0] === 'meta' && ['versao', 'gerado_em'].includes(required)) {
      meta[required] = required === 'versao' ? EXPECTED_VERSION : '1970-01-01T00:00:00Z'
      continue
    }
    if (!fullPath.length) break
    const parentPath = error.keyword === 'required' ? parts : parts.slice(0, -1)
    let parent: unknown = normalized
    for (const part of parentPath) parent = parent && typeof parent === 'object' ? (parent as Record<string, unknown>)[part] : undefined
    if (!parent || typeof parent !== 'object') break
    if (error.keyword === 'required') {
      if (Array.isArray(parent)) {
        const index = Number(parentPath[parentPath.length - 1])
        if (Number.isInteger(index)) parent.splice(index, 1)
        else break
      } else if (required in parent) delete (parent as Record<string, unknown>)[required]
      else if (parts[0] === 'ativos' && assetIndex >= 0) (normalized.ativos as unknown[]).splice(assetIndex, 1)
      else break
    } else {
      const key = parts[parts.length - 1]
      if (Array.isArray(parent) && /^\d+$/.test(key ?? '')) parent.splice(Number(key), 1)
      else if (key && Object.prototype.hasOwnProperty.call(parent, key)) delete (parent as Record<string, unknown>)[key]
      else if (assetIndex >= 0 && Array.isArray(normalized.ativos)) normalized.ativos.splice(assetIndex, 1)
      else break
    }
  }
  if (!validatePortfolio(normalized)) return { error: 'Arquivo inválido. Verifique a estrutura do JSON.' }
  return { value: input as Portfolio }
}

function App() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [config, setConfig] = useState<AppConfig>(defaultConfig)
  const [modal, setModal] = useState<ModalState>(null)
  const [message, setMessage] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [bannerOpen, setBannerOpen] = useState(true)
  const [activeAnchor, setActiveAnchor] = useState('resumo')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [versionWarning, setVersionWarning] = useState('')
  const [storageWarning, setStorageWarning] = useState(false)
  const [showBackTop, setShowBackTop] = useState(false)
  const [focusTicker, setFocusTicker] = useState('')

  useEffect(() => {
    setConfig(loadConfig())
    try {
      const saved = localStorage.getItem(PORTFOLIO_KEY)
      if (saved) {
        const parsed: unknown = JSON.parse(saved)
        const result = validateInput(parsed)
        if (result.value) { setPortfolio(result.value); setVersionWarning(getVersionWarning(result.value)) }
        else setMessage(`Não foi possível carregar a carteira salva. ${result.error}`)
      }
    } catch { setMessage('Não foi possível ler a carteira salva. Envie o arquivo JSON novamente.') }
  }, [])

  useEffect(() => { document.documentElement.classList.toggle('dark', config.dark) }, [config.dark])
  useEffect(() => {
    const handler = () => {
      setShowBackTop(window.scrollY > 500)
      const ids = ['resumo', 'fiis', 'acoes', 'visao-geral']
      const candidate = ids.map((id) => document.getElementById(id)).filter(Boolean).find((el) => el!.getBoundingClientRect().top >= 0 && el!.getBoundingClientRect().top < window.innerHeight * 0.55)
      if (candidate) setActiveAnchor(candidate.id)
    }
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [portfolio])

  const persistConfig = (next: AppConfig) => {
    setConfig(next)
    try { localStorage.setItem(CONFIG_KEY, JSON.stringify(next)) } catch { /* Configuração segue ativa nesta sessão. */ }
  }

  const acceptFile = async (file?: File) => {
    if (!file) return
    setMessage('')
    if (!file.name.toLowerCase().endsWith('.json')) { setMessage('Selecione um arquivo .json'); return }
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const result = validateInput(parsed)
      if (!result.value) { setMessage(result.error ?? 'Arquivo JSON inválido.'); return }
      setPortfolio(result.value)
      setVersionWarning(getVersionWarning(result.value))
      try { localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(result.value)); setStorageWarning(false) } catch { setStorageWarning(true) }
    } catch { setMessage('Arquivo inválido: não é um JSON bem formado') }
  }
  const clearPortfolio = () => {
    if (!window.confirm('Limpar os dados da carteira salvos neste navegador?')) return
    try { localStorage.removeItem(PORTFOLIO_KEY) } catch { /* A interface ainda pode ser limpa nesta sessão. */ }
    setPortfolio(null); setMessage(''); setVersionWarning(''); setStorageWarning(false)
  }

  const anchors = [{ id: 'resumo', label: 'Resumo' }, { id: 'fiis', label: 'FIIs' }, { id: 'acoes', label: 'Ações' }, { id: 'visao-geral', label: 'Visão geral' }]
  const goTo = (id: string) => { document.getElementById(id)?.scrollIntoView({ block: 'start' }); setActiveAnchor(id); setMobileNavOpen(false) }

  return (
    <div className={`app-shell ${config.hideValues ? 'values-hidden' : ''}`}>
      {!portfolio ? (
        <main className="upload-screen">
          <section className="upload-panel">
            <div className="brand-mark upload-brand"><Landmark size={23} /></div>
            <h1>Visão de Ativos</h1>
            <p className="upload-subtitle">Gestão e Monitoramento de Alocação B3</p>
            {message && <div className="alert error-alert" role="alert"><AlertTriangle size={17} />{message}</div>}
            <div className={`dropzone ${isDragging ? 'dropzone-active' : ''}`} onDragOver={(event) => { event.preventDefault(); setIsDragging(true) }} onDragLeave={() => setIsDragging(false)} onDrop={(event) => { event.preventDefault(); setIsDragging(false); void acceptFile(event.dataTransfer.files[0]) }}>
              <div className="upload-icon"><CloudUpload size={30} /></div>
              <h2>Carregar carteira</h2>
              <p>Arraste e solte o arquivo portfolio.json<br />ou selecione no seu computador</p>
              <button className="button button-primary" onClick={() => fileInput.current?.click()}><FileJson size={16} />Selecionar arquivo</button>
              <a className="template-link" href="data:application/json;charset=utf-8,%7B%22meta%22%3A%7B%22versao%22%3A%222026-11-29-2%22%2C%22gerado_em%22%3A%222026-11-29T12%3A00%3A00-03%3A00%22%7D%2C%22ativos%22%3A%5B%5D%7D" download="portfolio-modelo.json"><Download size={14} />Baixar modelo JSON</a>
              <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => { void acceptFile(event.target.files?.[0]); event.currentTarget.value = '' }} />
            </div>
            <div className="privacy-note"><LockKeyhole size={16} /><span>Seus dados permanecem 100% no seu navegador<br />(armazenamento local)</span></div>
          </section>
        </main>
      ) : (
        <>
          <header className="topbar">
            <div className="topbar-brand"><div className="brand-mark"><Landmark size={17} /></div><strong>Visão de Ativos</strong><span className="brand-tag">CARTEIRA</span></div>
            <div className="portfolio-status"><span className="version-chip">JSON {portfolio.meta.versao}</span><span className="status-date">Gerado em <strong>{formatDate(portfolio.meta.gerado_em)}</strong></span>{isStale(portfolio, config) && config.alerts.AL08.enabled && <span className="stale-chip"><AlertTriangle size={14} />Desatualizado</span>}</div>
            <nav className={`anchor-nav ${mobileNavOpen ? 'nav-open' : ''}`} aria-label="Navegação da página">{anchors.map((item) => <button key={item.id} className={activeAnchor === item.id ? 'active' : ''} onClick={() => goTo(item.id)}>{item.label}</button>)}</nav>
            <div className="topbar-actions"><button className="button button-quiet upload-action" onClick={() => fileInput.current?.click()}><Upload size={15} /><span>Substituir JSON</span></button><button className="icon-button danger-quiet" title="Limpar dados" aria-label="Limpar dados" onClick={clearPortfolio}><Trash2 size={17} /></button><button className="icon-button" title={config.hideValues ? 'Mostrar valores' : 'Ocultar valores'} aria-label={config.hideValues ? 'Mostrar valores' : 'Ocultar valores'} aria-pressed={config.hideValues} onClick={() => persistConfig({ ...config, hideValues: !config.hideValues })}>{config.hideValues ? <Eye size={17} /> : <EyeOff size={17} />}</button><button className="icon-button" title="Configurações" aria-label="Configurações" onClick={() => setModal({ kind: 'settings' })}><Settings size={17} /></button><button className="icon-button theme-button" title={config.dark ? 'Tema claro' : 'Tema escuro'} aria-label={config.dark ? 'Tema claro' : 'Tema escuro'} onClick={() => persistConfig({ ...config, dark: !config.dark })}>{config.dark ? <Sun size={17} /> : <Moon size={17} />}</button><button className="icon-button mobile-menu" aria-label="Abrir navegação" onClick={() => setMobileNavOpen(!mobileNavOpen)}><Menu size={18} /></button><input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => { void acceptFile(event.target.files?.[0]); event.currentTarget.value = '' }} /></div>
          </header>
          <main className="dashboard page-width">
            {versionWarning && <div className="alert warning-alert"><AlertTriangle size={17} />{versionWarning}</div>}
            {storageWarning && <div className="alert warning-alert"><AlertTriangle size={17} />Não foi possível salvar no navegador. A carteira ficará disponível apenas até você fechar a página.</div>}
            <PendingBanner assets={portfolio.ativos} open={bannerOpen} setOpen={setBannerOpen} onSelect={(asset) => { const section = asset.tipo_ativo === 'FII' ? 'fiis' : 'acoes'; if (config.collapsed[section]) persistConfig({ ...config, collapsed: { ...config.collapsed, [section]: false } }); setFocusTicker(asset.ticker); setModal({ kind: 'facts', asset }); goTo(section) }} config={config} />
            <PortfolioSummary portfolio={portfolio} hideValues={config.hideValues} />
            {message && <div className="alert error-alert" role="alert"><AlertTriangle size={17} />{message}</div>}
            <AssetSection id="fiis" title="Fundos de Investimento Imobiliário" icon={<Building2 size={17} />} assets={portfolio.ativos.filter((asset) => asset.tipo_ativo === 'FII')} config={config} setConfig={persistConfig} onModal={setModal} focusTicker={focusTicker} onFocusHandled={() => setFocusTicker('')} hideValues={config.hideValues} />
            <AssetSection id="acoes" title="Ações e Participações" icon={<Activity size={17} />} assets={portfolio.ativos.filter((asset) => asset.tipo_ativo !== 'FII')} config={config} setConfig={persistConfig} onModal={setModal} focusTicker={focusTicker} onFocusHandled={() => setFocusTicker('')} hideValues={config.hideValues} />
            <Overview portfolio={portfolio} hideValues={config.hideValues} />
          </main>
          <footer className="site-footer page-width"><span>Visão de Ativos <strong>· JSON {portfolio.meta.versao}</strong></span><span>Os dados permanecem no navegador. As informações são analíticas e não constituem recomendação de investimento.</span></footer>
          {showBackTop && <button className="back-top" aria-label="Voltar ao topo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ChevronUp size={20} /></button>}
          {modal && <Modal state={modal} config={config} persistConfig={persistConfig} close={() => setModal(null)} />}
        </>
      )}
    </div>
  )
}

function isStale(portfolio: Portfolio, config: AppConfig) {
  const generated = new Date(portfolio.meta.gerado_em ?? '').getTime()
  return Number.isFinite(generated) && Date.now() - generated > (config.alerts.AL08.threshold ?? 7) * 86400000
}

function PendingBanner({ assets, open, setOpen, onSelect, config }: { assets: Asset[]; open: boolean; setOpen: (value: boolean) => void; onSelect: (asset: Asset) => void; config: AppConfig }) {
  const rows = assets.flatMap((asset) => (config.alerts.AL03.enabled ? pendingFacts(asset).map((fact) => ({ asset, fact })) : []))
  if (!rows.length) return null
  return <section className={`pending-banner ${open ? '' : 'banner-collapsed'}`} aria-label="Eventos pendentes">
    <div className="banner-icon"><AlertTriangle size={17} /></div><div className="banner-title"><strong>Atenção requerida</strong><span>{rows.length} {rows.length === 1 ? 'evento pendente' : 'eventos pendentes'}</span></div>
    {open && <div className="pending-items">{rows.map(({ asset, fact }, index) => <button className="pending-item" key={`${asset.ticker}-${fact.data}-${index}`} onClick={() => onSelect(asset)}><strong>{asset.ticker}</strong><span>{labelCategory(fact.categoria)}</span><em>{fact.resumo}</em><small>{formatDate(fact.data_evento ?? fact.data_votacao ?? fact.data)}</small></button>)}</div>}
    <button className="button button-outline banner-toggle" onClick={() => setOpen(!open)}>{open ? 'Recolher' : 'Ver eventos'}<ChevronDown size={14} className={open ? 'rotate-up' : ''} /></button>
  </section>
}

function PortfolioSummary({ portfolio, hideValues }: { portfolio: Portfolio; hideValues: boolean }) {
  const totals = portfolio.ativos.reduce((acc, asset) => {
    const pos = asset.posicao
    const quantity = pos?.quantidade ?? 0
    acc.invested += investedValue(asset) ?? 0
    acc.current += currentValue(asset) ?? 0
    acc.returnCapital += capitalReturnValue(asset) ?? 0
    acc.returnTotal += totalReturnValue(asset) ?? 0
    const cutoff = new Date(); cutoff.setMonth(cutoff.getMonth() - 12)
    acc.income += (asset.historico_proventos ?? []).filter((item) => new Date(`${(item.data_pagamento ?? item.data_com ?? '').slice(0, 10)}T12:00:00`) >= cutoff).reduce((sum, item) => sum + (item.valor_liquido ?? item.valor_bruto ?? 0) * quantity, 0)
    return acc
  }, { invested: 0, current: 0, returnCapital: 0, returnTotal: 0, income: 0 })
  const cards = [
    { title: 'Total investido', value: formatCurrency(totals.invested), caption: 'Custo médio histórico', icon: <Wallet size={16} />, tone: '' },
    { title: 'Valor atual', value: formatCurrency(totals.current), caption: 'Posição de mercado', icon: <Landmark size={16} />, tone: '' },
    { title: 'Rendimento de capital', value: formatCurrency(totals.returnCapital), caption: 'Sem considerar proventos', icon: totals.returnCapital < 0 ? <TrendingDown size={16} /> : <TrendingUp size={16} />, tone: totals.returnCapital < 0 ? 'negative' : 'positive' },
    { title: 'Rendimento com proventos', value: formatCurrency(totals.returnTotal), caption: 'Capital + proventos', icon: <TrendingUp size={16} />, tone: totals.returnTotal < 0 ? 'negative' : 'positive' },
    { title: 'Renda de proventos · 12M', value: formatCurrency(totals.income), caption: 'Recebidos pela posição atual', icon: <Banknote size={16} />, tone: 'violet' },
  ]
  return <section id="resumo" className="summary-section section-anchor"><div className="section-eyebrow"><Activity size={15} /><span>Consolidação patrimonial global</span><span className="summary-count">{portfolio.ativos.length} ativos na carteira</span></div><div className="summary-grid">{cards.map((card) => <article className={`summary-card ${card.tone}`} key={card.title}><div className="summary-card-heading"><span>{card.title}</span>{card.icon}</div><strong>{privateValue(card.value, hideValues)}</strong><small>{card.caption}</small></article>)}</div></section>
}

type SortState = { key: string; direction: 'asc' | 'desc' } | null
function AssetSection({ id, title, icon, assets, config, setConfig, onModal, focusTicker, onFocusHandled, hideValues }: { id: string; title: string; icon: React.ReactNode; assets: Asset[]; config: AppConfig; setConfig: (config: AppConfig) => void; onModal: (state: ModalState) => void; focusTicker: string; onFocusHandled: () => void; hideValues: boolean }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortState>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [filterOpen, setFilterOpen] = useState(false)
  const [returnOnly, setReturnOnly] = useState<'all' | 'profit' | 'loss'>('all')
  const [filterText, setFilterText] = useState('')
  const [minPvp, setMinPvp] = useState('')
  const [maxPvp, setMaxPvp] = useState('')
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({})
  const [extraRanges, setExtraRanges] = useState<Record<string, string>>({})
  const [filterFlags, setFilterFlags] = useState({ voting: false, alertLoss: false, alertValuation: false })
  const rangeKey = id === 'fiis' ? 'pvp' : 'pl'
  const filterOptions = useMemo(() => ({
    segment: [...new Set(assets.map((asset) => asset.indicadores?.segmento).filter((value): value is string => Boolean(value)))].sort(),
    category: [...new Set(assets.flatMap((asset) => (asset.fatos_relevantes ?? []).map((fact) => fact.categoria).filter((value): value is string => Boolean(value))))].sort(),
    classification: [...new Set(assets.map((asset) => asset.fii?.classificacao).filter((value): value is string => Boolean(value)))].sort(),
    subtype: [...new Set(assets.map((asset) => asset.fii?.subtipo).filter((value): value is string => Boolean(value)))].sort(),
    manager: [...new Set(assets.map((asset) => asset.fii?.gestora).filter((value): value is string => Boolean(value)))].sort(),
    indexer: [...new Set(assets.flatMap((asset) => asset.fii?.papel?.indexadores ?? []))].sort(),
    sector: [...new Set(assets.map((asset) => asset.acao?.setor).filter((value): value is string => Boolean(value)))].sort(),
    subsector: [...new Set(assets.map((asset) => asset.acao?.subsetor).filter((value): value is string => Boolean(value)))].sort(),
  }), [assets])
  const sectionCollapsed = Boolean(config.collapsed[id])
  useEffect(() => {
    if (focusTicker && assets.some((asset) => asset.ticker === focusTicker)) {
      setExpanded(focusTicker)
      onFocusHandled()
    }
  }, [assets, focusTicker, onFocusHandled])
  const filtered = useMemo(() => assets.filter((asset) => {
    if (!asset.ticker.toLowerCase().includes(query.trim().toLowerCase())) return false
    const haystack = [asset.nome, asset.indicadores?.segmento, asset.fii?.classificacao, asset.fii?.subtipo, asset.fii?.gestora, asset.acao?.setor, asset.acao?.subsetor, ...(asset.fii?.papel?.indexadores ?? [])].filter(Boolean).join(' ').toLowerCase()
    if (filterText && !haystack.includes(filterText.toLowerCase())) return false
    const pvp = valueAt(asset, rangeKey)
    if (minPvp && (pvp == null || pvp < Number(minPvp))) return false
    if (maxPvp && (pvp == null || pvp > Number(maxPvp))) return false
    const ret = valueAt(asset, 'retorno')
    if (returnOnly === 'profit' && (ret == null || ret <= 0)) return false
    if (returnOnly === 'loss' && (ret == null || ret >= 0)) return false
    const filterValues: Record<string, string[]> = {
      segment: [asset.indicadores?.segmento ?? ''], category: (asset.fatos_relevantes ?? []).map((fact) => fact.categoria ?? ''),
      classification: [asset.fii?.classificacao ?? ''], subtype: [asset.fii?.subtipo ?? ''], manager: [asset.fii?.gestora ?? ''],
      indexer: asset.fii?.papel?.indexadores ?? [], sector: [asset.acao?.setor ?? ''], subsector: [asset.acao?.subsetor ?? ''],
    }
    if (Object.entries(selectedFilters).some(([key, selected]) => selected.length && !selected.some((value) => filterValues[key]?.includes(value)))) return false
    if (filterFlags.voting && !(config.alerts.AL04.enabled && pendingFacts(asset).some((fact) => fact.categoria === 'votacao' || Boolean(fact.data_votacao)))) return false
    if (filterFlags.alertLoss && !(config.alerts.AL01.enabled && ret != null && ret <= -(config.alerts.AL01.threshold ?? 30) / 100) && !(config.alerts.AL02.enabled && (totalReturnPercent(asset) ?? Infinity) <= -(config.alerts.AL02.threshold ?? 30) / 100)) return false
    if (filterFlags.alertValuation && !(config.alerts.AL05.enabled && asset.indicadores?.pvp != null && asset.indicadores.pvp < (config.alerts.AL05.threshold ?? 0.9)) && !(config.alerts.AL06.enabled && asset.indicadores?.dy_12m != null && asset.indicadores.dy_12m > (config.alerts.AL06.threshold ?? 12) / 100)) return false
    const rangeFields: [string, string, number][] = [['dy', 'dy', 100], ['price', 'preco', 1], ['return', 'retorno', 100], ['returnTotal', 'retornoProventos', 100], ['vacancy', 'vacancia', 100], ['liquidity', 'liquidez', 1], ['roe', 'roe', 100], ['payout', 'payout', 100], ['market', 'mercado', 1]]
    for (const [key, valueKey, scale] of rangeFields) {
      const value = valueAt(asset, valueKey)
      const min = extraRanges[`${key}Min`], max = extraRanges[`${key}Max`]
      if (min && (value == null || value * scale < Number(min))) return false
      if (max && (value == null || value * scale > Number(max))) return false
    }
    return true
  }).sort((a, b) => {
    if (!sort) return 0
    const av = valueAt(a, sort.key), bv = valueAt(b, sort.key)
    if (av == null) return 1
    if (bv == null) return -1
    return (av - bv) * (sort.direction === 'asc' ? 1 : -1)
  }), [assets, query, sort, returnOnly, filterText, minPvp, maxPvp, rangeKey, selectedFilters, extraRanges, filterFlags, config])
  const invested = assets.reduce((sum, asset) => sum + (investedValue(asset) ?? 0), 0)
  const current = assets.reduce((sum, asset) => sum + (currentValue(asset) ?? 0), 0)
  const capitalReturn = assets.reduce((sum, asset) => sum + (capitalReturnValue(asset) ?? 0), 0)
  const totalReturn = assets.reduce((sum, asset) => sum + (totalReturnValue(asset) ?? 0), 0)
  const sortToggle = (key: string) => setSort((previous) => previous?.key !== key ? { key, direction: 'asc' } : previous.direction === 'asc' ? { key, direction: 'desc' } : null)
  const clearFilters = () => { setQuery(''); setFilterText(''); setMinPvp(''); setMaxPvp(''); setReturnOnly('all'); setSelectedFilters({}); setExtraRanges({}); setFilterFlags({ voting: false, alertLoss: false, alertValuation: false }) }
  const columns = id === 'fiis' ? [
    { key: 'preco', label: 'Preço atual' }, { key: 'saldoAgora', label: 'Saldo agora' }, { key: 'pm', label: 'Preço médio' }, { key: 'totalInvestido', label: 'Total investido' }, { key: 'retorno', label: 'Rend. capital' }, { key: 'retornoProventos', label: 'Rend. c/ prov.' }, { key: 'pvp', label: 'P/VP' }, { key: 'dy', label: 'DY 12M' },
  ] : [
    { key: 'preco', label: 'Preço atual' }, { key: 'saldoAgora', label: 'Saldo agora' }, { key: 'pm', label: 'Preço médio' }, { key: 'totalInvestido', label: 'Total investido' }, { key: 'retorno', label: 'Rend. capital' }, { key: 'retornoProventos', label: 'Rend. c/ prov.' }, { key: 'pl', label: 'P/L' }, { key: 'roe', label: 'ROE' },
  ]
  return <section id={id} className="asset-section section-anchor">
    <div className="asset-section-heading"><div className="section-title"><span className="section-icon">{icon}</span><h2>{title}</h2><span className="count-pill">{assets.length} {assets.length === 1 ? 'ativo' : 'ativos'}</span></div><div className="section-totals"><span>Investido <strong>{privateValue(formatCurrency(invested), hideValues)}</strong></span><span>Atual <strong>{privateValue(formatCurrency(current), hideValues)}</strong></span><span>Rend. <strong className={capitalReturn >= 0 ? 'text-positive' : 'text-negative'}>{privateValue(formatCurrency(capitalReturn), hideValues)}</strong></span><span>C/ proventos <strong className={totalReturn >= 0 ? 'text-positive' : 'text-negative'}>{privateValue(formatCurrency(totalReturn), hideValues)}</strong></span><button className="collapse-section" aria-expanded={!sectionCollapsed} aria-label={sectionCollapsed ? 'Expandir seção' : 'Recolher seção'} onClick={() => setConfig({ ...config, collapsed: { ...config.collapsed, [id]: !sectionCollapsed } })}>{sectionCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}</button></div></div>
    {!sectionCollapsed && <>
      <div className="filter-toolbar"><label className="search-control"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filtrar ticker..." /></label><label className="search-control search-wide"><Filter size={14} /><input value={filterText} onChange={(event) => setFilterText(event.target.value)} placeholder={id === 'fiis' ? 'Segmento, subtipo, gestora...' : 'Setor, subsetor...'} /></label><div className="range-control"><span>{id === 'fiis' ? 'P/VP' : 'P/L'}</span><input aria-label={`${id === 'fiis' ? 'P/VP' : 'P/L'} mínimo`} type="number" placeholder="Mín" value={minPvp} onChange={(event) => setMinPvp(event.target.value)} /><input aria-label={`${id === 'fiis' ? 'P/VP' : 'P/L'} máximo`} type="number" placeholder="Máx" value={maxPvp} onChange={(event) => setMaxPvp(event.target.value)} /></div><button className={`filter-chip ${returnOnly === 'loss' ? 'selected' : ''}`} onClick={() => setReturnOnly(returnOnly === 'loss' ? 'all' : 'loss')}><span className="check-square">{returnOnly === 'loss' && <Check size={11} />}</span>Prejuízo</button><button className={`filter-chip ${filterOpen ? 'selected' : ''}`} onClick={() => setFilterOpen(!filterOpen)}><SlidersHorizontal size={13} />Mais filtros</button><span className="result-count">{filtered.length} de {assets.length}</span><button className="clear-filters" onClick={clearFilters}>Limpar</button></div>
      {filterOpen && <div className="advanced-filters">
        <div className="advanced-selects">
          {(id === 'fiis' ? [['segment', 'Segmento', filterOptions.segment], ['category', 'Categoria do evento', filterOptions.category], ['classification', 'Papel ou tijolo', filterOptions.classification], ['subtype', 'Subtipo', filterOptions.subtype], ['manager', 'Gestora', filterOptions.manager], ['indexer', 'Indexador', filterOptions.indexer]] : [['segment', 'Segmento', filterOptions.segment], ['category', 'Categoria do evento', filterOptions.category], ['sector', 'Setor', filterOptions.sector], ['subsector', 'Subsetor', filterOptions.subsector]]).filter(([, , options]) => (options as string[]).length > 0).map(([key, label, options]) => <MultiFilter key={key as string} label={label as string} options={options as string[]} value={selectedFilters[key as string] ?? []} onChange={(value) => setSelectedFilters({ ...selectedFilters, [key as string]: value })} />)}
        </div>
        <div className="advanced-ranges">
          {(id === 'fiis' ? [['dy', 'DY 12M', '%'], ['price', 'Preço atual', 'R$'], ['return', 'Rentabilidade', '%'], ['returnTotal', 'Rentab. c/ proventos', '%'], ['vacancy', 'Vacância física', '%'], ['liquidity', 'Liquidez média', 'R$']] : [['dy', 'DY 12M', '%'], ['price', 'Preço atual', 'R$'], ['return', 'Rentabilidade', '%'], ['returnTotal', 'Rentab. c/ proventos', '%'], ['roe', 'ROE', '%'], ['payout', 'Payout', '%'], ['market', 'Valor de mercado', 'R$']]).map(([key, label, unit]) => <RangeFilter key={key} label={label} unit={unit} min={extraRanges[`${key}Min`] ?? ''} max={extraRanges[`${key}Max`] ?? ''} onChange={(bound, value) => setExtraRanges({ ...extraRanges, [`${key}${bound}`]: value })} />)}
        </div>
        <div className="advanced-toggles"><button className={`filter-chip ${returnOnly === 'profit' ? 'selected' : ''}`} onClick={() => setReturnOnly(returnOnly === 'profit' ? 'all' : 'profit')}>Com lucro</button><button className={`filter-chip ${returnOnly === 'loss' ? 'selected' : ''}`} onClick={() => setReturnOnly(returnOnly === 'loss' ? 'all' : 'loss')}>Com prejuízo</button><button className={`filter-chip ${filterFlags.voting ? 'selected' : ''}`} onClick={() => setFilterFlags({ ...filterFlags, voting: !filterFlags.voting })}>Votação aberta</button><button className={`filter-chip ${filterFlags.alertLoss ? 'selected' : ''}`} onClick={() => setFilterFlags({ ...filterFlags, alertLoss: !filterFlags.alertLoss })}>Alerta de perda</button><button className={`filter-chip ${filterFlags.alertValuation ? 'selected' : ''}`} onClick={() => setFilterFlags({ ...filterFlags, alertValuation: !filterFlags.alertValuation })}>Alerta P/VP ou DY</button></div>
      </div>}
      {filtered.length === 0 ? <div className="empty-results"><Search size={21} /><strong>Nenhum ativo corresponde aos filtros</strong><button className="button button-outline" onClick={clearFilters}>Limpar filtros</button></div> : <div className="table-wrap"><table className="asset-table"><thead><tr><th className="ticker-col">Ticker / {id === 'fiis' ? 'segmento' : 'setor'}</th><th className="quantity-col">Quantidade</th>{columns.map((column) => <th key={column.key}><button className="sort-button" onClick={() => sortToggle(column.key)}>{column.label}{sort?.key === column.key ? sort.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : <ArrowDownUp size={11} />}</button></th>)}<th className="facts-col">Fatos</th><th aria-label="Expandir" /></tr></thead><tbody>{filtered.map((asset) => <AssetRow key={asset.ticker} asset={asset} isExpanded={expanded === asset.ticker} onExpand={() => setExpanded(expanded === asset.ticker ? null : asset.ticker)} onModal={onModal} config={config} columns={columns} hideValues={hideValues} />)}</tbody></table></div>}
    </>}
  </section>
}

function AssetRow({ asset, isExpanded, onExpand, onModal, config, columns, hideValues }: { asset: Asset; isExpanded: boolean; onExpand: () => void; onModal: (state: ModalState) => void; config: AppConfig; columns: { key: string; label: string }[]; hideValues: boolean }) {
  const loss = config.alerts.AL01.enabled && (capitalReturnPercent(asset) ?? 0) <= -(config.alerts.AL01.threshold ?? 30) / 100
  const risk = config.alerts.AL07.enabled && (asset.posicao?.preco_atual ?? Infinity) < (config.alerts.AL07.threshold ?? 1)
  const facts = asset.fatos_relevantes ?? []
  const priceValue = (key: string) => {
    if (key === 'pvp') return <span>{formatNumber(valueAt(asset, key))}{config.alerts.AL05.enabled && valueAt(asset, key) != null && valueAt(asset, key)! < (config.alerts.AL05.threshold ?? 0.9) && <span className="mini-badge badge-blue cell-badge">Baixo</span>}</span>
    if (key === 'dy') return <span>{formatPercent(valueAt(asset, key))}{config.alerts.AL06.enabled && valueAt(asset, key) != null && valueAt(asset, key)! > (config.alerts.AL06.threshold ?? 12) / 100 && <span className="mini-badge badge-amber cell-badge">Alto</span>}</span>
    if (key === 'roe') return formatPercent(valueAt(asset, key))
    if (key === 'retorno' || key === 'retornoProventos') return <span className={(valueAt(asset, key) ?? 0) >= 0 ? 'text-positive' : 'text-negative'}>{privateValue(`${formatCurrency(key === 'retorno' ? capitalReturnValue(asset) : totalReturnValue(asset))} (${formatPercent(valueAt(asset, key))})`, hideValues)}</span>
    if (key === 'pl') return formatNumber(valueAt(asset, key))
    if (key === 'preco') return formatCurrency(valueAt(asset, key))
    if (key === 'pm' || key === 'saldoAgora' || key === 'totalInvestido') return privateValue(formatCurrency(valueAt(asset, key)), hideValues)
    return formatNumber(valueAt(asset, key))
  }
  return <>
      <tr id={`asset-${asset.ticker}`} className={`${loss ? 'loss-row' : ''} ${isExpanded ? 'expanded-row' : ''}`}>
      <td className="asset-identity"><div className="asset-identity-content"><button className="ticker-button" aria-expanded={isExpanded} onClick={onExpand}>{asset.ticker}</button>{asset.fii?.classificacao && <span className={`mini-badge ${asset.fii.classificacao === 'papel' ? 'badge-amber' : 'badge-blue'}`}>{asset.fii.classificacao}</span>}{asset.tipo_ativo !== 'FII' && asset.tipo_ativo !== 'ACAO' && <span className="mini-badge badge-amber">Tipo não reconhecido</span>}<span className="asset-subtitle">{asset.fii?.subtipo ?? asset.indicadores?.segmento ?? asset.acao?.setor ?? asset.nome ?? '—'}</span>{loss && <span className="mini-badge badge-red">Perda</span>}{config.alerts.AL02.enabled && (totalReturnPercent(asset) ?? Infinity) <= -(config.alerts.AL02.threshold ?? 30) / 100 && <span className="mini-badge badge-red">Perda c/ proventos</span>}{pendingFacts(asset).length > 0 && config.alerts.AL03.enabled && <span className="mini-badge badge-amber">Evento pendente</span>}{config.alerts.AL04.enabled && pendingFacts(asset).some((fact) => fact.categoria === 'votacao' || Boolean(fact.data_votacao)) && <span className="mini-badge badge-amber">Votação</span>}{risk && <span className="mini-badge badge-red">&lt; R$ 1</span>}</div></td>
      <td className="quantity-cell numeric-cell" data-label="Quantidade">{privateValue(formatNumber(asset.posicao?.quantidade, 0), hideValues)}</td>
      {columns.map((column) => <td key={column.key} className="numeric-cell" data-label={column.label}>{priceValue(column.key)}</td>)}
      <td data-label="Fatos"><button className="facts-button" aria-label={`${facts.length} fatos relevantes de ${asset.ticker}`} onClick={() => onModal({ kind: 'facts', asset })}><FileText size={13} />{facts.length}</button></td>
      <td><button className={`expand-button ${isExpanded ? 'expanded' : ''}`} aria-label={isExpanded ? `Recolher ${asset.ticker}` : `Expandir ${asset.ticker}`} aria-expanded={isExpanded} onClick={onExpand}>{isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button></td>
    </tr>
    {isExpanded && <tr className="detail-row"><td colSpan={columns.length + 4}><AssetDetails asset={asset} onModal={onModal} hideValues={hideValues} /></td></tr>}
  </>
}

function MultiFilter({ label, options, value, onChange }: { label: string; options: string[]; value: string[]; onChange: (value: string[]) => void }) {
  return <label className="multi-filter"><span>{label}</span><select multiple size={2} value={value} onChange={(event) => onChange(Array.from(event.currentTarget.selectedOptions, (option) => option.value))}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>
}
function RangeFilter({ label, unit, min, max, onChange }: { label: string; unit: string; min: string; max: string; onChange: (bound: 'Min' | 'Max', value: string) => void }) {
  return <fieldset className="advanced-range"><legend>{label}</legend><label><span>Mín.</span><input aria-label={`${label} mínimo`} type="number" step="any" value={min} onChange={(event) => onChange('Min', event.target.value)} /></label><label><span>Máx.</span><input aria-label={`${label} máximo`} type="number" step="any" value={max} onChange={(event) => onChange('Max', event.target.value)} /></label><small>{unit}</small></fieldset>
}

function AssetDetails({ asset, onModal, hideValues }: { asset: Asset; onModal: (state: ModalState) => void; hideValues: boolean }) {
  const [pricePeriod, setPricePeriod] = useState('1A')
  const [dividendPeriod, setDividendPeriod] = useState(12)
  const [hiddenTypes, setHiddenTypes] = useState<string[]>([])
  const position = asset.posicao
  const fields: [string, Maybe<string | number>][] = [
    ['Quantidade', privateValue(formatNumber(position?.quantidade, 0), hideValues)], ['Total investido', privateValue(formatCurrency(investedValue(asset)), hideValues)], ['Valor atual', privateValue(formatCurrency(currentValue(asset)), hideValues)], ['Variação no dia', formatPercent(position?.variacao_dia)], ['PM c/ proventos', privateValue(formatCurrency(position?.preco_medio_com_proventos), hideValues)],
  ]
  const facts = asset.fatos_relevantes ?? []
  const dividends = useMemo(() => makeDividendSeries(asset.historico_proventos ?? [], dividendPeriod), [asset.historico_proventos, dividendPeriod])
  const priceHistory = useMemo(() => {
    const series = asset.historico_precos ?? []
    const months = pricePeriod === '1M' ? 1 : pricePeriod === '6M' ? 6 : pricePeriod === '1A' ? 12 : pricePeriod === '5A' ? 60 : 9999
    const cutoff = new Date(); cutoff.setMonth(cutoff.getMonth() - months)
    return series.filter((item) => new Date(`${item.data}T12:00:00`) >= cutoff).map((item) => ({ ...item, label: formatDate(item.data) }))
  }, [asset.historico_precos, pricePeriod])
  const sum = dividends.reduce((total, item) => total + Object.entries(item).filter(([key]) => key !== 'label' && key !== '_key').reduce((subtotal, [, value]) => subtotal + (typeof value === 'number' ? value : 0), 0), 0)
  const types = [...new Set((asset.historico_proventos ?? []).map((item) => item.tipo ?? 'outro'))]
  const propertyAction = asset.tipo_ativo === 'FII' && asset.fii?.classificacao?.toLowerCase() === 'tijolo' ? <button className="link-button" onClick={() => onModal({ kind: 'properties', asset })}><Building2 size={13} />Ver imóveis ({asset.fii.imoveis?.length ?? 0})</button> : null
  const indicatorFields: [string, Maybe<string | number>][] = asset.tipo_ativo === 'FII' ? [
    ['Valor patrimonial/cota', formatCurrency(asset.indicadores?.valor_patrimonial_cota)], ['Segmento', asset.indicadores?.segmento], ['Liquidez média', formatCurrency(asset.indicadores?.liquidez_diaria, 0)], ['Patrimônio líquido', formatCurrency(asset.indicadores?.patrimonio_liquido)], ['Gestora', asset.fii?.gestora], ['Taxa adm.', formatPercent(asset.fii?.taxa_administracao)], ['Vacância física', formatPercent(asset.fii?.vacancia_fisica)], ['Vacância financeira', formatPercent(asset.fii?.vacancia_financeira)], ...(asset.fii?.classificacao === 'papel' ? [['Indexadores', asset.fii.papel?.indexadores?.join(', ') ?? '—'] as [string, Maybe<string | number>], ['Duration', asset.fii.papel?.duration == null ? '—' : `${formatNumber(asset.fii.papel.duration)} anos`] as [string, Maybe<string | number>], ['Inadimplência', formatPercent(asset.fii.papel?.inadimplencia)] as [string, Maybe<string | number>], ['LTV', formatPercent(asset.fii.papel?.ltv)] as [string, Maybe<string | number>]] : []),
  ] : [
    ['Setor / subsetor', [asset.acao?.setor, asset.acao?.subsetor].filter(Boolean).join(' / ') || '—'], ['P/L', formatNumber(asset.acao?.p_l)], ['ROE', formatPercent(asset.acao?.roe)], ['Margem líquida', formatPercent(asset.acao?.margem_liquida)], ['Payout', formatPercent(asset.acao?.payout)], ['Dívida líquida / EBITDA', formatNumber(asset.acao?.divida_liquida_ebitda)], ['Valor de mercado', formatCurrency(asset.acao?.valor_mercado)],
  ]
  const upcoming = asset.indicadores?.proximo_provento
  return <div className="details-panel">
    <div className="detail-cards"><DetailCard title="Posição atual" icon={<Wallet size={13} />} fields={fields} /><DetailCard title={asset.tipo_ativo === 'FII' ? 'Fundamentos operacionais' : 'Indicadores fundamentalistas'} icon={<Activity size={13} />} fields={indicatorFields.slice(0, 5)} /><DetailCard title="Parâmetros" icon={<SlidersHorizontal size={13} />} fields={indicatorFields.slice(5)} action={propertyAction} footer={upcoming && <div className="upcoming-payment"><strong>Próximo provento</strong><span>Com: {formatDate(upcoming.data_com)} · Pag.: {formatDate(upcoming.data_pagamento)}</span><b>{formatCurrency(upcoming.valor)}</b></div>} /></div>
    <div className="charts-grid">
      <div className="chart-card"><div className="chart-heading"><div><Activity size={14} /><strong>Histórico de preços</strong></div><div className="segmented">{['1M', '6M', '1A', '5A', 'Máx'].map((period) => <button key={period} className={pricePeriod === period ? 'selected' : ''} onClick={() => setPricePeriod(period)}>{period}</button>)}</div></div>{priceHistory.length ? <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><LineChart data={priceHistory} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={28} /><YAxis width={48} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} /><Tooltip formatter={(value) => formatCurrency(Number(value))} /><Line type="monotone" dataKey="fechamento" stroke="#4361ee" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />{!hideValues && position?.preco_medio != null && <ReferenceLine y={position.preco_medio} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: 'Preço médio', position: 'insideTopRight', fontSize: 10, fill: '#64748b' }} />}</LineChart></ResponsiveContainer></div> : <div className="chart-empty">Histórico de preços indisponível</div>}</div>
      <div className="chart-card"><div className="chart-heading"><div><Activity size={14} /><strong>Histórico de proventos</strong></div><div className="segmented">{[12, 24, 60].map((period) => <button key={period} className={dividendPeriod === period ? 'selected' : ''} onClick={() => setDividendPeriod(period)}>{period}M</button>)}</div></div><div className="dividend-summary"><span>Soma {dividendPeriod}M: <b>{formatCurrency(sum)}</b></span><span>Média mensal: <b>{formatCurrency(sum / dividendPeriod)}</b></span><span>DY: <b>{formatPercent(position?.preco_atual ? sum / position.preco_atual : null)}</b></span></div>{types.length ? <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={dividends} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={14} /><YAxis width={42} tick={{ fontSize: 9 }} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => formatCurrency(Number(value))} />{types.filter((type) => !hiddenTypes.includes(type)).map((type, index) => <Bar key={type} dataKey={type} stackId="a" fill={COLORS[index % COLORS.length]} radius={index === types.length - 1 ? [3, 3, 0, 0] : undefined} />)}</BarChart></ResponsiveContainer></div> : <div className="chart-empty">Nenhum provento no período</div>}<div className="chart-legend">{types.map((type, index) => <button key={type} className={hiddenTypes.includes(type) ? 'legend-muted' : ''} onClick={() => setHiddenTypes(hiddenTypes.includes(type) ? hiddenTypes.filter((item) => item !== type) : [...hiddenTypes, type])}><i style={{ background: COLORS[index % COLORS.length] }} />{type}</button>)}</div></div>
    </div>
    <div className="detail-footer"><span>{facts.length ? <button className="link-button" onClick={() => onModal({ kind: 'facts', asset })}><FileText size={13} />Ver fatos relevantes ({facts.length})</button> : <span className="muted">Nenhum fato relevante informado</span>}</span>{propertyAction}</div>
  </div>
}

function DetailCard({ title, icon, fields, action, footer }: { title: string; icon: React.ReactNode; fields: [string, Maybe<string | number>][]; action?: React.ReactNode; footer?: React.ReactNode }) {
  return <section className="detail-card"><div className="detail-card-heading"><span>{icon}{title}</span>{action}</div><dl>{fields.map(([label, value]) => <div className="detail-field" key={label}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>{footer}</section>
}

function makeDividendSeries(items: Dividend[], months: number) {
  const now = new Date(); const data: Record<string, number | string>[] = []
  for (let offset = months - 1; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    data.push({ label: date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }), _key: key })
  }
  for (const item of items) {
    const rawDate = item.data_pagamento ?? item.data_com
    if (!rawDate) continue
    const key = rawDate.slice(0, 7)
    const target = data.find((entry) => entry._key === key)
    if (target) target[item.tipo ?? 'outro'] = Number(target[item.tipo ?? 'outro'] ?? 0) + (item.valor_bruto ?? item.valor_liquido ?? 0)
  }
  return data
}

function Overview({ portfolio, hideValues }: { portfolio: Portfolio; hideValues: boolean }) {
  const assets = portfolio.ativos
  const currentValue = (asset: Asset) => (asset.posicao?.quantidade ?? 0) * (asset.posicao?.preco_atual ?? 0)
  const total = assets.reduce((sum, asset) => sum + currentValue(asset), 0)
  const allocation = [
    { name: 'FIIs', value: assets.filter((asset) => asset.tipo_ativo === 'FII').reduce((sum, asset) => sum + currentValue(asset), 0) },
    { name: 'Ações', value: assets.filter((asset) => asset.tipo_ativo !== 'FII').reduce((sum, asset) => sum + currentValue(asset), 0) },
  ]
  const grouped = (keyFor: (asset: Asset) => string, filter: (asset: Asset) => boolean = () => true) => {
    const values = assets.filter(filter).reduce<Record<string, number>>((result, asset) => { const key = keyFor(asset); result[key] = (result[key] ?? 0) + currentValue(asset); return result }, {})
    return Object.entries(values).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  }
  const segmentData = grouped((asset) => asset.indicadores?.segmento ?? asset.fii?.subtipo ?? asset.acao?.setor ?? 'Sem classificação').slice(0, 7)
  const fiiTypeData = grouped((asset) => `${asset.fii?.classificacao ?? 'Sem classificação'} · ${asset.fii?.subtipo ?? 'Sem subtipo'}`, (asset) => asset.tipo_ativo === 'FII').slice(0, 7)
  const geography = assets.filter((asset) => asset.tipo_ativo === 'FII').flatMap((asset) => (asset.fii?.imoveis ?? []).map((property) => ({ name: property.uf ?? 'UF não informada', value: currentValue(asset) * (property.participacao_receita_pct ?? 0) / 100 }))).reduce<Record<string, number>>((result, item) => { result[item.name] = (result[item.name] ?? 0) + item.value; return result }, {})
  const geographyTotal = Object.values(geography).reduce((sum, value) => sum + value, 0)
  const geographyData = Object.entries(geography).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 7)
  const income12m = assets.reduce((sum, asset) => {
    const cutoff = new Date(); cutoff.setMonth(cutoff.getMonth() - 12)
    const perUnit = (asset.historico_proventos ?? []).filter((dividend) => new Date(`${(dividend.data_pagamento ?? dividend.data_com ?? '').slice(0, 10)}T12:00:00`) >= cutoff).reduce((total, dividend) => total + (dividend.valor_liquido ?? dividend.valor_bruto ?? 0), 0)
    return sum + perUnit * (asset.posicao?.quantidade ?? 0) / 12
  }, 0)
  const upcomingIncome = assets.reduce((sum, asset) => sum + (asset.indicadores?.proximo_provento?.valor ?? 0) * (asset.posicao?.quantidade ?? 0), 0)
  const benchmarkData = new Map<string, Record<string, number | string>>()
  for (const name of ['cdi', 'ifix', 'ibovespa']) for (const point of portfolio.benchmarks?.[name] ?? []) {
    const entry = benchmarkData.get(point.data) ?? { date: formatDate(point.data) }
    entry[name] = point.acumulado
    benchmarkData.set(point.data, entry)
  }
  const benchmarks = [...benchmarkData.values()]
  const ranked = assets.filter((asset) => totalReturnPercent(asset) != null).sort((a, b) => (totalReturnPercent(b) ?? 0) - (totalReturnPercent(a) ?? 0))
  const leaders = ranked.slice(0, 3)
  const laggards = [...ranked].reverse().slice(0, 3)
  return <section id="visao-geral" className="overview-section section-anchor"><div className="section-eyebrow"><Activity size={15} /><span>Visão geral da carteira</span><small>Consolidado · considera todos os ativos, independentemente dos filtros</small></div><div className="overview-grid">
    <OverviewDonut title="Alocação por tipo" data={allocation} total={total} hideValues={hideValues} />
    <OverviewDonut title="Alocação por segmento" data={segmentData} total={total} hideValues={hideValues} />
    <OverviewDonut title="FIIs por classificação e subtipo" data={fiiTypeData} total={fiiTypeData.reduce((sum, item) => sum + item.value, 0)} hideValues={hideValues} />
    <article className="overview-card"><div className="overview-card-title">Exposição geográfica dos FIIs<span>% da receita</span></div>{hideValues ? <div className="overview-empty">---</div> : geographyData.length ? <div className="segment-bars">{geographyData.map((item, index) => <div className="segment-bar-row" key={item.name}><span>{item.name}</span><b>{formatPercent(geographyTotal ? item.value / geographyTotal : null)}</b><div><i style={{ width: `${geographyTotal ? item.value / geographyTotal * 100 : 0}%`, background: COLORS[index % COLORS.length] }} /></div></div>)}</div> : <div className="overview-empty">Dados de UF não informados</div>}</article>
    <article className="overview-card income-card"><div className="overview-card-title">Projeção de renda mensal<span><Banknote size={15} /></span></div><strong className="income-value">{privateValue(formatCurrency(income12m), hideValues)}</strong><p>Média mensal com base nos proventos por cota dos últimos 12 meses.</p><div className="income-upcoming">Próximos pagamentos anunciados<strong>{privateValue(formatCurrency(upcomingIncome), hideValues)}</strong></div><div className="income-caption"><ShieldCheck size={14} />Renda estimada da carteira inteira</div></article>
    <article className="overview-card benchmark-card"><div className="overview-card-title">Rentabilidade e benchmarks<span>Acumulado</span></div>{benchmarks.length ? <div className="benchmark-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={benchmarks}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="date" tick={{ fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={25} /><YAxis tickFormatter={(value) => formatPercent(Number(value))} width={45} tick={{ fontSize: 9 }} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => formatPercent(Number(value))} /><Line dataKey="cdi" name="CDI" stroke={COLORS[2]} dot={false} strokeWidth={2} /><Line dataKey="ifix" name="IFIX" stroke={COLORS[0]} dot={false} strokeWidth={2} /><Line dataKey="ibovespa" name="Ibovespa" stroke={COLORS[1]} dot={false} strokeWidth={2} /></LineChart></ResponsiveContainer></div> : <div className="overview-empty">Benchmarks não informados</div>}<div className="benchmark-legend"><span><i style={{ background: COLORS[2] }} />CDI</span><span><i style={{ background: COLORS[0] }} />IFIX</span><span><i style={{ background: COLORS[1] }} />Ibovespa</span></div></article>
    <article className="overview-card ranking-card"><div className="overview-card-title">Destaques de rendimento<span>Com proventos</span></div><div className="ranking-group"><strong>Maiores rendimentos</strong>{leaders.map((asset) => <div key={asset.ticker}><b>{asset.ticker}</b><span>{privateValue(formatPercent(totalReturnPercent(asset)), hideValues)}</span></div>)}</div><div className="ranking-group ranking-loss"><strong>Menores rendimentos</strong>{laggards.map((asset) => <div key={asset.ticker}><b>{asset.ticker}</b><span>{privateValue(formatPercent(totalReturnPercent(asset)), hideValues)}</span></div>)}</div>{!ranked.length && <div className="overview-empty">Rentabilidade não informada</div>}</article>
  </div></section>
}

function OverviewDonut({ title, data, total, hideValues }: { title: string; data: { name: string; value: number }[]; total: number; hideValues: boolean }) {
  return <article className="overview-card"><div className="overview-card-title">{title}<span>{privateValue(formatCurrency(total), hideValues)}</span></div>{hideValues ? <div className="overview-empty">---</div> : data.length ? <div className="allocation-content"><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" innerRadius="62%" outerRadius="88%" paddingAngle={2} stroke="none">{data.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip formatter={(value) => formatCurrency(Number(value))} /></PieChart></ResponsiveContainer><span className="donut-total">{data.length}</span></div><div className="allocation-legend">{data.slice(0, 5).map((item, index) => <div key={item.name}><i style={{ background: COLORS[index % COLORS.length] }} /><span>{item.name}</span><strong>{formatPercent(total ? item.value / total : null)}</strong></div>)}</div></div> : <div className="overview-empty">Dados não informados</div>}</article>
}

function Modal({ state, config, persistConfig, close }: { state: ModalState; config: AppConfig; persistConfig: (config: AppConfig) => void; close: () => void }) {
  if (!state) return null
  const title = state.kind === 'settings' ? 'Configurações e alertas' : state.kind === 'facts' ? 'Fatos relevantes e eventos corporativos' : 'Portfólio de imóveis'
  const description = state.kind === 'settings' ? 'Personalize limites e alertas da carteira.' : state.kind === 'facts' ? 'Acompanhe comunicados e eventos corporativos do ativo.' : 'Indicadores agregados e imóveis que compõem o fundo.'
  return <Dialog.Root open onOpenChange={(open) => { if (!open) close() }}><Dialog.Portal><Dialog.Overlay className="modal-backdrop" /><Dialog.Content className={`modal-card ${state.kind === 'settings' ? 'settings-modal' : ''}`} aria-describedby="modal-description"><header className="modal-header"><div className="modal-heading-icon">{state.kind === 'settings' ? <SlidersHorizontal size={19} /> : state.kind === 'facts' ? <FileText size={19} /> : <Building2 size={19} />}</div><div><div className="modal-kicker">{state.asset && <><strong>{state.asset.ticker}</strong><span>{state.asset.nome ?? ''}</span></>}</div><Dialog.Title asChild><h2>{title}</h2></Dialog.Title><Dialog.Description asChild><p id="modal-description">{description}</p></Dialog.Description></div><Dialog.Close asChild><button className="icon-button modal-close" aria-label="Fechar modal"><X size={19} /></button></Dialog.Close></header>{state.kind === 'facts' && state.asset && <FactsModal asset={state.asset} />}{state.kind === 'properties' && state.asset && <PropertiesModal asset={state.asset} />}{state.kind === 'settings' && <SettingsModal config={config} persistConfig={persistConfig} close={close} />}</Dialog.Content></Dialog.Portal></Dialog.Root>
}

function FactsModal({ asset }: { asset: Asset }) {
  const [filter, setFilter] = useState('todos')
  const [search, setSearch] = useState('')
  const cutoff = new Date(); cutoff.setMonth(cutoff.getMonth() - 12)
  const facts = [...(asset.fatos_relevantes ?? [])].filter((fact) => {
    if (!isPending(fact) && fact.data && new Date(`${fact.data}T12:00:00`) < cutoff) return false
    if (filter === 'pendentes' && !isPending(fact)) return false
    if (filter === 'concluidos' && isPending(fact)) return false
    return `${fact.categoria} ${fact.resumo}`.toLowerCase().includes(search.toLowerCase())
  }).sort((a, b) => Number(isPending(b)) - Number(isPending(a)) || (b.data ?? '').localeCompare(a.data ?? ''))
  return <div className="modal-content facts-content"><div className="facts-toolbar"><div className="segmented"><button className={filter === 'todos' ? 'selected' : ''} onClick={() => setFilter('todos')}>Todos ({asset.fatos_relevantes?.length ?? 0})</button><button className={filter === 'pendentes' ? 'selected' : ''} onClick={() => setFilter('pendentes')}>Pendentes</button><button className={filter === 'concluidos' ? 'selected' : ''} onClick={() => setFilter('concluidos')}>Concluídos</button></div><label className="search-control"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar em comunicados..." /></label></div>{facts.length ? <div className="facts-list">{facts.map((fact, index) => { const category = categoryStyle(fact.categoria); return <article className={`fact-card ${isPending(fact) ? 'fact-pending' : ''}`} key={`${fact.data}-${index}`}><div className="fact-meta"><span className={`fact-category ${category.className}`}>{category.icon}{labelCategory(fact.categoria)}</span><span>Publicado em {formatDate(fact.data)}</span>{isPending(fact) ? <span className="fact-status pending-status"><AlertTriangle size={13} />{fact.status === 'em_andamento' ? 'Em andamento' : 'Pendente'} · prazo {formatDate(fact.data_votacao ?? fact.data_evento)}</span> : <span className="fact-status done-status"><Check size={13} />{fact.status ?? 'Concluído'}</span>}</div><h3>{labelCategory(fact.categoria)}</h3><p>{fact.resumo}</p><div className="fact-sources">{fact.fontes?.length ? fact.fontes.map((source, sourceIndex) => <a key={sourceIndex} href={source.url} target="_blank" rel="noreferrer"><FileText size={14} />{source.titulo ?? `Documento-fonte ${sourceIndex + 1}`}<ExternalLink size={13} /></a>) : <span className="muted">Fonte não informada</span>}</div></article>})}</div> : <div className="modal-empty">Nenhum fato relevante nos últimos 12 meses</div>}<div className="modal-footnote"><ShieldCheck size={14} />Os documentos originais são acessados pelos links das fontes.</div></div>
}

function PropertiesModal({ asset }: { asset: Asset }) {
  const [sort, setSort] = useState('participacao')
  const [filter, setFilter] = useState('todos')
  const properties = [...(asset.fii?.imoveis ?? [])].filter((property) => filter === 'todos' || (filter === property.uf || filter === property.tipo)).sort((a, b) => sort === 'vacancia' ? (b.vacancia ?? -1) - (a.vacancia ?? -1) : sort === 'uf' ? (a.uf ?? '').localeCompare(b.uf ?? '') : (b.participacao_receita_pct ?? -1) - (a.participacao_receita_pct ?? -1))
  const byState = Object.entries((asset.fii?.imoveis ?? []).reduce<Record<string, number>>((acc, property) => { const key = property.uf ?? 'N/I'; acc[key] = (acc[key] ?? 0) + (property.participacao_receita_pct ?? 0); return acc }, {})).map(([name, value]) => ({ name, value }))
  const byType = Object.entries((asset.fii?.imoveis ?? []).reduce<Record<string, number>>((acc, property) => { const key = property.tipo ?? 'Não informado'; acc[key] = (acc[key] ?? 0) + (property.participacao_receita_pct ?? 0); return acc }, {})).map(([name, value]) => ({ name, value }))
  const totalArea = (asset.fii?.imoveis ?? []).reduce((sum, property) => sum + (property.area_m2 ?? 0), 0)
  return <div className="modal-content property-content"><div className="property-kpis"><div><span>Vacância física</span><strong>{formatPercent(asset.fii?.vacancia_fisica)}</strong></div><div><span>Vacância financeira</span><strong>{formatPercent(asset.fii?.vacancia_financeira)}</strong></div><div><span>Área informada</span><strong>{formatNumber(totalArea, 0)} m²</strong></div><div><span>Imóveis</span><strong>{asset.fii?.imoveis?.length ?? 0}</strong></div></div>{properties.length ? <><div className="property-charts"><PropertyDonut title="Distribuição por UF" data={byState} /><PropertyDonut title="Distribuição por tipo" data={byType} /></div><div className="property-controls"><div className="segmented"><button className={filter === 'todos' ? 'selected' : ''} onClick={() => setFilter('todos')}>Todos ({asset.fii?.imoveis?.length ?? 0})</button>{[...new Set((asset.fii?.imoveis ?? []).map((property) => property.uf).filter(Boolean))].slice(0, 4).map((uf) => <button key={uf} className={filter === uf ? 'selected' : ''} onClick={() => setFilter(filter === uf ? 'todos' : uf!)}>{uf}</button>)}</div><div className="property-sort"><span>Ordenar por</span><RadixSelect value={sort} onChange={setSort} options={[['participacao', 'Maior participação na receita'], ['vacancia', 'Maior vacância'], ['uf', 'UF']]} /></div></div><div className="property-grid">{properties.map((property, index) => <article className="property-card" key={`${property.nome}-${index}`}>{property.foto_url ? <img src={property.foto_url} alt={property.nome ?? 'Imóvel do fundo'} onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.parentElement?.classList.add('property-image-error') }} /> : <div className="property-placeholder"><Building2 size={32} /><span>Foto não informada</span></div>}<div className="property-card-content"><div className="property-title"><h3>{property.nome ?? 'Imóvel sem nome'}</h3><span>{property.tipo ?? 'Tipo não informado'}</span></div><p>{[property.cidade, property.uf].filter(Boolean).join(', ') || 'Localização não informada'}</p><div className="property-stats"><span>Área<strong>{property.area_m2 == null ? '—' : `${formatNumber(property.area_m2, 0)} m²`}</strong></span><span>Ocupação<strong>{formatPercent(property.ocupacao)}</strong></span><span>Vacância<strong>{formatPercent(property.vacancia)}</strong></span></div><div className="revenue-share"><strong>{formatNumber(property.participacao_receita_pct, 1)}% da receita</strong>{property.fonte_url && <a href={property.fonte_url} target="_blank" rel="noreferrer"><ExternalLink size={13} />Fonte</a>}</div></div></article>)}</div></> : <div className="modal-empty">Imóveis não informados</div>}<div className="modal-footnote"><CircleHelp size={14} />Participação indica a parcela da receita do fundo atribuída ao imóvel.</div></div>
}
function PropertyDonut({ title, data }: { title: string; data: { name: string; value: number }[] }) {
  return <article className="property-chart"><strong>{title}</strong>{data.length ? <div className="property-chart-body"><div className="property-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" innerRadius="58%" outerRadius="88%" stroke="none">{data.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}</Pie></PieChart></ResponsiveContainer></div><div className="property-chart-legend">{data.slice(0, 4).map((item, index) => <div key={item.name}><i style={{ background: COLORS[index % COLORS.length] }} />{item.name}<strong>{formatPercent(item.value / 100, false)}</strong></div>)}</div></div> : <span className="muted">Sem dados para agrupar</span>}</article>
}
function RadixSelect({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <SelectPrimitive.Root value={value} onValueChange={onChange}><SelectPrimitive.Trigger className="radix-select-trigger" aria-label="Selecionar ordenação"><SelectPrimitive.Value /> <ChevronDown size={13} /></SelectPrimitive.Trigger><SelectPrimitive.Portal><SelectPrimitive.Content className="radix-select-content" position="popper"><SelectPrimitive.Viewport>{options.map(([key, label]) => <SelectPrimitive.Item className="radix-select-item" key={key} value={key}><SelectPrimitive.ItemText>{label}</SelectPrimitive.ItemText></SelectPrimitive.Item>)}</SelectPrimitive.Viewport></SelectPrimitive.Content></SelectPrimitive.Portal></SelectPrimitive.Root>
}

const alertGroups = [
  { title: 'Perda e desempenho', ids: ['AL01', 'AL02'] }, { title: 'Eventos corporativos e governança', ids: ['AL03', 'AL04'] }, { title: 'Valuation e oportunidades', ids: ['AL05', 'AL06'] }, { title: 'Risco e qualidade dos dados', ids: ['AL07', 'AL08'] },
]
const alertInfo: Record<string, { title: string; description: string; unit?: string }> = {
  AL01: { title: 'Perda grande sem proventos', description: 'Destaca ativos com desvalorização em relação ao preço médio.', unit: '%' },
  AL02: { title: 'Perda grande com proventos', description: 'Sinaliza prejuízo acumulado considerando os proventos recebidos.', unit: '%' },
  AL03: { title: 'Evento de ticker pendente', description: 'Avisa sobre eventos corporativos que podem alterar ou encerrar o ticker.' },
  AL04: { title: 'Votação em andamento', description: 'Destaca votações abertas e seus prazos.' },
  AL05: { title: 'P/VP abaixo do limite', description: 'Marca ativos negociados abaixo do limite patrimonial.', unit: 'x' },
  AL06: { title: 'DY acima do limite', description: 'Indica um dividend yield acima do limite configurado.', unit: '%' },
  AL07: { title: 'Risco de deslistagem', description: 'Destaca ativos com preço abaixo do limite definido.', unit: 'R$' },
  AL08: { title: 'Dados desatualizados', description: 'Avisa quando a data de geração do JSON excede o limite.', unit: 'dias' },
}
function SettingsModal({ config, persistConfig, close }: { config: AppConfig; persistConfig: (config: AppConfig) => void; close: () => void }) {
  const [draft, setDraft] = useState(config)
  const [validation, setValidation] = useState('')
  const updateAlert = (id: string, update: Partial<AlertConfig>) => setDraft({ ...draft, alerts: { ...draft.alerts, [id]: { ...draft.alerts[id], ...update } } })
  const save = () => {
    const thresholdIds = ['AL01', 'AL02', 'AL05', 'AL06', 'AL07', 'AL08']
    const invalid = thresholdIds.find((id) => draft.alerts[id].threshold == null || !Number.isFinite(draft.alerts[id].threshold) || draft.alerts[id].threshold! < 0)
    if (invalid) { setDraft({ ...draft, alerts: { ...draft.alerts, [invalid]: { ...draft.alerts[invalid], threshold: config.alerts[invalid].threshold } } }); setValidation('O limite vazio ou negativo não foi aplicado; o valor anterior foi mantido.'); return }
    persistConfig(draft); close()
  }
  return <div className="modal-content settings-content">{alertGroups.map((group) => <section className="settings-group" key={group.title}><h3>{group.title}</h3>{group.ids.map((id) => <div className="setting-row" key={id}><span className="alert-id">{id}</span><div className="setting-copy"><strong>{alertInfo[id].title}</strong><p>{alertInfo[id].description}</p></div>{alertInfo[id].unit && <label className="threshold-input"><span>{id === 'AL05' ? 'P/VP <' : id === 'AL06' ? 'DY >' : 'Limite'}</span><input type="number" min="0" step={id === 'AL05' || id === 'AL06' ? '0.01' : '1'} value={draft.alerts[id].threshold ?? ''} onChange={(event) => updateAlert(id, { threshold: event.target.value === '' ? undefined : Number(event.target.value) })} /><em>{alertInfo[id].unit}</em></label>}<SwitchPrimitive.Root className={`switch ${draft.alerts[id].enabled ? 'switch-on' : ''}`} checked={draft.alerts[id].enabled} onCheckedChange={(enabled) => updateAlert(id, { enabled })} aria-label={`Ativar ${alertInfo[id].title}`}><SwitchPrimitive.Thumb className="switch-thumb" /></SwitchPrimitive.Root></div>)}</section>)}{validation && <div className="alert error-alert"><AlertTriangle size={15} />{validation}</div>}<div className="settings-actions"><button className="button button-quiet" onClick={() => setDraft(defaultConfig)}>Restaurar padrões</button><div><button className="button button-outline" onClick={close}>Cancelar</button><button className="button button-primary" onClick={save}><Check size={15} />Salvar alterações</button></div></div></div>
}

export default App
