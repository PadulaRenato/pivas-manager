import React, { useState, useEffect } from 'react'
import {
  Building2,
  Users,
  Wrench,
  FileSpreadsheet,
  Megaphone,
  PackageOpen,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react'
import { CustosFixosConfig, CustomCostItem } from '../types'
import { calculateFixedCostsSummary, formatBRL } from '../utils/pricing'
import { saveCustosFixos } from '../services/atelierService'

interface CustosFixosPageProps {
  config: CustosFixosConfig
  onUpdateConfig: (next: CustosFixosConfig) => void
}

interface CostSectionCardProps {
  title: string
  description: string
  icon: React.ReactNode
  iconBg: string
  items: CustomCostItem[]
  addButtonLabel: string
  quickChips: string[]
  notice?: string
  emptyText?: string
  onAddItem: (presetLabel?: string) => void
  onChangeItem: (id: string, field: 'descricao' | 'valor', value: string | number) => void
  onRemoveItem: (id: string) => void
}

const CostSectionCard: React.FC<CostSectionCardProps> = ({
  title,
  description,
  icon,
  iconBg,
  items,
  addButtonLabel,
  quickChips,
  notice,
  emptyText = 'Nenhum item cadastrado.',
  onAddItem,
  onChangeItem,
  onRemoveItem,
}) => (
  <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
    <div className="flex items-start gap-3">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-bold text-stone-900">{title}</h3>
        <p className="text-xs text-stone-500 mt-0.5">{description}</p>
      </div>
    </div>

    {notice && (
      <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs text-amber-900">
        {notice}
      </div>
    )}

    {items.length === 0 ? (
      <div className="border border-dashed border-stone-200 rounded-xl py-4 px-4 text-center text-xs text-stone-400">
        {emptyText}
      </div>
    ) : (
      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-1 sm:grid-cols-[1fr_220px_auto] gap-3 items-end p-3 rounded-xl border border-stone-200/80 bg-[#FAFAFA]"
          >
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                Descrição
              </label>
              <input
                type="text"
                value={item.descricao}
                onChange={(e) => onChangeItem(item.id, 'descricao', e.target.value)}
                placeholder="Ex.: Descrição do custo"
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                Valor mensal
              </label>
              <div className="flex items-center bg-white border border-stone-200 rounded-xl px-3 py-2 focus-within:border-brand-600">
                <span className="text-xs font-semibold text-stone-400 mr-2">R$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.valor || ''}
                  onChange={(e) => onChangeItem(item.id, 'valor', Number(e.target.value) || 0)}
                  placeholder="0,00"
                  className="w-full text-xs sm:text-sm text-stone-900 bg-transparent focus:outline-none"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRemoveItem(item.id)}
              aria-label={`Remover ${item.descricao}`}
              className="p-2.5 rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors justify-self-end"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    )}

    <div className="flex flex-wrap items-center gap-2 pt-1">
      <button
        type="button"
        onClick={() => onAddItem()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{addButtonLabel}</span>
      </button>

      {quickChips.map((chip) => (
        <button
          key={chip}
          type="button"
          onClick={() => onAddItem(chip)}
          className="px-3 py-1.5 rounded-full bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold transition-colors"
        >
          + {chip}
        </button>
      ))}
    </div>
  </section>
)

type ListSectionKey =
  | 'instalacoesExtras'
  | 'pessoas'
  | 'servicos'
  | 'contabilidade'
  | 'marketing'
  | 'consumiveis'

export const CustosFixosPage: React.FC<CustosFixosPageProps> = ({ config, onUpdateConfig }) => {
  const [form, setForm] = useState<CustosFixosConfig>(config)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  useEffect(() => {
    setForm(config)
  }, [config])

  const summary = calculateFixedCostsSummary(form)

  const addItem = (key: ListSectionKey, presetLabel = '') => {
    const newItem: CustomCostItem = {
      id: `cost-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      descricao: presetLabel,
      valor: 0,
    }
    setForm((prev) => ({
      ...prev,
      [key]: [...prev[key], newItem],
    }))
  }

  const updateItem = (
    key: ListSectionKey,
    id: string,
    field: 'descricao' | 'valor',
    value: string | number
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }))
  }

  const removeItem = (key: ListSectionKey, id: string) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].filter((item) => item.id !== id),
    }))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavedNotice(null)
    try {
      const res = await saveCustosFixos(form)
      onUpdateConfig(form)
      setSavedNotice(
        res.synced
          ? 'Custos fixos salvos e sincronizados na nuvem!'
          : 'Custos fixos salvos localmente no navegador.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-5xl">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">Custos Fixos</h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
          Cadastre os custos mensais do seu ateliê e acompanhe o custo por hora calculado automaticamente.
        </p>
      </div>

      {/* Instalações */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-900">Instalações</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Custos mensais fixos do espaço. Valores zerados são permitidos. Use “Adicionar instalação” para custos como IPTU, condomínio ou segurança.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(
            [
              { key: 'aluguel', label: 'Aluguel' },
              { key: 'energia', label: 'Energia' },
              { key: 'agua', label: 'Água' },
              { key: 'gas', label: 'Gás' },
            ] as const
          ).map((field) => (
            <div key={field.key}>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                {field.label}
              </label>
              <div className="flex items-center bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 focus-within:border-brand-600">
                <span className="text-xs font-semibold text-stone-400 mr-2">R$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form[field.key] || 0}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      [field.key]: Number(e.target.value) || 0,
                    }))
                  }
                  placeholder="0,00"
                  className="w-full text-sm text-stone-900 bg-transparent focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        {form.instalacoesExtras.length === 0 ? (
          <div className="border border-dashed border-stone-200 rounded-xl py-4 px-4 text-center text-xs text-stone-400">
            Nenhuma instalação adicional cadastrada.
          </div>
        ) : (
          <div className="space-y-2.5">
            {form.instalacoesExtras.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 sm:grid-cols-[1fr_220px_auto] gap-3 items-end p-3 rounded-xl border border-stone-200/80 bg-[#FAFAFA]"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Descrição
                  </label>
                  <input
                    type="text"
                    value={item.descricao}
                    onChange={(e) =>
                      updateItem('instalacoesExtras', item.id, 'descricao', e.target.value)
                    }
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Valor mensal
                  </label>
                  <div className="flex items-center bg-white border border-stone-200 rounded-xl px-3 py-2 focus-within:border-brand-600">
                    <span className="text-xs font-semibold text-stone-400 mr-2">R$</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.valor || ''}
                      onChange={(e) =>
                        updateItem(
                          'instalacoesExtras',
                          item.id,
                          'valor',
                          Number(e.target.value) || 0
                        )
                      }
                      className="w-full text-xs sm:text-sm text-stone-900 bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem('instalacoesExtras', item.id)}
                  className="p-2.5 rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors justify-self-end"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => addItem('instalacoesExtras')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar instalação</span>
          </button>
          {['IPTU', 'Condomínio', 'Segurança'].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => addItem('instalacoesExtras', chip)}
              className="px-3 py-1.5 rounded-full bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold transition-colors"
            >
              + {chip}
            </button>
          ))}
        </div>
      </section>

      {/* Pessoas */}
      <CostSectionCard
        title="Pessoas"
        description="Salários, pró-labore e ajudantes. Adicione quantos itens precisar."
        icon={<Users className="w-5 h-5" />}
        iconBg="bg-brand-50 text-brand-700"
        items={form.pessoas}
        addButtonLabel="Adicionar item"
        quickChips={[
          'Auxiliar de cozinha',
          'Entregador',
          'Atendente',
          'Provisão de 13º e férias',
        ]}
        onAddItem={(preset) => addItem('pessoas', preset)}
        onChangeItem={(id, field, val) => updateItem('pessoas', id, field, val)}
        onRemoveItem={(id) => removeItem('pessoas', id)}
      />

      {/* Serviços */}
      <CostSectionCard
        title="Serviços"
        description="Limpeza, internet, software e demais serviços mensais."
        icon={<Wrench className="w-5 h-5" />}
        iconBg="bg-amber-50 text-amber-600"
        items={form.servicos}
        addButtonLabel="Adicionar item"
        quickChips={['Internet', 'Celular', 'Dedetização', 'Software']}
        onAddItem={(preset) => addItem('servicos', preset)}
        onChangeItem={(id, field, val) => updateItem('servicos', id, field, val)}
        onRemoveItem={(id) => removeItem('servicos', id)}
      />

      {/* Contabilidade */}
      <CostSectionCard
        title="Contabilidade"
        description="Contador, guias e taxas fixas do negócio"
        icon={<FileSpreadsheet className="w-5 h-5" />}
        iconBg="bg-purple-50 text-purple-600"
        notice="Taxas de cartão, aplicativo e impostos cobrados em cada venda não entram aqui."
        items={form.contabilidade}
        addButtonLabel="Adicionar item"
        quickChips={[
          'Contador',
          'Alvará',
          'Guia DAS (MEI)',
          'Licença sanitária',
          'Taxas da prefeitura',
        ]}
        onAddItem={(preset) => addItem('contabilidade', preset)}
        onChangeItem={(id, field, val) => updateItem('contabilidade', id, field, val)}
        onRemoveItem={(id) => removeItem('contabilidade', id)}
      />

      {/* Marketing */}
      <CostSectionCard
        title="Marketing"
        description="Anúncios, parcerias, site e ferramentas de divulgação."
        icon={<Megaphone className="w-5 h-5" />}
        iconBg="bg-pink-50 text-pink-600"
        items={form.marketing}
        addButtonLabel="Adicionar item"
        quickChips={['Tráfego pago', 'Parcerias', 'Site e domínio', 'Canva', 'WhatsApp', 'Fotos']}
        onAddItem={(preset) => addItem('marketing', preset)}
        onChangeItem={(id, field, val) => updateItem('marketing', id, field, val)}
        onRemoveItem={(id) => removeItem('marketing', id)}
      />

      {/* Consumíveis */}
      <CostSectionCard
        title="Consumíveis"
        description="Itens de consumo recorrente do ateliê: descartáveis, higiene, papelaria."
        icon={<PackageOpen className="w-5 h-5" />}
        iconBg="bg-teal-50 text-teal-600"
        items={form.consumiveis}
        addButtonLabel="Adicionar item"
        quickChips={['Produtos de limpeza', 'Luvas e toucas', 'Descartáveis']}
        onAddItem={(preset) => addItem('consumiveis', preset)}
        onChangeItem={(id, field, val) => updateItem('consumiveis', id, field, val)}
        onRemoveItem={(id) => removeItem('consumiveis', id)}
      />

      {/* Horas Trabalhadas */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-900">Horas Trabalhadas</h3>
            <p className="text-xs text-stone-500 mt-0.5">Base de rateio do custo operacional.</p>
          </div>
        </div>

        <div className="max-w-sm space-y-1">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700">
            <span>
              Horas trabalhadas no mês <span className="text-red-500">*</span>
            </span>
            <span title="Total de horas dedicadas à produção no mês">
              <HelpCircle className="w-3.5 h-3.5 text-stone-400" />
            </span>
          </label>
          <p className="text-[11px] text-stone-500">Deve ser maior que zero.</p>
          <input
            type="number"
            min="0"
            step="1"
            value={form.horasTrabalhadas || ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                horasTrabalhadas: Number(e.target.value) || 0,
              }))
            }
            placeholder="Ex.: 160"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-brand-600"
          />
        </div>
      </section>

      {/* Resultado */}
      <section
        aria-label="Resultado"
        className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div>
          <h3 className="text-sm font-bold text-stone-900">Resultado</h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Calculado automaticamente - não editável.
          </p>
          <p className="text-xs text-stone-500">
            Estes custos são distribuídos, pelas horas trabalhadas, no preço das suas receitas.
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/70">
            <dt className="text-xs font-semibold text-stone-500">Custo mensal total</dt>
            <dd className="text-xl font-extrabold text-stone-900 mt-1">
              {formatBRL(summary.totalMensal)}
            </dd>
          </div>
          <div className="p-4 rounded-xl bg-brand-50/60 border border-brand-200/70">
            <dt className="text-xs font-semibold text-brand-800">Custo Hora</dt>
            <dd className="text-xl font-extrabold text-brand-700 mt-1">
              {formatBRL(summary.custoHora)}
            </dd>
          </div>
        </dl>
      </section>

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 text-xs font-bold text-brand-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-brand-600" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition-colors"
        >
          {saving ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
