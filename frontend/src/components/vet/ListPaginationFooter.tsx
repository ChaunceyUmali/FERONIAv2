import { ChevronLeft, ChevronRight } from 'lucide-react'

interface ListPaginationFooterProps {
  totalItems: number
  currentPage: number
  pageSize: number
  itemLabel: string
  ariaLabel: string
  onPageChange: (page: number) => void
  className?: string
}

function getVisiblePages(totalPages: number, safePage: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1)
  }

  const pages: Array<number | 'ellipsis'> = [1]
  const start = Math.max(2, safePage - 1)
  const end = Math.min(totalPages - 1, safePage + 1)

  if (start > 2) pages.push('ellipsis')
  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }
  if (end < totalPages - 1) pages.push('ellipsis')
  pages.push(totalPages)

  return pages
}

export default function ListPaginationFooter({
  totalItems,
  currentPage,
  pageSize,
  itemLabel,
  ariaLabel,
  onPageChange,
  className = '',
}: ListPaginationFooterProps) {
  if (totalItems <= pageSize) return null

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, currentPage), totalPages)
  const showingStart = (safePage - 1) * pageSize + 1
  const showingEnd = Math.min(safePage * pageSize, totalItems)
  const visiblePages = getVisiblePages(totalPages, safePage)

  return (
    <div
      className={`pt-3.5 mt-3.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 ${className}`.trim()}
    >
      <p className="text-xs font-medium text-stone-500 tabular-nums">
        Showing {showingStart}–{showingEnd} of {totalItems} {itemLabel}
      </p>

      <nav aria-label={ariaLabel} className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {visiblePages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="w-6 text-center text-xs font-semibold text-stone-400 select-none"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-label={`Page ${entry}`}
              aria-current={safePage === entry ? 'page' : undefined}
              className={`w-8 h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                safePage === entry
                  ? 'bg-[#116B34] text-white shadow-2xs'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          disabled={safePage >= totalPages}
          aria-label="Next page"
          className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </nav>
    </div>
  )
}
