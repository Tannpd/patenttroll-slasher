import React, { useState, useEffect } from 'react';
import { usePatentTroll, formatGen } from './usePatentTroll';
import { 
  Gavel, 
  ShieldAlert, 
  UserCheck, 
  PlusCircle, 
  Link2, 
  DollarSign, 
  Activity, 
  Layers, 
  RotateCcw, 
  FileText, 
  Terminal, 
  HelpCircle,
  TrendingUp,
  Award
} from 'lucide-react';

// Hardcoded Gists for easy demo testing
const MOCK_TROLL_PATENT = 'https://gist.github.com/Tannpd/434f0c3a649fbe4a8dbbf65306d8629e/raw/troll_patent.txt';
const MOCK_STARTUP_PRODUCT = 'https://gist.github.com/Tannpd/434f0c3a649fbe4a8dbbf65306d8629e/raw/startup_product.txt';
const MOCK_LEGIT_PATENT = 'https://gist.github.com/Tannpd/434f0c3a649fbe4a8dbbf65306d8629e/raw/legit_patent.txt';

export default function App() {
  const {
    address,
    disputes,
    contractBalance,
    loading,
    error,
    txHash,
    txStatus,
    connectWallet,
    fetchDisputesState,
    createDispute,
    joinDispute,
    cancelDispute,
    resolveDispute,
    contractAddress
  } = usePatentTroll();

  // Selected dispute ID for main detail view
  const [selectedDisputeId, setSelectedDisputeId] = useState(null);
  
  // Create dispute form state
  const [opponent, setOpponent] = useState('');
  const [role, setRole] = useState('PLAINTIFF'); // PLAINTIFF or DEFENDANT
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [stakeAmount, setStakeAmount] = useState('10');

  // Join dispute form state
  const [joinUrl, setJoinUrl] = useState('');

  // Local logs for the console
  const [logs, setLogs] = useState([]);

  // Load log entry helper
  const addLog = (msg) => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [{ time, msg }, ...prev]);
  };

  // Connect automatically on load/reset
  useEffect(() => {
    addLog('Anti-Patent Abuse Court interface loaded.');
    if (contractAddress) {
      addLog(`Connected to contract address: ${contractAddress}`);
    }
  }, [contractAddress]);

  useEffect(() => {
    if (address) {
      addLog(`Wallet connected: ${address}`);
    }
  }, [address]);

  useEffect(() => {
    if (txStatus) {
      addLog(`Tx Status: ${txStatus}`);
    }
    if (error) {
      addLog(`Error: ${error}`);
    }
  }, [txStatus, error]);

  // Handle dispute list loading
  useEffect(() => {
    if (disputes.length > 0 && selectedDisputeId === null) {
      setSelectedDisputeId(disputes[0].id);
    }
  }, [disputes, selectedDisputeId]);

  // Find currently selected dispute object
  const activeDispute = disputes.find((d) => Number(d.id) === Number(selectedDisputeId));

  // Quick load mock data helper
  const loadMockScenario = (scenario) => {
    if (scenario === 'troll') {
      setOpponent('0x0000000000000000000000000000000000000000'); // opponent will be filled by user
      setRole('PLAINTIFF');
      setEvidenceUrl(MOCK_TROLL_PATENT);
      setStakeAmount('10');
      addLog('Loaded Mock Troll Patent URL (obvious button-clicking photo sharing).');
    } else if (scenario === 'startup') {
      setRole('DEFENDANT');
      setEvidenceUrl(MOCK_STARTUP_PRODUCT);
      setStakeAmount('10');
      addLog('Loaded Mock Startup Product URL (gaming chat with screen sharing).');
    } else if (scenario === 'legit') {
      setOpponent('0x0000000000000000000000000000000000000000');
      setRole('PLAINTIFF');
      setEvidenceUrl(MOCK_LEGIT_PATENT);
      setStakeAmount('15');
      addLog('Loaded Mock Legitimate Patent URL (highly specific cryptographic zero-knowledge proof mechanism).');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!address) {
      addLog('Please connect wallet first.');
      return;
    }
    if (!opponent) {
      addLog('Please enter opponent address.');
      return;
    }
    if (!evidenceUrl) {
      addLog('Please enter evidence URL.');
      return;
    }
    try {
      addLog(`Submitting transaction to open dispute. Role: ${role}, Stake: ${stakeAmount} GEN...`);
      await createDispute(opponent, role, evidenceUrl, stakeAmount);
      addLog('Dispute successfully opened!');
      // Reset form
      setOpponent('');
      setEvidenceUrl('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!address) {
      addLog('Please connect wallet first.');
      return;
    }
    if (!activeDispute) {
      addLog('No dispute selected.');
      return;
    }
    if (!joinUrl) {
      addLog('Please enter evidence URL.');
      return;
    }
    try {
      addLog(`Submitting transaction to join dispute #${activeDispute.id}...`);
      await joinDispute(activeDispute.id, joinUrl, formatGen(activeDispute.stake));
      addLog('Joined dispute successfully. Both parties are now staked.');
      setJoinUrl('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolve = async () => {
    if (!address) {
      addLog('Please connect wallet first.');
      return;
    }
    if (!activeDispute) return;
    try {
      addLog(`Initiating AI Court consensus for dispute #${activeDispute.id}...`);
      await resolveDispute(activeDispute.id);
      addLog('AI Consensus reached. Case resolved.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancel = async () => {
    if (!address) {
      addLog('Please connect wallet first.');
      return;
    }
    if (!activeDispute) return;
    try {
      addLog(`Requesting cancellation for dispute #${activeDispute.id}...`);
      await cancelDispute(activeDispute.id);
      addLog('Dispute cancelled. Stake refunded.');
    } catch (err) {
      console.error(err);
    }
  };

  // Helper for displaying short addresses
  const truncateAddr = (addr) => {
    if (!addr) return '0x0';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  // Render proper status label string
  const renderStatusText = (status) => {
    switch (status) {
      case 'OPEN': return 'Waiting for Opponent';
      case 'STAKED': return 'Staked & Ready';
      case 'RESOLVED_TROLL': return 'Slashed: Patent Troll';
      case 'RESOLVED_INFRINGEMENT': return 'Slashed: Infringement Found';
      case 'RESOLVED_NO_INFRINGEMENT': return 'Dismissed: Good Faith / No Infringement';
      case 'CANCELLED': return 'Cancelled';
      case 'FAILED': return 'AI Consensus Failed';
      default: return status;
    }
  };

  return (
    <div className="app-container">
      {/* Header Court Banner */}
      <header className="court-header">
        <div className="court-title-section">
          <div className="court-logo">⚖️</div>
          <div className="court-title-group">
            <h1>PATENTTROLL SLASHER</h1>
            <div className="court-subtitle">Decentralized Anti-Patent Abuse Court</div>
          </div>
        </div>
        
        <div className="court-status-panel">
          <div className="wallet-badge">
            <div className={`wallet-indicator ${address ? 'connected' : 'disconnected'}`}></div>
            <span>{address ? truncateAddr(address) : 'Wallet Disconnected'}</span>
          </div>
          {!address ? (
            <button className="btn btn-gold" onClick={connectWallet} disabled={loading}>
              <UserCheck size={16} /> Connect Wallet
            </button>
          ) : (
            <div className="wallet-badge">
              <DollarSign size={14} className="text-gold" />
              <span>Pool Balance: {formatGen(contractBalance)} GEN</span>
            </div>
          )}
        </div>
      </header>

      {/* Main Grid Workspace */}
      <div className="courtroom-grid">
        
        {/* Left Column: Filing Terminal */}
        <div className="filing-sidebar">
          {/* Mock Data Sandbox helpers */}
          <div className="court-card" style={{ borderColor: 'rgba(212, 163, 75, 0.4)' }}>
            <h3 className="card-title"><Activity size={16} /> Sandbox Mock Data</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Quickly load preset Gists representing typical legal battle documents.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button className="btn btn-outline" onClick={() => loadMockScenario('troll')} style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                📜 Load Troll Patent (Rác)
              </button>
              <button className="btn btn-outline" onClick={() => loadMockScenario('startup')} style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                🚀 Load Startup Spec
              </button>
              <button className="btn btn-outline" onClick={() => loadMockScenario('legit')} style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                🔒 Load Legitimate Patent
              </button>
            </div>
          </div>

          {/* Dispute Filing Form */}
          <div className="court-card">
            <h3 className="card-title"><PlusCircle size={16} /> File New Case</h3>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Select Your Role</label>
                <div className="role-selector">
                  <div 
                    className={`role-option plaintiff ${role === 'PLAINTIFF' ? 'active' : ''}`}
                    onClick={() => setRole('PLAINTIFF')}
                  >
                    Plaintiff (Patentee)
                  </div>
                  <div 
                    className={`role-option defendant ${role === 'DEFENDANT' ? 'active' : ''}`}
                    onClick={() => setRole('DEFENDANT')}
                  >
                    Defendant (Startup)
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Opponent Address</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="0x..." 
                  value={opponent} 
                  onChange={(e) => setOpponent(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  {role === 'PLAINTIFF' ? 'Patent URL (Gist / Web Page)' : 'Product Docs URL (Gist / Web Page)'}
                </label>
                <input 
                  type="url" 
                  className="form-input" 
                  placeholder="https://gist.githubusercontent.com/..." 
                  value={evidenceUrl} 
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Stake Amount (GEN)</label>
                <input 
                  type="number" 
                  min="1" 
                  className="form-input" 
                  value={stakeAmount} 
                  onChange={(e) => setStakeAmount(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-gold" disabled={loading}>
                Open Case & Stake
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Courtroom Dueling Bench & Verdict Chamber */}
        <div className="court-workspace">
          
          {/* Active Dispute Bench */}
          {activeDispute ? (
            <div className="dueling-bench">
              <div className="bench-header">
                <div className="bench-title">DISPUTE DOCKET #{activeDispute.id}</div>
                <div className={`status-badge ${
                  activeDispute.status === 'OPEN' ? 'open' :
                  activeDispute.status === 'STAKED' ? 'staked' :
                  activeDispute.status === 'RESOLVED_TROLL' ? 'troll' :
                  activeDispute.status === 'RESOLVED_INFRINGEMENT' ? 'infringement' :
                  activeDispute.status === 'RESOLVED_NO_INFRINGEMENT' ? 'no-infringement' :
                  activeDispute.status === 'CANCELLED' ? 'cancelled' : 'failed'
                }`}>
                  {renderStatusText(activeDispute.status)}
                </div>
              </div>

              <div className="bench-sides">
                {/* Left Side: Plaintiff */}
                <div className="side-panel plaintiff">
                  <div className="side-header">
                    <div className="side-label plaintiff">PLAINTIFF</div>
                    <div className="side-address" title={activeDispute.plaintiff}>
                      {truncateAddr(activeDispute.plaintiff)}
                    </div>
                  </div>
                  <div className="side-stake-badge">
                    <DollarSign size={14} className="text-crimson" />
                    <span>Locked Stake: {formatGen(activeDispute.stake)} GEN</span>
                  </div>
                  <div>
                    <div className="form-label">Patent Filing Evidence:</div>
                    {activeDispute.patent_url ? (
                      <div className="evidence-link-box">
                        <Link2 size={12} style={{ marginRight: '4px' }} />
                        <a href={activeDispute.patent_url} target="_blank" rel="noreferrer">
                          {activeDispute.patent_url}
                        </a>
                      </div>
                    ) : (
                      <div className="evidence-link-box" style={{ color: 'var(--text-muted)' }}>
                        Waiting for upload...
                      </div>
                    )}
                  </div>
                </div>

                {/* Center: Gavel & Consensus Buttons */}
                <div className="bench-gavel-center">
                  <div className={`gavel-glow-ring ${activeDispute.status === 'STAKED' ? 'active' : ''}`}>
                    <Gavel size={32} style={{ color: activeDispute.status === 'STAKED' ? 'var(--gold)' : 'var(--text-muted)' }} />
                  </div>
                  <div className="bench-vs">VS</div>
                  
                  {/* Action triggers depending on dispute state */}
                  {activeDispute.status === 'OPEN' && (
                    <div style={{ width: '100%' }}>
                      {address && address.toLowerCase() === activeDispute.plaintiff.toLowerCase() || address.toLowerCase() === activeDispute.defendant.toLowerCase() ? (
                        <button className="btn btn-outline" onClick={handleCancel} disabled={loading} style={{ fontSize: '0.75rem', padding: '0.4rem' }}>
                          <RotateCcw size={12} /> Cancel & Refund
                        </button>
                      ) : (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Waiting for opponent</div>
                      )}
                    </div>
                  )}

                  {activeDispute.status === 'STAKED' && (
                    <button className="btn btn-gold" onClick={handleResolve} disabled={loading} style={{ fontSize: '0.8rem', padding: '0.5rem' }}>
                      Resolve Case
                    </button>
                  )}
                </div>

                {/* Right Side: Defendant */}
                <div className="side-panel defendant">
                  <div className="side-header">
                    <div className="side-label defendant">DEFENDANT</div>
                    <div className="side-address" title={activeDispute.defendant}>
                      {truncateAddr(activeDispute.defendant)}
                    </div>
                  </div>
                  <div className="side-stake-badge">
                    <DollarSign size={14} className="text-teal" />
                    <span>Locked Stake: {formatGen(activeDispute.stake)} GEN</span>
                  </div>
                  <div>
                    <div className="form-label">Startup Product Specs:</div>
                    {activeDispute.product_url ? (
                      <div className="evidence-link-box">
                        <Link2 size={12} style={{ marginRight: '4px' }} />
                        <a href={activeDispute.product_url} target="_blank" rel="noreferrer">
                          {activeDispute.product_url}
                        </a>
                      </div>
                    ) : (
                      <div className="evidence-link-box" style={{ color: 'var(--text-muted)' }}>
                        Waiting for upload...
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* If Selected Dispute is in OPEN state and caller is the opponent, show Join Form */}
              {activeDispute.status === 'OPEN' && address && (
                ((activeDispute.plaintiff === '0x0000000000000000000000000000000000000000' || !activeDispute.patent_url) && address.toLowerCase() === activeDispute.plaintiff.toLowerCase()) ||
                ((activeDispute.defendant === '0x0000000000000000000000000000000000000000' || !activeDispute.product_url) && address.toLowerCase() === activeDispute.defendant.toLowerCase())
              ) && (
                <div className="court-card" style={{ marginTop: '1.5rem', background: 'var(--bg-deep)' }}>
                  <h4 className="card-title" style={{ fontSize: '1rem', color: 'var(--teal)' }}><UserCheck size={14} /> Defend Your Case</h4>
                  <form onSubmit={handleJoin}>
                    <div className="form-group">
                      <label className="form-label">
                        {!activeDispute.patent_url ? 'Patent URL (Gist / Page)' : 'Startup Product Docs URL (Gist / Spec)'}
                      </label>
                      <div className="address-input-wrapper">
                        <input 
                          type="url" 
                          className="form-input" 
                          placeholder="https://gist.githubusercontent.com/..." 
                          value={joinUrl}
                          onChange={(e) => setJoinUrl(e.target.value)}
                          required
                        />
                        <button type="submit" className="btn btn-gold" disabled={loading} style={{ width: 'auto' }}>
                          Stake {formatGen(activeDispute.stake)} GEN & Submit
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="dueling-bench" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <Gavel size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem', opacity: 0.5 }} />
              <div className="bench-title" style={{ color: 'var(--text-muted)' }}>No Case Selected</div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Select a dispute from the docket registry below or open a new lawsuit.</p>
            </div>
          )}

          {/* AI Verdict Chamber */}
          {activeDispute && (activeDispute.status.startsWith('RESOLVED_') || activeDispute.status === 'FAILED') && (
            <div className={`verdict-chamber ${activeDispute.status === 'RESOLVED_TROLL' ? 'troll-slashed' : ''}`}>
              <h3 className="card-title"><Award size={16} /> AI Verdict Chamber</h3>
              
              {activeDispute.status === 'RESOLVED_TROLL' && (
                <div className="verdict-stamp slashed">TROLL SLASHED</div>
              )}
              {activeDispute.status === 'RESOLVED_INFRINGEMENT' && (
                <div className="verdict-stamp upheld">UPHELD</div>
              )}
              {activeDispute.status === 'RESOLVED_NO_INFRINGEMENT' && (
                <div className="verdict-stamp refunded">REFUNDED</div>
              )}

              <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.25rem' }}>
                <div>
                  <div className="form-label">Is Patent Troll?</div>
                  <span style={{ 
                    fontWeight: 700, 
                    color: activeDispute.is_patent_troll ? 'var(--crimson)' : 'var(--teal)' 
                  }}>
                    {activeDispute.is_patent_troll ? 'YES (OVERLY BROAD / OBVIOUS)' : 'NO (VALID CLAIMS)'}
                  </span>
                </div>
                <div>
                  <div className="form-label">Infringement Found?</div>
                  <span style={{ 
                    fontWeight: 700, 
                    color: activeDispute.infringement_found ? 'var(--gold)' : 'var(--text-secondary)' 
                  }}>
                    {activeDispute.infringement_found ? 'YES (UNAUTHORIZED REPLICATION)' : 'NO INFRINGEMENT'}
                  </span>
                </div>
              </div>

              <div className="form-label">Expert Patent Examiner Analysis:</div>
              <p className={`analysis-text ${activeDispute.status === 'RESOLVED_TROLL' ? 'slashed' : ''}`}>
                {activeDispute.technical_analysis || 'No analysis available.'}
              </p>
            </div>
          )}

          {/* Active Cases Docket */}
          <div className="docket-container">
            <div className="docket-header">
              <h2>Court Docket Registry ({disputes.length})</h2>
              <button className="btn btn-outline" onClick={fetchDisputesState} disabled={loading} style={{ width: 'auto', padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
                Refresh List
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {disputes.map((dispute) => (
                <div 
                  key={dispute.id} 
                  className={`docket-item ${Number(selectedDisputeId) === Number(dispute.id) ? 'selected' : ''}`}
                  onClick={() => setSelectedDisputeId(dispute.id)}
                  style={{
                    borderColor: Number(selectedDisputeId) === Number(dispute.id) ? 'var(--gold)' : 'var(--border-color)',
                    background: Number(selectedDisputeId) === Number(dispute.id) ? 'var(--bg-surface-elevated)' : 'var(--bg-surface)'
                  }}
                >
                  <div className="docket-item-header">
                    <div className="docket-id-group">
                      <span className="docket-id">CASE #{dispute.id}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>|</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        Stake: {formatGen(dispute.stake)} GEN
                      </span>
                    </div>
                    <div className={`status-badge ${
                      dispute.status === 'OPEN' ? 'open' :
                      dispute.status === 'STAKED' ? 'staked' :
                      dispute.status === 'RESOLVED_TROLL' ? 'troll' :
                      dispute.status === 'RESOLVED_INFRINGEMENT' ? 'infringement' :
                      dispute.status === 'RESOLVED_NO_INFRINGEMENT' ? 'no-infringement' :
                      dispute.status === 'CANCELLED' ? 'cancelled' : 'failed'
                    }`} style={{ fontSize: '0.7rem' }}>
                      {renderStatusText(dispute.status)}
                    </div>
                  </div>

                  <div className="docket-details-grid">
                    <div className="docket-detail-box">
                      <span className="docket-detail-label">Plaintiff</span>
                      <span className="docket-detail-val" title={dispute.plaintiff}>{truncateAddr(dispute.plaintiff)}</span>
                    </div>
                    <div className="docket-detail-box">
                      <span className="docket-detail-label">Defendant</span>
                      <span className="docket-detail-val" title={dispute.defendant}>{truncateAddr(dispute.defendant)}</span>
                    </div>
                  </div>
                </div>
              ))}

              {disputes.length === 0 && (
                <div style={{ textAlign: 'center', padding: '2rem', border: '1px dashed var(--border-color)', borderRadius: '12px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  No cases registered in the court registry. Open a new dispute above to begin.
                </div>
              )}
            </div>
          </div>

          {/* System Console Logs */}
          <div className="court-card">
            <h3 className="card-title" style={{ fontSize: '0.95rem', margin: 0, paddingBottom: '0.5rem' }}><Terminal size={14} /> Court Terminal Logs</h3>
            <div className="system-logs">
              {logs.map((log, idx) => (
                <div key={idx} className="log-entry">
                  <span className="log-time">[{log.time}]</span>
                  <span className="log-msg">{log.msg}</span>
                </div>
              ))}
            </div>
          </div>

          {/* One-Line Pitch Overlay Banner */}
          <div className="pitch-banner">
            ⚖️ <span className="pitch-highlight">Why PatentTroll Slasher DIES without GenLayer:</span> Without GenLayer's AI consensus engine and web rendering capabilities, a smart contract cannot access off-chain patent files, inspect startup specs, or perform multi-source qualitative natural-language semantic logic to distinguish a valid invention from extortion, leaving on-chain patent dispute resolution a centralized dream.
          </div>

        </div>

      </div>
    </div>
  );
}
