'use client';

import { KeyRound, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/modules/i18n';
import { PersonalApiKeyReveal } from './personal-api-key-reveal';

export interface PersonalApiKeySectionProps {
  hasPersonalApiKey: boolean;
  personalApiKeyPrefix: string | null;
  generatedApiKey: string | null;
  isGenerating: boolean;
  isRevoking: boolean;
  onGenerate: () => void;
  onRevoke: () => void;
}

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
  const isKeyConfigured = hasPersonalApiKey || Boolean(generatedApiKey);
  const isBusy = isGenerating || isRevoking;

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

      {generatedApiKey && <PersonalApiKeyReveal apiKey={generatedApiKey} />}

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
