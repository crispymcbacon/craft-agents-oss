/**
 * ApiKeyInput - Reusable API key entry form control
 *
 * Renders a password input for the API key, a preset selector for Base URL,
 * and an optional Model override field.
 *
 * Does NOT include layout wrappers or action buttons — the parent
 * controls placement via the form ID ("api-key-form") for submit binding.
 *
 * Used in: Onboarding CredentialsStep, Settings API dialog
 */

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  StyledDropdownMenuContent,
  StyledDropdownMenuItem,
} from "@/components/ui/styled-dropdown"
import { cn } from "@/lib/utils"
import { Check, ChevronDown, Eye, EyeOff } from "lucide-react"

export type ApiKeyStatus = 'idle' | 'validating' | 'success' | 'error'

export interface ApiKeySubmitData {
  apiKey: string
  baseUrl?: string
  customModel?: string
  customModels?: string[]
  customModelDefault?: string
}

export interface ApiKeyInputProps {
  /** Current validation status */
  status: ApiKeyStatus
  /** Error message to display when status is 'error' */
  errorMessage?: string
  /** Called when the form is submitted with the key and optional endpoint config */
  onSubmit: (data: ApiKeySubmitData) => void
  /** Form ID for external submit button binding (default: "api-key-form") */
  formId?: string
  /** Disable the input (e.g. during validation) */
  disabled?: boolean
}

type PresetKey = 'anthropic' | 'openrouter' | 'vercel' | 'ollama' | 'custom'

interface Preset {
  key: PresetKey
  label: string
  url: string
}

const PRESETS: Preset[] = [
  { key: 'anthropic', label: 'Anthropic', url: 'https://api.anthropic.com' },
  { key: 'openrouter', label: 'OpenRouter', url: 'https://openrouter.ai/api' },
  { key: 'vercel', label: 'Vercel AI Gateway', url: 'https://ai-gateway.vercel.sh' },
  { key: 'ollama', label: 'Ollama', url: 'http://localhost:11434' },
  { key: 'custom', label: 'Custom', url: '' },
]

function getPresetForUrl(url: string): PresetKey {
  const match = PRESETS.find(p => p.key !== 'custom' && p.url === url)
  return match?.key ?? 'custom'
}

