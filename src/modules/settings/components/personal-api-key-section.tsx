'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, KeyRound, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/modules/i18n';

export interface PersonalApiKeySectionProps {
  hasPersonalApiKey: boolean;
  personalApiKeyPrefix: string | null;
  generatedApiKey: string | null;
  isGenerating: boolean;
  isRevoking: boolean;
  onGenerate: () => void;
  onRevoke: () => void;
}

const COPY_FEEDBACK_DURATION_MS = 2000;

export function PersonalApiKeySection({
  hasPersonalApiKey,
  personalApiKeyPrefix,
  generatedApiKey,
  isGenerating,
  isRevoking,
  onGenerate,
  onRevoke
}: PersonalApiKeySectionProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCopied(false);
  }, [generatedApiKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const isKeyConfigured = hasPersonalApiKey || Boolean(generatedApiKey);
  const isBusy = isGenerating || isRevoking;

  const handleCopy = async () => {
    if (!generatedApiKey) return;
    try {
      await navigator.clipboard.writeText(generatedApiKey);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div
      id="personal-api-key-section"
      className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <KeyRound className="w-4 h-4 text-brand shrink-0" />
          <h4 className="font-heading font-semibold text-xs text-text truncate">
            {t('settings.personalApiTitle')}
          </h4>
        </div>
        <span
          className={cn(
            'text-[10px] font-mono flex items-center gap-1 shrink-0',
            isKeyConfigured ? 'text-status-strong' : 'text-text-dim'
          )}
        >
          <span
            className={cn(
              'w-1.5 h-1.5 rounded-full',
              isKeyConfigured ? 'bg-status-strong' : 'bg-text-dim'
            )}
          />
          {isKeyConfigured ? t('settings.personalApiStatusActive') : t('settings.personalApiStatusNone')}
        </span>
      </div>

      <p className="text-xs text-text-dim leading-relaxed">{t('settings.personalApiDesc')}</p>

      {generatedApiKey && (
        <div
          id="personal-api-key-reveal"
          className="space-y-2.5 p-3 rounded-xl border border-brand/40 bg-brand/5"
        >
          <div className="flex items-start gap-2 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{t('settings.personalApiOnceWarning')}</span>
          </div>
          <div className="flex items-center gap-2">
            <code
              id="personal-api-key-value"
              className="flex-1 px-3 py-2 rounded-lg border border-border bg-bg text-text text-xs font-mono break-all select-all"
            >
              {generatedApiKey}
            </code>
            <Button
              type="button"
              id="btn-copy-personal-api-key"
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="shrink-0 gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-status-strong" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t('settings.personalApiCopied') : t('settings.personalApiCopy')}</span>
            </Button>
          </div>
        </div>
      )}

      {!generatedApiKey && hasPersonalApiKey && personalApiKeyPrefix && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-border bg-bg">
          <code id="personal-api-key-prefix" className="text-xs font-mono text-text-muted">
            {personalApiKeyPrefix}
          </code>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {!isKeyConfigured ? (
          <Button
            type="button"
            id="btn-generate-personal-api-key"
            size="sm"
            disabled={isBusy}
            isLoading={isGenerating}
            onClick={onGenerate}
            className="gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{t('settings.personalApiGenerate')}</span>
          </Button>
        ) : (
          <>
            <Button
              type="button"
              id="btn-regenerate-personal-api-key"
              variant="outline"
              size="sm"
              disabled={isBusy}
              isLoading={isGenerating}
              onClick={onGenerate}
              className="gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('settings.personalApiRegenerate')}</span>
            </Button>
            <Button
              type="button"
              id="btn-revoke-personal-api-key"
              variant="outline"
              size="sm"
              disabled={isBusy}
              isLoading={isRevoking}
              onClick={onRevoke}
              className="gap-1.5 text-rose-500 hover:text-rose-600 hover:border-rose-500/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('settings.personalApiRevoke')}</span>
            </Button>
          </>
        )}
      </div>

      <p className="text-[11px] font-mono text-text-dim break-words">
        {t('settings.personalApiUsageHint')}
      </p>
    </div>
  );
}
