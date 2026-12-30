import { motion } from 'framer-motion';
import { PackageOpen } from 'lucide-react';

export default function Table({
  columns,
  data,
  emptyText = 'No records yet',
  keyField = 'id',
  renderMobileCard,
}) {
  if (!data || data.length === 0) {
    return (
      <div className="glass-surface border-dashed border-cream-300 rounded-xl p-10 text-center">
        <PackageOpen size={34} className="mx-auto text-cocoa-300 mb-2" />
        <p className="text-sm text-cocoa-400">{emptyText}</p>
      </div>
    );
  }

  return (
    <>
      {renderMobileCard && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
          {data.map((row, idx) => (
            <motion.div
              key={row[keyField]}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15, delay: Math.min(idx * 0.015, 0.15) }}
            >
              {renderMobileCard(row)}
            </motion.div>
          ))}
        </div>
      )}

      <div
        className={`glass-surface rounded-xl overflow-hidden ${
          renderMobileCard ? 'hidden lg:block' : 'block'
        }`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-cream-100/75 border-b border-cream-200">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-cocoa-600 whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : ''
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200/75">
              {data.map((row) => (
                <tr
                  key={row[keyField]}
                  className="hover:bg-white/65 transition-colors"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-cocoa-900 align-middle ${
                        col.align === 'right' ? 'text-right' : ''
                      } ${col.nowrap ? 'whitespace-nowrap' : ''}`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
