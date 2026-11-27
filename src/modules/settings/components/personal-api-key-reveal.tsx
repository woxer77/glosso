'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/modules/i18n';

export interface PersonalApiKeyRevealProps {
  apiKey: string;
}

const COPY_FEEDBACK_DURATION_MS = 2000;

export function PersonalApiKeyReveal({ apiKey }: PersonalApiKeyRevealProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCopied(false);
  }, [apiKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS);
    } catch {
      toast.error(t('settings.personalApiCopyFailed'));
    }
  };

  return (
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
          {apiKey}
        </code>
        <Button
          type="button"
          id="btn-copy-personal-api-key"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="shrink-0 gap-1.5"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-status-strong" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copied ? t('settings.personalApiCopied') : t('settings.personalApiCopy')}</span>
        </Button>
      </div>
    </div>
  );
}
