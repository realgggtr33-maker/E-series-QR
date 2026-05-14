import React, { useState, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import { Settings, Download, ScanLine, CheckCircle, XCircle, Trash2 } from "lucide-react";

interface ScanRecord {
  id: string;
  code: string;
  timestamp: Date;
  isQualified: boolean;
  isDuplicate: boolean;
}

export default function App() {
  const [keyword, setKeyword] = useState<string>("");
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [inputValue, setInputValue] = useState<string>("");
  const [lastScan, setLastScan] = useState<ScanRecord | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep input focused so scanner gun always works
  useEffect(() => {
    const focusInput = () => {
      // Don't steal focus if user is copying text or interacting with settings
      if (document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        inputRef.current?.focus();
      }
    };
    
    document.addEventListener("click", focusInput);
    return () => document.removeEventListener("click", focusInput);
  }, []);

  const handleScan = (code: string) => {
    if (!code.trim()) return;

    const trimmedCode = code.trim();
    // Verify if it contains the keyword. If keyword is empty, everything is qualified or we can define it differently.
    // Let's assume if keyword is empty, it alerts the user or defaults to unqualified.
    const isQualified = keyword !== "" && trimmedCode.includes(keyword);
    
    // Check if the code has been scanned before in the current session
    const isDuplicate = scans.some((scan) => scan.code === trimmedCode);

    const newScan: ScanRecord = {
      id: Math.random().toString(36).substring(2, 9),
      code: trimmedCode,
      timestamp: new Date(),
      isQualified,
      isDuplicate,
    };

    setScans((prev) => [newScan, ...prev]);
    setLastScan(newScan);
    setInputValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleScan(inputValue);
    }
  };

  const exportToExcel = () => {
    if (scans.length === 0) {
      alert("没有可以导出的数据");
      return;
    }

    const exportData = scans.map((scan) => ({
      扫码时间: format(scan.timestamp, "yyyy-MM-dd HH:mm:ss"),
      条码内容: scan.code,
      验证结果: scan.isDuplicate ? "重码" : (scan.isQualified ? "合格" : "不合格"),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "扫码记录");
    XLSX.writeFile(workbook, `扫码记录_${format(new Date(), "yyyyMMdd_HHmmss")}.xlsx`);
  };

  const clearRecords = () => {
    if (window.confirm("确定要清空所有扫码记录吗？")) {
      setScans([]);
      setLastScan(null);
      setInputValue("");
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 font-sans">
      {/* Top Header / Status Bar */}
      <header className="flex items-center justify-between px-8 py-4 bg-white border-b border-slate-200 shrink-0">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-indigo-600 rounded flex items-center justify-center text-white">
            <ScanLine className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">SCANCONFIRM <span className="text-indigo-500 italic">Pro</span></h1>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">Automatic Validation System v2.4</p>
          </div>
        </div>
        <div className="flex items-center space-x-6">
          <div className="hidden sm:flex items-center space-x-2 text-xs font-mono bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span>SCANNER CONNECTED</span>
          </div>
          <button onClick={exportToExcel} className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded shadow-sm text-sm font-medium transition-colors">
            <Download className="w-4 h-4" />
            <span>EXPORT TO EXCEL</span>
          </button>
        </div>
      </header>

      {/* Main Control Panel */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden p-6 gap-6">
        {/* Left Sidebar: Configuration */}
        <section className="w-full md:w-80 flex flex-col gap-6 shrink-0 overflow-y-auto">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm shrink-0">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Validation Logic</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Target Key String</label>
                <input 
                  type="text" 
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="e.g. QC-2024"
                  className="w-full bg-slate-50 border border-slate-300 rounded px-3 py-2 text-indigo-600 font-mono focus:ring-2 focus:ring-indigo-500 outline-none" 
                />
                <p className="text-[10px] text-slate-400 mt-1">Barcode must contain this string to PASS</p>
              </div>
              <div className="pt-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Automatic Logging</span>
                  <div className="w-10 h-5 bg-indigo-600 rounded-full relative">
                    <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex-1 flex flex-col min-h-[200px]">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Session Statistics</h3>
            <div className="space-y-6">
              <div className="flex items-end space-x-2">
                <span className="text-4xl font-light text-slate-800">{scans.length.toLocaleString()}</span>
                <span className="text-xs font-bold text-slate-400 mb-2 uppercase">Total Scans</span>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg flex flex-col justify-between">
                  <p className="text-[10px] font-bold text-emerald-600 uppercase">Pass</p>
                  <p className="text-xl font-mono font-bold text-emerald-700">{scans.filter(s => s.isQualified && !s.isDuplicate).length.toLocaleString()}</p>
                </div>
                <div className="bg-amber-50 border border-amber-100 p-3 rounded-lg flex flex-col justify-between">
                  <p className="text-[10px] font-bold text-amber-600 uppercase">Dupe</p>
                  <p className="text-xl font-mono font-bold text-amber-700">{scans.filter(s => s.isDuplicate).length.toLocaleString()}</p>
                </div>
                <div className="bg-rose-50 border border-rose-100 p-3 rounded-lg flex flex-col justify-between">
                  <p className="text-[10px] font-bold text-rose-600 uppercase">Fail</p>
                  <p className="text-xl font-mono font-bold text-rose-700">{scans.filter(s => !s.isQualified && !s.isDuplicate).length.toLocaleString()}</p>
                </div>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden flex">
                {scans.length > 0 && (
                  <>
                    <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${(scans.filter(s => s.isQualified && !s.isDuplicate).length / scans.length) * 100}%` }}></div>
                    <div className="bg-amber-400 h-full transition-all duration-500" style={{ width: `${(scans.filter(s => s.isDuplicate).length / scans.length) * 100}%` }}></div>
                    <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${(scans.filter(s => !s.isQualified && !s.isDuplicate).length / scans.length) * 100}%` }}></div>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Center/Right: Dynamic Scanner View & Logs */}
        <section className="flex-1 flex flex-col gap-6 overflow-hidden min-w-0">
          {/* Active Scan Result */}
          {lastScan ? (
            <div className={`h-48 md:h-1/3 shrink-0 bg-white rounded-xl border-4 ${lastScan.isDuplicate ? 'border-amber-400' : (lastScan.isQualified ? 'border-emerald-500' : 'border-rose-500')} flex flex-col items-center justify-center relative overflow-hidden shadow-lg transition-colors`}>
              {(!lastScan.isQualified || lastScan.isDuplicate) && (
                <div className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 opacity-[0.07] pointer-events-none select-none">
                  <span className="text-[250px] font-black text-rose-600 leading-none">!</span>
                </div>
              )}
              <div className={`absolute top-4 left-6 text-xs font-bold ${lastScan.isDuplicate ? 'text-amber-600' : (lastScan.isQualified ? 'text-emerald-600' : 'text-rose-600')} uppercase tracking-[0.2em] flex items-center z-10`}>
                <span className={`inline-block w-2 h-2 ${lastScan.isDuplicate ? 'bg-amber-500' : (lastScan.isQualified ? 'bg-emerald-500' : 'bg-rose-500')} rounded-full mr-2`}></span> Current Status
              </div>
              <div className="text-center px-4 z-10">
                <h2 className={`text-4xl md:text-6xl font-black ${lastScan.isDuplicate ? 'text-amber-500' : (lastScan.isQualified ? 'text-emerald-600' : 'text-rose-600')} tracking-tighter mb-2 italic uppercase flex items-center justify-center gap-2`}>
                  {(!lastScan.isQualified || lastScan.isDuplicate) && (
                    <span className="text-rose-600 text-5xl md:text-7xl">!</span>
                  )}
                  {lastScan.isDuplicate ? 'Duplicate' : (lastScan.isQualified ? 'Passed' : 'Failed')}
                </h2>
                <p className={`${lastScan.isDuplicate ? 'text-amber-700 bg-amber-50' : (lastScan.isQualified ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50')} font-mono text-lg md:text-xl tracking-widest px-6 py-2 rounded-full break-all inline-block`}>
                  {lastScan.code}
                </p>
              </div>
              <div className="absolute bottom-4 text-[10px] text-slate-400 font-mono z-10">SCAN CAPTURED AT {format(lastScan.timestamp, "HH:mm:ss.SSS")}</div>
            </div>
          ) : (
            <div className="h-48 md:h-1/3 shrink-0 bg-white rounded-xl border-4 border-slate-200 flex flex-col items-center justify-center relative overflow-hidden shadow-sm">
               <div className="text-center">
                <h2 className="text-2xl md:text-4xl font-black text-slate-300 tracking-tighter mb-2 italic uppercase">Waiting</h2>
                <p className="text-slate-400 font-mono text-sm uppercase tracking-widest px-6 py-2 rounded-full">Ready for input</p>
              </div>
            </div>
          )}

          {/* Table Logs */}
          <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
            <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex justify-between items-center shrink-0">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Real-time Activity Log</h3>
              <div className="flex items-center space-x-4">
                 {scans.length > 0 && (
                  <button onClick={clearRecords} className="flex items-center space-x-1 text-[10px] uppercase font-bold text-rose-500 hover:text-rose-600 outline-none">
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                 )}
                 <div className="flex items-center space-x-1">
                   <div className="w-1 h-1 bg-indigo-400 rounded-full"></div>
                   <div className="w-1 h-1 bg-indigo-400 rounded-full"></div>
                   <div className="w-1 h-1 bg-indigo-400 rounded-full"></div>
                 </div>
              </div>
            </div>
            
            <div className="flex-1 overflow-auto bg-white">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-white shadow-sm border-b border-slate-100 z-10">
                  <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="px-6 py-3 whitespace-nowrap">Timestamp</th>
                    <th className="px-6 py-3">Barcode Value</th>
                    <th className="px-6 py-3 whitespace-nowrap hidden sm:table-cell">Target Key</th>
                    <th className="px-6 py-3 text-right whitespace-nowrap">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs font-mono">
                  {scans.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-sans text-sm">
                        No scan records found.
                      </td>
                    </tr>
                  ) : (
                    scans.map((scan) => (
                      <tr key={scan.id} className={scan.isDuplicate ? 'bg-amber-50/50' : (scan.isQualified ? 'hover:bg-slate-50' : 'bg-rose-50/30')}>
                        <td className="px-6 py-3 text-slate-500 whitespace-nowrap">{format(scan.timestamp, "HH:mm:ss")}</td>
                        <td className={`px-6 py-3 font-semibold ${scan.isDuplicate ? 'text-amber-700' : (scan.isQualified ? 'text-slate-800' : 'text-rose-700')} break-all`}>{scan.code}</td>
                        <td className="px-6 py-3 text-indigo-500 hidden sm:table-cell whitespace-nowrap">{keyword || '- None -'}</td>
                        <td className="px-6 py-3 text-right whitespace-nowrap">
                          {scan.isDuplicate ? (
                            <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded font-bold">DUPE</span>
                          ) : scan.isQualified ? (
                            <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded font-bold">PASS</span>
                          ) : (
                            <span className="bg-rose-100 text-rose-700 px-2 py-1 rounded font-bold">FAIL</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Input Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center shrink-0 gap-3">
              <div className="flex items-center space-x-3 bg-white border border-slate-300 rounded px-3 py-2 w-full sm:w-96 shadow-inner focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                <ScanLine className="w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Waiting for scanner input..." 
                  className="flex-1 text-xs outline-none font-mono text-slate-800 placeholder-slate-400" 
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  autoFocus
                />
                <span className="hidden sm:inline-block text-[10px] font-bold text-slate-300">[AUTO-FOCUS ACTIVE]</span>
              </div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest whitespace-nowrap">
                System Healthy • CPU 12% • Latency 2ms
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
