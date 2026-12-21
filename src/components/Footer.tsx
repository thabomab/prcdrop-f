import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { openStoreRequestModal } = useApp();

  return (
    <footer className="border-t border-[#E5E7EB] dark:border-[#27272A] mt-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-2 text-xs text-[#64748B] dark:text-[#A1A1AA]">
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          <span className="font-mono text-[#0F172A] dark:text-[#F4F4F5]">prcdrop.me</span>
          <span aria-hidden="true">·</span>
          <Link
            to="/dashboard"
            className="hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors whitespace-nowrap"
          >
            Status
          </Link>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => openStoreRequestModal()}
            className="hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors cursor-pointer whitespace-nowrap"
          >
            Request a Store
          </button>
        </div>

        <a
          href="mailto:alerts@mail.prcdrop.me"
          className="font-mono hover:text-[#0F172A] dark:hover:text-[#F4F4F5] transition-colors whitespace-nowrap"
        >
          alerts@mail.prcdrop.me
        </a>
      </div>
    </footer>
  );
}
