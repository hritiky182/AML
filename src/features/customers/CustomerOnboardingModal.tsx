import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Modal } from '@/components/common/Dialogs';
import { RiskBadge } from '@/components/common/Badges';
import { useAegis } from '@/store/AegisContext';
import { useToast } from '@/components/ui/Toast';
import { Customer, CustomerDocument, CustomerType, KycStatus, RiskRating } from '@/types';
import { generateId } from '@/lib/utils';

const STEPS = [
  'Customer Type',
  'Basic Info',
  'Contact Details',
  'Identity / Reg',
  'Beneficial Owners',
  'Risk Assessment',
  'Documents',
  'Review & Submit',
];

interface BoDraft {
  ownerName: string;
  ownershipPercentage: number;
  controlRelationship: string;
  nationality: string;
  idNumber: string;
  isPip: boolean;
}

export const CustomerOnboardingModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onCreated?: (customer: Customer) => void;
}> = ({ open, onClose, onCreated }) => {
  const { addCustomer, runSimulatedScreening, currentUser } = useAegis();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [error, setError] = useState('');

  // Form fields
  const [type, setType] = useState<CustomerType>('Individual');
  const [segment, setSegment] = useState<Customer['segment']>('Retail');
  const [name, setName] = useState('');
  const [nationality, setNationality] = useState('Zambian');
  const [countryOfResidence, setCountryOfResidence] = useState('Zambia');
  const [occupationOrIndustry, setOccupationOrIndustry] = useState('');
  const [expectedMonthlyVolume, setExpectedMonthlyVolume] = useState(50000);
  const [currency, setCurrency] = useState('ZMW');

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+260 97 ');
  const [address, setAddress] = useState('');

  const [idNumber, setIdNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState(`100450${Math.floor(100000 + Math.random() * 899999)}`);
  const [isPip, setIsPip] = useState(false);
  const [pipCategory, setPipCategory] = useState('');

  const [bos, setBos] = useState<BoDraft[]>([]);
  const [newBo, setNewBo] = useState<BoDraft>({
    ownerName: '',
    ownershipPercentage: 25,
    controlRelationship: 'Direct Shareholder',
    nationality: 'Zambian',
    idNumber: '',
    isPip: false,
  });

  const [riskScore, setRiskScore] = useState(30);
  const [riskFactors, setRiskFactors] = useState<string[]>(['Standard onboarding profile']);
  const [kycStatus, setKycStatus] = useState<KycStatus>('Pending');
  const [runScreeningOnSubmit, setRunScreeningOnSubmit] = useState(true);

  const [docs, setDocs] = useState<CustomerDocument[]>([
    {
      id: generateId('DOC'),
      documentType: 'National Registration Card / PACRA Certificate',
      referenceNumber: 'REF-2026-001',
      uploadedDate: new Date().toISOString().slice(0, 10),
      status: 'Pending',
    },
  ]);

  const computedRiskRating: RiskRating =
    riskScore >= 85 ? 'Critical' : riskScore >= 65 ? 'High' : riskScore >= 35 ? 'Medium' : 'Low';

  const recalcScore = (pipVal: boolean, countryVal: string, volVal: number) => {
    let score = 20;
    const factors: string[] = [];
    if (pipVal) {
      score += 35;
      factors.push('PIP Status Identified');
    }
    if (countryVal !== 'Zambia') {
      score += 25;
      factors.push(`Non-domestic jurisdiction (${countryVal})`);
    }
    if (volVal >= 1000000) {
      score += 20;
      factors.push('High expected monthly volume (>= ZMW 1M)');
    } else if (volVal >= 300000) {
      score += 10;
      factors.push('Moderate-high expected turnover');
    }
    if (factors.length === 0) factors.push('Standard domestic profile');
    setRiskScore(Math.min(98, score));
    setRiskFactors(factors);
  };

  const validateStep = (): boolean => {
    setError('');
    if (step === 1 && (!name.trim() || !occupationOrIndustry.trim())) {
      setError('Customer name and occupation/industry are required.');
      return false;
    }
    if (step === 2 && (!email.trim() || !phone.trim() || !address.trim())) {
      setError('Email, phone, and residential/business address are required.');
      return false;
    }
    if (step === 3 && !idNumber.trim()) {
      setError('National ID / Passport / PACRA Registration number is required.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    if (step === 3) {
      recalcScore(isPip, countryOfResidence, expectedMonthlyVolume);
    }
    // Skip BO step for Individuals if user prefers, or allow viewing
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleAddBo = () => {
    if (!newBo.ownerName.trim() || !newBo.idNumber.trim()) return;
    setBos((prev) => [...prev, newBo]);
    setNewBo({
      ownerName: '',
      ownershipPercentage: 25,
      controlRelationship: 'Direct Shareholder',
      nationality: 'Zambian',
      idNumber: '',
      isPip: false,
    });
  };

  const handleSubmit = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextRev = new Date();
    nextRev.setMonth(nextRev.getMonth() + (computedRiskRating === 'High' || computedRiskRating === 'Critical' ? 6 : 12));

    const created = addCustomer(
      {
        name: name.trim(),
        type,
        segment,
        nationality,
        countryOfResidence,
        onboardingDate: today,
        riskRating: computedRiskRating,
        riskScore,
        kycStatus,
        lastReviewDate: today,
        nextReviewDate: nextRev.toISOString().slice(0, 10),
        relationshipManager: currentUser?.name || 'Bwalya Tembo',
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        idNumber: idNumber.trim(),
        accountNumbers: [accountNumber],
        occupationOrIndustry: occupationOrIndustry.trim(),
        expectedMonthlyVolume,
        currency,
        isPip,
        pipCategory: isPip ? pipCategory || 'Prominent Influential Person (Demo)' : undefined,
        archived: false,
        documents: docs,
        riskFactors,
      },
      type === 'Individual'
        ? undefined
        : bos.map((b) => ({
            ownerName: b.ownerName,
            entityType: 'Individual',
            level: 1,
            ownershipPercentage: b.ownershipPercentage,
            controlRelationship: b.controlRelationship,
            nationality: b.nationality,
            idNumber: b.idNumber,
            verificationStatus: 'Pending',
            riskRating: b.isPip ? 'High' : 'Medium',
            isPip: b.isPip,
            notes: 'Captured during onboarding',
          }))
    );

    if (runScreeningOnSubmit) {
      runSimulatedScreening(created.id, isPip ? 'PIP Screening' : 'Sanctions Screening');
    }

    toast({
      variant: 'success',
      title: `Customer ${created.id} Onboarded`,
      description: `${created.name} saved with ${created.riskRating} risk${computedRiskRating === 'High' || computedRiskRating === 'Critical' || isPip ? ' and EDD case generated' : ''}.`,
    });
    onCreated?.(created);
    setStep(0);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Customer Onboarding Wizard"
      subtitle={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}
      size="xl"
      footer={
        <div className="w-full flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-semibold text-white bg-navy-800 rounded-md hover:bg-navy-900"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-teal-600 rounded-md hover:bg-teal-700"
            >
              <ShieldCheck className="h-4 w-4" />
              Complete Onboarding
            </button>
          )}
        </div>
      }
    >
      {/* Stepper */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 mb-5">
        {STEPS.map((label, idx) => (
          <div
            key={label}
            className={`px-2 py-1.5 rounded text-center border text-[10px] font-medium truncate ${
              idx === step
                ? 'bg-navy-800 text-white border-navy-800'
                : idx < step
                ? 'bg-teal-50 text-teal-800 border-teal-200'
                : 'bg-slate-50 text-slate-400 border-slate-200'
            }`}
          >
            {idx + 1}. {label}
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-3 p-2.5 rounded bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Step Content */}
      {step === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(['Individual', 'Corporate', 'Partnership', 'Other Organization'] as CustomerType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                if (t === 'Corporate') setSegment('Corporate');
                if (t === 'Individual') setSegment('Retail');
                if (t === 'Other Organization') setSegment('NGO / Trust');
              }}
              className={`p-4 rounded-md border text-left transition-all ${
                type === t ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">{t}</span>
                {type === t && <Check className="h-4 w-4 text-teal-600" />}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {t === 'Individual'
                  ? 'Retail, salaried, or private banking natural person'
                  : t === 'Corporate'
                  ? 'Registered limited liability company requiring UBO capture'
                  : t === 'Partnership'
                  ? 'Legal, accounting, or commercial partnership entity'
                  : 'NGO, Trust, Cooperative, or Association'}
              </p>
            </button>
          ))}
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Full Legal Name / Entity Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={type === 'Individual' ? 'e.g. Chileshe Mulenga' : 'e.g. Kafue Minerals Ltd'}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Customer Segment</label>
            <select
              value={segment}
              onChange={(e) => setSegment(e.target.value as Customer['segment'])}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="Retail">Retail</option>
              <option value="Private Banking">Private Banking</option>
              <option value="SME">SME</option>
              <option value="Corporate">Corporate</option>
              <option value="Cross-Border Trade">Cross-Border Trade</option>
              <option value="NGO / Trust">NGO / Trust</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Occupation / Industry *</label>
            <input
              type="text"
              value={occupationOrIndustry}
              onChange={(e) => setOccupationOrIndustry(e.target.value)}
              placeholder="e.g. Wholesale Trade / Mining Supply"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Nationality</label>
            <input
              type="text"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Country of Residence / Incorporation</label>
            <select
              value={countryOfResidence}
              onChange={(e) => setCountryOfResidence(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="Zambia">Zambia</option>
              <option value="South Africa">South Africa</option>
              <option value="United Arab Emirates">United Arab Emirates</option>
              <option value="Country X (High-Risk)">Country X (High-Risk)</option>
              <option value="Offshore Haven Z">Offshore Haven Z</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Expected Monthly Volume</label>
            <input
              type="number"
              value={expectedMonthlyVolume}
              onChange={(e) => setExpectedMonthlyVolume(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Primary Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="ZMW">ZMW</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@demo-mail.zm"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Phone Number *</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Physical / Registered Address *</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Plot number, street, city"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {type === 'Individual' ? 'NRC / Passport Number *' : 'PACRA / Registration Number *'}
            </label>
            <input
              type="text"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder={type === 'Individual' ? 'NRC-123456/10/1' : 'PACRA-12009911'}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Generated Demo Account Number</label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div className="sm:col-span-2 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPip}
                onChange={(e) => setIsPip(e.target.checked)}
                className="rounded border-slate-300 text-teal-600"
              />
              <span className="font-medium text-slate-800">
                Customer or Beneficial Owner is a Prominent Influential Person (PIP)
              </span>
            </label>
            {isPip && (
              <input
                type="text"
                value={pipCategory}
                onChange={(e) => setPipCategory(e.target.value)}
                placeholder="Specify PIP category (e.g. Domestic PIP / Senior Official)"
                className="mt-2 w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            )}
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-3 text-xs">
          {type === 'Individual' ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md text-slate-600">
              Beneficial ownership declaration is not required for natural person individual accounts unless acting on behalf of a third party. You may proceed to Risk Assessment.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end bg-slate-50 p-3 rounded border border-slate-200">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Beneficial Owner Name</label>
                  <input
                    type="text"
                    value={newBo.ownerName}
                    onChange={(e) => setNewBo({ ...newBo, ownerName: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Ownership %</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newBo.ownershipPercentage}
                    onChange={(e) => setNewBo({ ...newBo, ownershipPercentage: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">ID / NRC</label>
                  <input
                    type="text"
                    value={newBo.idNumber}
                    onChange={(e) => setNewBo({ ...newBo, idNumber: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddBo}
                  className="px-3 py-1.5 bg-navy-800 text-white rounded font-medium hover:bg-navy-900 inline-flex items-center justify-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              {bos.length > 0 && (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded">
                  {bos.map((b, i) => (
                    <div key={i} className="px-3 py-2 flex items-center justify-between">
                      <span>
                        <strong>{b.ownerName}</strong> — {b.ownershipPercentage}% ({b.idNumber})
                      </span>
                      <button
                        type="button"
                        onClick={() => setBos((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4 text-xs">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-800">Calculated Initial Risk Rating</p>
              <p className="text-slate-500 mt-0.5">Adjust score if manual compliance override is required.</p>
            </div>
            <RiskBadge risk={computedRiskRating} score={riskScore} />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Risk Score (0–100): {riskScore}</label>
            <input
              type="range"
              min={10}
              max={98}
              value={riskScore}
              onChange={(e) => setRiskScore(Number(e.target.value))}
              className="w-full accent-teal-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Initial KYC Status</label>
            <select
              value={kycStatus}
              onChange={(e) => setKycStatus(e.target.value as KycStatus)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="Pending">Pending Verification</option>
              <option value="Under Review">Under Review</option>
              <option value="Verified">Verified</option>
              <option value="Incomplete">Incomplete</option>
            </select>
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700">Onboarding KYC Document Checklist (Metadata)</span>
            <button
              type="button"
              onClick={() =>
                setDocs((prev) => [
                  ...prev,
                  {
                    id: generateId('DOC'),
                    documentType: 'Proof of Residential / Business Address',
                    referenceNumber: `POA-${Math.floor(1000 + Math.random() * 9000)}`,
                    uploadedDate: new Date().toISOString().slice(0, 10),
                    status: 'Pending',
                  },
                ])
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded font-medium"
            >
              <Plus className="h-3.5 w-3.5" /> Add Document
            </button>
          </div>
          {docs.map((d, idx) => (
            <div key={d.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 border border-slate-200 rounded bg-slate-50">
              <input
                type="text"
                value={d.documentType}
                onChange={(e) =>
                  setDocs((prev) => prev.map((x, i) => (i === idx ? { ...x, documentType: e.target.value } : x)))
                }
                className="px-2 py-1 border border-slate-300 rounded bg-white"
              />
              <input
                type="text"
                value={d.referenceNumber}
                onChange={(e) =>
                  setDocs((prev) => prev.map((x, i) => (i === idx ? { ...x, referenceNumber: e.target.value } : x)))
                }
                className="px-2 py-1 border border-slate-300 rounded bg-white font-mono"
              />
              <select
                value={d.status}
                onChange={(e) =>
                  setDocs((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, status: e.target.value as CustomerDocument['status'] } : x))
                  )
                }
                className="px-2 py-1 border border-slate-300 rounded bg-white"
              >
                <option value="Pending">Pending</option>
                <option value="Verified">Verified</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {step === 7 && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-md">
            <div><span className="text-slate-500">Customer Name:</span> <strong className="text-slate-900">{name}</strong></div>
            <div><span className="text-slate-500">Type / Segment:</span> <strong>{type} / {segment}</strong></div>
            <div><span className="text-slate-500">Identifier:</span> <strong className="font-mono">{idNumber}</strong></div>
            <div><span className="text-slate-500">Jurisdiction:</span> <strong>{countryOfResidence}</strong></div>
            <div><span className="text-slate-500">Initial Risk:</span> <RiskBadge risk={computedRiskRating} score={riskScore} /></div>
            <div><span className="text-slate-500">KYC Status:</span> <strong>{kycStatus}</strong></div>
          </div>
          <label className="flex items-center gap-2 p-3 border border-teal-200 bg-teal-50/50 rounded-md cursor-pointer">
            <input
              type="checkbox"
              checked={runScreeningOnSubmit}
              onChange={(e) => setRunScreeningOnSubmit(e.target.checked)}
              className="rounded border-slate-300 text-teal-600"
            />
            <span className="font-medium text-teal-900">
              Automatically run simulated Sanctions / PIP Screening upon submission
            </span>
          </label>
          {(computedRiskRating === 'High' || computedRiskRating === 'Critical' || isPip) && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-800">
              Note: Because this customer is rated <strong>{computedRiskRating}</strong> or flagged as <strong>PIP</strong>, an Enhanced Due Diligence (EDD) case will automatically be opened.
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
