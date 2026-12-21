import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { extractDomain, isValidEmail } from '../lib/format';
import { submitStoreSupportRequest } from '../services/api';

export function StoreRequestModal() {
  const { storeModalOpen, storeModalPrefill, closeStoreRequestModal, activeEmail, notify } = useApp();

  const [urlOrDomain, setUrlOrDomain] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedDomain, setSubmittedDomain] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!storeModalOpen) return;
    setUrlOrDomain(storeModalPrefill.url || storeModalPrefill.domain || '');
    setEmail(activeEmail || '');
    setNote('');
    setSubmittedDomain(null);
    setFormError(null);
  }, [storeModalOpen, storeModalPrefill, activeEmail]);

  useEffect(() => {
    if (!storeModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeStoreRequestModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [storeModalOpen, closeStoreRequestModal]);

  if (!storeModalOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const raw = urlOrDomain.trim();
    if (!raw) {
      setFormError('Enter the store URL or domain you would like us to add.');
      return;
    }

    if (email.trim() && !isValidEmail(email.trim())) {
      setFormError('Enter a valid email address or leave it blank.');
      return;
    }

    const domain =
      extractDomain(raw.startsWith('http') ? raw : `https://${raw}`) ||
      raw.toLowerCase().replace(/^www\./, '').split('/')[0];

    setSubmitting(true);
    try {
      await submitStoreSupportRequest({
        url: raw,
        domain,
        email: email.trim() || undefined,
        note: note.trim() || undefined,
      });
      setSubmittedDomain(domain);
      notify(`Store request logged for ${domain}.`, { tone: 'success' });
    } catch {
      setFormError('Could not save your request right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeStoreRequestModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="store-request-title"
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[#0F172A] dark:text-[#F4F4F5] shadow-xl p-6 animate-slide-up"
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id="store-request-title" className="text-base font-semibold tracking-tight">
              Request store support
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] mt-1">
              We prioritize new retailers based on demand.
            </p>
          </div>
          <button
            type="button"
            onClick={closeStoreRequestModal}
            aria-label="Close modal"
            className="p-1.5 -mr-1.5 -mt-1.5 rounded-lg text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.8} />
          </button>
        </div>

        {submittedDomain ? (
          <div className="py-4 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" strokeWidth={1.9} />
              <div className="space-y-1">
                <p className="text-sm font-medium">Request received</p>
                <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] leading-relaxed">
                  We have logged <span className="font-mono text-[#0F172A] dark:text-[#F4F4F5]">{submittedDomain}</span>{' '}
                  for upcoming scraper selector support.
                  {email.trim() ? ` We will let you know at ${email.trim()}.` : ''}
                </p>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={closeStoreRequestModal}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] hover:opacity-90 transition-opacity cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="store-req-url"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] mb-1.5"
              >
                Product URL or domain
              </label>
              <input
                id="store-req-url"
                type="text"
                value={urlOrDomain}
                onChange={(e) => setUrlOrDomain(e.target.value)}
                placeholder="https://www.evetech.co.za/..."
                autoFocus
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm font-mono text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-[#F4F4F5]/20"
              />
            </div>

            <div>
              <label
                htmlFor="store-req-email"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] mb-1.5"
              >
                Email <span className="font-normal text-[#64748B] dark:text-[#A1A1AA]">(optional)</span>
              </label>
              <input
                id="store-req-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-[#F4F4F5]/20"
              />
            </div>

            <div>
              <label
                htmlFor="store-req-note"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F4F4F5] mb-1.5"
              >
                Note <span className="font-normal text-[#64748B] dark:text-[#A1A1AA]">(optional)</span>
              </label>
              <textarea
                id="store-req-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Anything helpful about the product category or currency"
                className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#09090B] text-sm text-[#0F172A] dark:text-[#F4F4F5] placeholder:text-[#94A3B8] dark:placeholder:text-[#52525B] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 dark:focus:ring-[#F4F4F5]/20 resize-none"
              />
            </div>

            {formError && (
              <p className="text-xs text-[#EF4444]" role="alert">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeStoreRequestModal}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F172A] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#0F172A] dark:bg-[#F4F4F5] text-white dark:text-[#09090B] hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Submit request</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