export function ApiKeyInput({
  status,
  errorMessage,
  onSubmit,
  formId = "api-key-form",
  disabled,
}: ApiKeyInputProps) {
  const [apiKey, setApiKey] = useState('')
  const [showValue, setShowValue] = useState(false)
  const [baseUrl, setBaseUrl] = useState(PRESETS[0].url)
  const [activePreset, setActivePreset] = useState<PresetKey>('anthropic')
  const [customModels, setCustomModels] = useState<string[]>([''])
  const [customModelDefault, setCustomModelDefault] = useState('')

  const isDisabled = disabled || status === 'validating'

  const syncDefaultModel = (models: string[], currentDefault: string) => {
    const cleaned = models.map((model) => model.trim()).filter(Boolean)
    if (cleaned.length === 0) return ''
    if (currentDefault && cleaned.includes(currentDefault)) return currentDefault
    return cleaned[0]
  }

  const handlePresetSelect = (preset: Preset) => {
    setActivePreset(preset.key)
    if (preset.key === 'custom') {
      setBaseUrl('')
    } else {
      setBaseUrl(preset.url)
    }
    // Pre-fill recommended model for Ollama; clear for all others
    // (Anthropic hides the field entirely, others default to Claude model IDs when empty)
    if (preset.key === 'ollama') {
      setCustomModels(['qwen3-coder'])
      setCustomModelDefault('qwen3-coder')
    } else {
      setCustomModels([''])
      setCustomModelDefault('')
    }
  }

  const handleBaseUrlChange = (value: string) => {
    setBaseUrl(value)
    setActivePreset(getPresetForUrl(value))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Always call onSubmit — the hook decides whether an empty key is valid
    // (custom endpoints like Ollama don't require API keys)
    const effectiveBaseUrl = baseUrl.trim()
    const isDefault = effectiveBaseUrl === PRESETS[0].url || !effectiveBaseUrl
    const cleanedModels = customModels.map((model) => model.trim()).filter(Boolean)
    const resolvedDefault = syncDefaultModel(cleanedModels, customModelDefault)
    onSubmit({
      apiKey: apiKey.trim(),
      baseUrl: isDefault ? undefined : effectiveBaseUrl,
      customModel: resolvedDefault || undefined,
      customModels: cleanedModels.length > 0 ? cleanedModels : undefined,
      customModelDefault: resolvedDefault || undefined,
    })
  }

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-6">
      {/* API Key */}
      <div className="space-y-2">
        <Label htmlFor="api-key">API Key</Label>
        <div className={cn(
          "relative rounded-md shadow-minimal transition-colors",
          "bg-foreground-2 focus-within:bg-background"
        )}>
          <Input
            id="api-key"
            type={showValue ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-ant-..."
            className={cn(
              "pr-10 border-0 bg-transparent shadow-none",
              status === 'error' && "focus-visible:ring-destructive"
            )}
            disabled={isDisabled}
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShowValue(!showValue)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            tabIndex={-1}
          >
            {showValue ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
      </div>

      {/* Base URL with Preset Dropdown */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="base-url">Base URL</Label>
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={isDisabled}
              className="flex h-6 items-center gap-1 rounded-[6px] bg-background shadow-minimal pl-2.5 pr-2 text-[12px] font-medium text-foreground/50 hover:bg-foreground/5 hover:text-foreground focus:outline-none"
            >
              {PRESETS.find(p => p.key === activePreset)?.label}
              <ChevronDown className="size-2.5 opacity-50" />
            </DropdownMenuTrigger>
            <StyledDropdownMenuContent align="end" className="z-floating-menu">
              {PRESETS.map((preset) => (
                <StyledDropdownMenuItem
                  key={preset.key}
                  onClick={() => handlePresetSelect(preset)}
                  className="justify-between"
                >
                  {preset.label}
                  <Check className={cn("size-3", activePreset === preset.key ? "opacity-100" : "opacity-0")} />
                </StyledDropdownMenuItem>
              ))}
            </StyledDropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className={cn(
          "rounded-md shadow-minimal transition-colors",
          "bg-foreground-2 focus-within:bg-background"
        )}>
          <Input
            id="base-url"
            type="text"
            value={baseUrl}
            onChange={(e) => handleBaseUrlChange(e.target.value)}
            placeholder="https://your-api-endpoint.com"
            className="border-0 bg-transparent shadow-none"
            disabled={isDisabled}
          />
        </div>
      </div>

      {/* Custom Models (optional) — hidden for Anthropic since it uses its own model routing */}
      {activePreset !== 'anthropic' && (
        <div className="space-y-2">
          <Label htmlFor="custom-model" className="text-muted-foreground font-normal">
            Models <span className="text-foreground/30">· optional</span>
          </Label>
          <div className="space-y-2">
            {customModels.map((model, index) => {
              const isDefault = model.trim() && model.trim() === customModelDefault
              return (
                <div key={`model-${index}`} className="flex items-center gap-2">
                  <button
                    type="button"
                    className={cn(
                      "h-6 w-6 rounded-full border border-foreground/10 text-xs",
                      isDefault ? "bg-foreground text-background" : "text-muted-foreground"
                    )}
                    onClick={() => {
                      const trimmed = model.trim()
                      if (trimmed) setCustomModelDefault(trimmed)
                    }}
                    title="Set as default"
                    disabled={isDisabled || !model.trim()}
                  >
                    {isDefault ? '✓' : '•'}
                  </button>
                  <div className={cn(
                    "flex-1 rounded-md shadow-minimal transition-colors",
                    "bg-foreground-2 focus-within:bg-background"
                  )}>
                    <Input
                      id={index === 0 ? 'custom-model' : undefined}
                      type="text"
                      value={model}
                      onChange={(e) => {
                        const next = [...customModels]
                        next[index] = e.target.value
                        setCustomModels(next)
                        setCustomModelDefault(syncDefaultModel(next, customModelDefault))
                      }}
                      placeholder="e.g. openai/gpt-5, qwen3-coder"
                      className="border-0 bg-transparent shadow-none"
                      disabled={isDisabled}
                    />
                  </div>
                  {customModels.length > 1 && (
                    <button
                      type="button"
                      className="h-7 px-2 text-xs rounded-md bg-background shadow-minimal text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        const next = customModels.filter((_, idx) => idx !== index)
                        setCustomModels(next.length > 0 ? next : [''])
                        setCustomModelDefault(syncDefaultModel(next, customModelDefault))
                      }}
                      disabled={isDisabled}
                    >
                      Remove
                    </button>
                  )}
                </div>
              )
            })}
            <div>
              <button
                type="button"
                className="h-7 px-2 text-xs rounded-md bg-background shadow-minimal text-muted-foreground hover:text-foreground"
                onClick={() => setCustomModels([...customModels, ''])}
                disabled={isDisabled}
              >
                Add model
              </button>
            </div>
          </div>
          {/* Contextual help links for providers that need model format guidance */}
          {activePreset === 'openrouter' && (
            <p className="text-xs text-foreground/30">
              Leave empty for Claude models. Only set for non-Claude models.
              <br />
              Format: <code className="text-foreground/40">provider/model-name</code>.{' '}
              <a href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer" className="text-foreground/50 underline hover:text-foreground/70">
                Browse models
              </a>
            </p>
          )}
          {activePreset === 'vercel' && (
            <p className="text-xs text-foreground/30">
              Leave empty for Claude models. Only set for non-Claude models.
              <br />
              Format: <code className="text-foreground/40">provider/model-name</code>.{' '}
              <a href="https://vercel.com/docs/ai-gateway" target="_blank" rel="noopener noreferrer" className="text-foreground/50 underline hover:text-foreground/70">
                View supported models
              </a>
            </p>
          )}
          {activePreset === 'ollama' && (
            <p className="text-xs text-foreground/30">
              Use any model pulled via <code className="text-foreground/40">ollama pull</code>. No API key required.
            </p>
          )}
          {(activePreset === 'custom' || !activePreset) && (
            <p className="text-xs text-foreground/30">
              Defaults to Anthropic model names (Opus, Sonnet, Haiku) when empty
            </p>
          )}
        </div>
      )}

      {/* Error message */}
      {status === 'error' && errorMessage && (
        <p className="text-sm text-destructive">{errorMessage}</p>
      )}
    </form>
  )
}
