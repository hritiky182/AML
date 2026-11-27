import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Plus, Users, AlertTriangle } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ColumnDef, DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/Badges';
import { Modal } from '@/components/common/Dialogs';
import { useToast } from '@/components/ui/Toast';
import { EmployeeTrainingRecord, TargetAudience, TrainingProgram } from '@/types';
import { formatDate } from '@/lib/utils';

export const TrainingPage: React.FC = () => {
  const { trainingPrograms, trainingRecords, createTrainingProgram, assignTraining, updateTrainingRecord, canEdit } = useAegis();
  const { toast } = useToast();

  const [audienceFilter, setAudienceFilter] = useState('All');
  const [showCreateProg, setShowCreateProg] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<EmployeeTrainingRecord | null>(null);
  const [scoreInput, setScoreInput] = useState(90);

  // Create program state
  const [progTitle, setProgTitle] = useState('');
  const [progCategory, setProgCategory] = useState<TrainingProgram['category']>('AML/CTF Fundamentals');
  const [progAudience, setProgAudience] = useState<TargetAudience>('Frontline Employees');
  const [progDue, setProgDue] = useState('2026-12-31');

  // Assign state
  const [empName, setEmpName] = useState('');
  const [empDept, setEmpDept] = useState('Retail Operations');
  const [empProgId, setEmpProgId] = useState(trainingPrograms[0]?.id || '');

  const editable = canEdit('training');

  const uniqueEmployees = new Set(trainingRecords.map((r) => r.employeeName)).size;
  const completedCount = trainingRecords.filter((r) => r.status === 'Completed').length;
  const pendingCount = trainingRecords.filter((r) => r.status === 'Pending' || r.status === 'In Progress').length;
  const overdueCount = trainingRecords.filter((r) => r.status === 'Overdue').length;
  const completionRate = trainingRecords.length ? Math.round((completedCount / trainingRecords.length) * 100) : 0;

  const filteredRecords = useMemo(() => {
    if (audienceFilter === 'All') return trainingRecords;
    return trainingRecords.filter((r) => r.audience === audienceFilter);
  }, [trainingRecords, audienceFilter]);

  const columns: ColumnDef<EmployeeTrainingRecord>[] = [
    { key: 'employeeName', header: 'Employee', sortable: true, render: (r) => <span className="font-semibold text-slate-900">{r.employeeName}</span> },
    { key: 'department', header: 'Department', render: (r) => r.department },
    { key: 'audience', header: 'Target Audience', sortable: true, render: (r) => r.audience },
    { key: 'programTitle', header: 'Training Program', render: (r) => <span className="line-clamp-1 max-w-xs">{r.programTitle}</span> },
    { key: 'dueDate', header: 'Due Date', sortable: true, render: (r) => formatDate(r.dueDate) },
    { key: 'assessmentScore', header: 'Score', render: (r) => (r.assessmentScore !== undefined ? <span className="font-mono font-semibold">{r.assessmentScore}%</span> : '—') },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="AML / CFTP Training & Awareness"
        subtitle="Role-targeted AML/CFTP curriculum across Frontline Staff, Compliance Teams, Management and Board Directors"
        breadcrumbs={[{ label: 'Risk & Governance' }, { label: 'Training & Awareness' }]}
        demoLabel="DEMO TRAINING RECORDS"
        actions={
          editable && (
            <div className="flex gap-2">
              <button onClick={() => setShowCreateProg(true)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md hover:bg-slate-50">
                <Plus className="h-3.5 w-3.5" /> New Program
              </button>
              <button onClick={() => setShowAssign(true)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-900 rounded-md">
                <Plus className="h-3.5 w-3.5" /> Assign Training
              </button>
            </div>
          )
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard title="Employees Tracked" value={uniqueEmployees} icon={Users} tone="navy" />
        <StatCard title="Enrollments" value={trainingRecords.length} icon={BookOpen} tone="teal" />
        <StatCard title="Completed" value={completedCount} subtitle={`${completionRate}% completion rate`} icon={CheckCircle2} tone="green" />
        <StatCard title="Pending / In Progress" value={pendingCount} icon={Clock} tone="amber" />
        <StatCard title="Overdue Training" value={overdueCount} icon={AlertTriangle} tone="red" />
      </div>

      {/* Program Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {trainingPrograms.map((p) => (
          <div key={p.id} className="bg-white border border-slate-200 rounded-md p-3.5 shadow-subtle">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase text-teal-700">
              <span>{p.targetAudience}</span>
              <span>{p.frequency}</span>
            </div>
            <h4 className="text-xs font-bold text-slate-900 mt-1">{p.title}</h4>
            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{p.description}</p>
            <div className="mt-2 pt-2 border-t border-slate-100 flex justify-between text-[11px] text-slate-500">
              <span>{p.durationHours}h</span>
              <span>Due {formatDate(p.dueDate)}</span>
            </div>
          </div>
        ))}
      </div>

      <DataTable
        data={filteredRecords}
        columns={columns}
        rowKey={(r) => r.id}
        onRowClick={(r) => {
          setSelectedRecord(r);
          setScoreInput(r.assessmentScore || 90);
        }}
        searchPlaceholder="Search employee, department, program..."
        searchFilter={(r, q) => r.employeeName.toLowerCase().includes(q) || r.programTitle.toLowerCase().includes(q)}
        exportFilename="aegis_training_records"
        toolbarExtra={
          <select value={audienceFilter} onChange={(e) => setAudienceFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
            <option value="All">All Target Audiences</option>
            <option value="Frontline Employees">Frontline Employees</option>
            <option value="Compliance Team">Compliance Team</option>
            <option value="Management">Management</option>
            <option value="Board / Senior Management">Board / Senior Management</option>
          </select>
        }
      />

      {/* Record Detail / Completion Modal */}
      {selectedRecord && (
        <Modal
          open={Boolean(selectedRecord)}
          onClose={() => setSelectedRecord(null)}
          title={`Employee Training Record — ${selectedRecord.employeeName}`}
          subtitle={selectedRecord.programTitle}
          footer={
            <>
              <button onClick={() => setSelectedRecord(null)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Close</button>
              {editable && (
                <button
                  onClick={() => {
                    updateTrainingRecord(selectedRecord.id, {
                      status: 'Completed',
                      assessmentScore: scoreInput,
                      completionDate: new Date().toISOString().slice(0, 10),
                      certificateRef: selectedRecord.certificateRef || `CERT-2026-${Math.floor(200 + Math.random() * 700)}`,
                    });
                    toast({ variant: 'success', title: 'Training Completion Recorded' });
                    setSelectedRecord(null);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-md"
                >
                  Record Completion &amp; Score
                </button>
              )}
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded flex items-center justify-between">
              <div>
                <div><strong>Department:</strong> {selectedRecord.department}</div>
                <div><strong>Audience:</strong> {selectedRecord.audience}</div>
              </div>
              <StatusBadge status={selectedRecord.status} />
            </div>
            {selectedRecord.certificateRef && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded flex items-center gap-2 text-emerald-900">
                <Award className="h-4 w-4 shrink-0" />
                <span>Demo Certificate Issued: <strong className="font-mono">{selectedRecord.certificateRef}</strong> on {formatDate(selectedRecord.completionDate)}</span>
              </div>
            )}
            {editable && (
              <div>
                <label className="block font-medium text-slate-700 mb-1">Assessment Score (%)</label>
                <input type="number" min={0} max={100} value={scoreInput} onChange={(e) => setScoreInput(Number(e.target.value))} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Create Program Modal */}
      <Modal
        open={showCreateProg}
        onClose={() => setShowCreateProg(false)}
        title="Create Training Program"
        footer={
          <>
            <button onClick={() => setShowCreateProg(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button
              onClick={() => {
                if (!progTitle.trim()) return;
                createTrainingProgram({
                  title: progTitle.trim(),
                  category: progCategory,
                  targetAudience: progAudience,
                  durationHours: 2,
                  mandatory: true,
                  frequency: 'Annual',
                  dueDate: progDue,
                  description: `Training curriculum tailored for ${progAudience}.`,
                });
                toast({ variant: 'success', title: 'Training Program Created' });
                setProgTitle('');
                setShowCreateProg(false);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
            >
              Create Program
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Program Title *</label>
            <input type="text" value={progTitle} onChange={(e) => setProgTitle(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Target Audience</label>
            <select value={progAudience} onChange={(e) => setProgAudience(e.target.value as TargetAudience)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              <option value="Frontline Employees">Frontline Employees</option>
              <option value="Compliance Team">Compliance Team</option>
              <option value="Management">Management</option>
              <option value="Board / Senior Management">Board / Senior Management</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Category</label>
            <select value={progCategory} onChange={(e) => setProgCategory(e.target.value as TrainingProgram['category'])} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              <option value="AML/CTF Fundamentals">AML/CTF Fundamentals</option>
              <option value="KYC & CDD">KYC &amp; CDD</option>
              <option value="Sanctions">Sanctions</option>
              <option value="Transaction Monitoring">Transaction Monitoring</option>
              <option value="STR/SAR Reporting">STR/SAR Reporting</option>
              <option value="Governance & Board">Governance &amp; Board</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Completion Deadline</label>
            <input type="date" value={progDue} onChange={(e) => setProgDue(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
        </div>
      </Modal>

      {/* Assign Modal */}
      <Modal
        open={showAssign}
        onClose={() => setShowAssign(false)}
        title="Assign Training to Employee"
        footer={
          <>
            <button onClick={() => setShowAssign(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-md">Cancel</button>
            <button
              onClick={() => {
                const prog = trainingPrograms.find((p) => p.id === empProgId);
                if (!empName.trim() || !prog) return;
                assignTraining({
                  employeeName: empName.trim(),
                  department: empDept,
                  roleTitle: 'Staff Member',
                  audience: prog.targetAudience,
                  programId: prog.id,
                  programTitle: prog.title,
                  assignedDate: new Date().toISOString().slice(0, 10),
                  dueDate: prog.dueDate,
                  status: 'Pending',
                });
                toast({ variant: 'success', title: 'Training Assigned' });
                setEmpName('');
                setShowAssign(false);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md"
            >
              Assign
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Employee Name *</label>
            <input type="text" value={empName} onChange={(e) => setEmpName(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Department</label>
            <input type="text" value={empDept} onChange={(e) => setEmpDept(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Training Program</label>
            <select value={empProgId} onChange={(e) => setEmpProgId(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white">
              {trainingPrograms.map((p) => (
                <option key={p.id} value={p.id}>{p.title} ({p.targetAudience})</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};
