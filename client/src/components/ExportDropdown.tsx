import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, FileSpreadsheet, FileJson, Printer, ChevronDown } from 'lucide-react';
import { exportToCSV, exportToExcel, exportToJSON, printElement } from '../utils/export';

interface ExportDropdownProps {
  data: Record<string, unknown>[];
  filename: string;
  headers?: Record<string, string>;
  printId?: string;
  printTitle?: string;
  disabled?: boolean;
}

export default function ExportDropdown({ 
  data, 
  filename, 
  headers, 
  printId, 
  printTitle,
  disabled = false 
}: ExportDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExport = (type: 'csv' | 'excel' | 'json' | 'print') => {
    setIsOpen(false);
    
    switch (type) {
      case 'csv':
        exportToCSV(data, filename, headers);
        break;
      case 'excel':
        exportToExcel(data, filename, headers);
        break;
      case 'json':
        exportToJSON(data, filename);
        break;
      case 'print':
        if (printId) printElement(printId, printTitle);
        break;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled || data.length === 0}
        className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-lg transition-colors text-sm font-medium"
      >
        <Download className="w-4 h-4" />
        내보내기
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute right-0 mt-2 w-48 bg-slate-800 rounded-xl border border-slate-700 shadow-xl z-50 overflow-hidden"
          >
            <button
              onClick={() => handleExport('csv')}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-slate-700 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              CSV로 내보내기
            </button>
            <button
              onClick={() => handleExport('excel')}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-slate-700 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-400" />
              Excel로 내보내기
            </button>
            <button
              onClick={() => handleExport('json')}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-slate-700 transition-colors"
            >
              <FileJson className="w-4 h-4 text-amber-400" />
              JSON으로 내보내기
            </button>
            {printId && (
              <button
                onClick={() => handleExport('print')}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-200 hover:bg-slate-700 transition-colors border-t border-slate-700"
              >
                <Printer className="w-4 h-4 text-purple-400" />
                인쇄하기
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

