import React, { useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import api from '../utils/api';
import { FileText, Download, CheckSquare, Sparkles } from 'lucide-react';

const Reports = () => {
  const { currentWorkspace } = useWorkspace();
  const [downloading, setDownloading] = useState({ csv: false, pdf: false });

  const handleDownload = async (type) => {
    if (!currentWorkspace) return;
    
    setDownloading(prev => ({ ...prev, [type]: true }));
    try {
      const res = await api.get(`/reports/${type}?workspaceId=${currentWorkspace._id}`, {
        responseType: 'blob'
      });
      
      const fileBlob = new Blob([res.data], { 
        type: type === 'csv' ? 'text/csv' : 'application/pdf' 
      });
      const fileUrl = window.URL.createObjectURL(fileBlob);
      
      const downloadLink = document.createElement('a');
      downloadLink.href = fileUrl;
      downloadLink.setAttribute('download', `collabflow-${type}-summary-${currentWorkspace._id}.${type}`);
      document.body.appendChild(downloadLink);
      downloadLink.click();
      
      // Cleanup
      downloadLink.remove();
      window.URL.revokeObjectURL(fileUrl);
    } catch (err) {
      alert(`Failed to download report: ` + err.message);
    } finally {
      setDownloading(prev => ({ ...prev, [type]: false }));
    }
  };

  return (
    <DashboardLayout title="Compliance & Progress Reports">
      {!currentWorkspace ? (
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-slate-400 text-sm">Please select a workspace to generate reports</p>
        </div>
      ) : (
        <div className="max-w-3xl space-y-6">
          
          <div className="glass-panel p-6 rounded-xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="text-brand-400" size={18} />
              Generate Workspace Reports
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Export workspace logs, milestones, team assignments, and task histories for audit logs or team compliance reviews.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* CSV Card */}
            <div className="glass-panel p-5 rounded-xl flex flex-col justify-between h-48">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-wider text-slate-500">Excel / Spreadsheet format</span>
                <h4 className="text-sm font-bold text-white mt-1.5">Task History logs (CSV)</h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                  Download a raw comma-separated value database of all tasks, dates, assignees, and priorities.
                </p>
              </div>

              <button
                onClick={() => handleDownload('csv')}
                disabled={downloading.csv}
                className="w-full py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-350 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
              >
                {downloading.csv ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    Generating CSV...
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    Download CSV
                  </>
                )}
              </button>
            </div>

            {/* PDF Card */}
            <div className="glass-panel p-5 rounded-xl flex flex-col justify-between h-48">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-wider text-slate-500">Stylized Printable Document</span>
                <h4 className="text-sm font-bold text-white mt-1.5">Executive Workspace Summary (PDF)</h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                  Generate a formatted report including workspace parameters, milestones, and visual completion distributions.
                </p>
              </div>

              <button
                onClick={() => handleDownload('pdf')}
                disabled={downloading.pdf}
                className="w-full py-2 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 shadow-lg shadow-brand-500/10"
              >
                {downloading.pdf ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    Download PDF Report
                  </>
                )}
              </button>
            </div>

          </div>

        </div>
      )}
    </DashboardLayout>
  );
};

export default Reports;
